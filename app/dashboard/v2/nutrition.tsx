"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { localDate, type CoachingPlan } from "@/lib/coaching/types";
import { formatNutrient, NUTRIENTS, NUTRIENT_LABELS, normalizeNutrition, portionNote, portionNutrition, selectedPortion, summarizeNutrition, type Nutrients, type NutritionMeal } from "@/lib/coaching/nutrition";
import styles from "./programs.module.css";

type MealRecord = { done: boolean; choices: Record<string, string> };
type MealLog = { entry_key: string; payload: unknown };
const emptyRecord = (): MealRecord => ({ done: false, choices: {} });
function parseRecord(payload: unknown): MealRecord {
  if (!payload || typeof payload !== "object") return emptyRecord();
  const record = payload as Record<string, unknown>;
  return { done: record.done === true, choices: record.choices && typeof record.choices === "object" && !Array.isArray(record.choices) ? Object.fromEntries(Object.entries(record.choices).filter((entry): entry is [string, string] => typeof entry[1] === "string")) : {} };
}
const errorText = (error: unknown) => error && typeof error === "object" && "message" in error ? String(error.message) : "Kayıt yapılamadı. Tekrar dene.";

function Totals({ values, label }: { values: Nutrients; label: string }) {
  return <div><p className={styles.eyebrow}>{label}</p><div className={styles.totals}>{NUTRIENTS.map(key => <div key={key}><span>{NUTRIENT_LABELS[key]}</span><strong>{formatNutrient(values[key])}<small> {key === "calories" ? "kcal" : "g"}</small></strong></div>)}</div></div>;
}

export function AthleteNutrition({ athleteId, plans, onChange }: { athleteId: string; plans: CoachingPlan[]; onChange?: () => void }) {
  const [date, setDate] = useState(() => localDate()); const currentDate = useRef(date); currentDate.current = date;
  const [records, setRecords] = useState<Record<string, MealRecord>>({});
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [busy, setBusy] = useState<Record<string, boolean>>({}); const pending = useRef(new Set<string>());
  const [messages, setMessages] = useState<Record<string, { error: boolean; text: string }>>({}); const version = useRef(0);
  const normalized = useMemo(() => plans.map(plan => ({ plan, meals: normalizeNutrition(plan.plan_data, plan.id) })), [plans]);
  useEffect(() => { const check = () => setDate(localDate()); const id = window.setInterval(check, 60000); window.addEventListener("focus", check); return () => { window.clearInterval(id); window.removeEventListener("focus", check); }; }, []);
  const load = useCallback(async () => {
    const call = ++version.current; setLoading(true); setError(""); setMessages({});
    try {
      const db = createClient(); const { data: { user }, error: authError } = await db.auth.getUser();
      if (authError || user?.id !== athleteId) throw new Error("Oturumun doğrulanamadı. Yeniden giriş yap.");
      const result = await db.from("ua_v2_logs").select("entry_key,payload").eq("athlete_id", athleteId).eq("kind", "meal").eq("log_date", date).limit(1000);
      if (call !== version.current) return;
      if (result.error) throw result.error;
      setRecords(Object.fromEntries((result.data as MealLog[] ?? []).map(row => [row.entry_key, parseRecord(row.payload)])));
    } catch (error) { if (call === version.current) setError(`Öğün takibi yüklenemedi: ${errorText(error)}`); }
    finally { if (call === version.current) setLoading(false); }
  }, [athleteId, date]);
  useEffect(() => { setRecords({}); void load(); return () => { version.current++; }; }, [load]);
  function recordFor(planId: string, meal: NutritionMeal): MealRecord {
    return records[`${planId}:${meal.id}`] ?? (meal.legacy_entry ? records[meal.legacy_entry] : undefined) ?? emptyRecord();
  }
  async function persist(planId: string, meal: NutritionMeal, patch: Partial<MealRecord>) {
    const key = `${planId}:${meal.id}`; const savedDate = date;
    if (loading || error || pending.current.has(key)) return;
    pending.current.add(key); setBusy(current => ({ ...current, [key]: true })); setMessages(current => ({ ...current, [key]: { text: "", error: false } }));
    const payload = { ...recordFor(planId, meal), ...patch };
    try {
      const db = createClient(); const { data: { user }, error: authError } = await db.auth.getUser();
      if (authError || user?.id !== athleteId) throw new Error("Oturumun doğrulanamadı. Yeniden giriş yap.");
      const result = await db.from("ua_v2_logs").upsert({ athlete_id: athleteId, kind: "meal", entry_key: key, log_date: savedDate, payload, updated_at: new Date().toISOString() }, { onConflict: "athlete_id,kind,entry_key,log_date" }).select("entry_key,payload").single();
      if (result.error) throw result.error;
      if (!result.data) throw new Error("Öğün kaydı doğrulanamadı.");
      if (currentDate.current === savedDate) { setRecords(current => ({ ...current, [key]: parseRecord(result.data.payload) })); setMessages(current => ({ ...current, [key]: { error: false, text: "Kaydedildi." } })); }
      onChange?.();
    } catch (error) { if (currentDate.current === savedDate) setMessages(current => ({ ...current, [key]: { error: true, text: `Kaydedilemedi: ${errorText(error)}` } })); }
    finally { pending.current.delete(key); setBusy(current => ({ ...current, [key]: false })); }
  }
  const allMeals = normalized.flatMap(item => item.meals.map(meal => ({ planId: item.plan.id, meal })));
  const completed = allMeals.filter(item => recordFor(item.planId, item.meal).done).length;
  const progress = allMeals.length ? Math.round(completed / allMeals.length * 100) : 0;
  if (!plans.length) return <div className="v2-empty"><h3>Beslenme programın hazır olduğunda burada.</h3><p>Koçun programını atadığında öğünlerini ve günlük takibini görebileceksin.</p></div>;
  return <div className={styles.workspace}>
    <section className="v2-card"><div className={styles.planTitle}><div><span className={styles.eyebrow}>Bugünkü beslenmen</span><h3>Her öğün, bir adım.</h3></div><div className={styles.completion}><strong>{loading || error ? "—" : `%${progress}`}</strong><span>{loading ? "Kayıtlar yükleniyor…" : error ? "Takip yüklenemedi" : `${completed} / ${allMeals.length} öğün tamamlandı`}</span></div></div><div className={styles.progress} role="progressbar" aria-label="Öğün tamamlama" aria-valuemin={0} aria-valuemax={100} aria-valuenow={loading || error ? 0 : progress}><span style={{ width: `${loading || error ? 0 : progress}%` }} /></div></section>
    {error && <div className="v2-error" role="alert">{error} <button type="button" className="v2-button secondary" onClick={() => void load()}>Tekrar dene</button></div>}
    {normalized.map(({ plan, meals }) => {
      const allFoods = meals.flatMap(meal => meal.foods.map(food => selectedPortion(food, recordFor(plan.id, meal).choices)));
      const total = summarizeNutrition(allFoods);
      const consumed = summarizeNutrition(meals.filter(meal => recordFor(plan.id, meal).done).flatMap(meal => meal.foods.map(food => selectedPortion(food, recordFor(plan.id, meal).choices))));
      const targetAvailable = NUTRIENTS.some(key => plan[key] != null);
      return <article className={styles.mealPlan} key={plan.id}>
        <div className="v2-section-heading"><div><span className={styles.eyebrow}>Beslenme programı</span><h3>{plan.title}</h3></div><span className={styles.badge}>{meals.length} öğün</span></div>
        {plan.notes && <p className={styles.previewNotes}>{plan.notes}</p>}
        {total.known > 0 && <Totals values={total.totals} label={total.complete ? "Seçtiğin porsiyonların günlük toplamı" : "Makrosu bilinen porsiyonların toplamı"} />}
        {!total.complete && <p className={styles.warning}>Bazı besinlerin gram veya makro bilgisi yok. Tam günlük kalori ve makro toplamı hesaplanamıyor.</p>}
        {!total.complete && targetAvailable && <div className={styles.totals}>{NUTRIENTS.map(key => <div key={key}><span>Koç hedefi · {NUTRIENT_LABELS[key]}</span><strong>{plan[key] == null ? "—" : `${formatNutrient(Number(plan[key]))} ${key === "calories" ? "kcal" : "g"}`}</strong></div>)}</div>}
        {!loading && !error && consumed.known > 0 && <p className={styles.saveNotice}>Tamamlanan öğünlerden kaydedilen: {formatNutrient(consumed.totals.calories)} kcal · P {formatNutrient(consumed.totals.protein_g)} g · K {formatNutrient(consumed.totals.carbs_g)} g · Y {formatNutrient(consumed.totals.fats_g)} g{!consumed.complete ? " (bilinen besinler)" : ""}</p>}
        {!meals.length && <div className="v2-empty">Programın öğün bilgileri görüntülenemedi. Koçundan programı kontrol etmesini iste.</div>}
        {meals.map(meal => {
          const key = `${plan.id}:${meal.id}`; const record = recordFor(plan.id, meal);
          const mealTotal = summarizeNutrition(meal.foods.map(food => selectedPortion(food, record.choices)));
          return <section key={meal.id} className={`${styles.mealCard} ${record.done ? styles.mealDone : ""}`}>
            <div className={styles.mealHeader}><h4>{meal.meal}</h4><span>{record.done ? "Tamamlandı" : "Öğün planın"}</span></div>
            {meal.notes && <p className={styles.previewNotes}>{meal.notes}</p>}
            <div>{meal.foods.map(food => {
              const chosen = selectedPortion(food, record.choices); const values = portionNutrition(chosen);
              return <div className={styles.foodLine} key={food.id}><div className={styles.foodLineTop}><strong>{chosen.name}</strong><span>{chosen.grams !== null ? `${formatNutrient(chosen.grams)} g` : chosen.amount || "Miktar belirtilmedi"}</span></div>
                {chosen.grams !== null && portionNote(chosen) && <small>{portionNote(chosen)}</small>}
                {values ? <small>{formatNutrient(values.calories)} kcal · P {formatNutrient(values.protein_g)} g · K {formatNutrient(values.carbs_g)} g · Y {formatNutrient(values.fats_g)} g</small> : <small>Kalori ve makro bilgisi eklenmemiş.</small>}
                {food.alternatives.length > 0 && <label className="v2-field"><span>Koçunun alternatifleri</span><select className="v2-input" value={chosen.id === food.id ? "" : chosen.id} disabled={loading || !!error || busy[key]} onChange={e => { const choices = { ...record.choices }; if (e.target.value) choices[food.id] = e.target.value; else delete choices[food.id]; void persist(plan.id, meal, { choices }); }}><option value="">{food.name} (ana seçenek)</option>{food.alternatives.map(alt => <option value={alt.id} key={alt.id}>{alt.name} · {alt.grams !== null ? `${formatNutrient(alt.grams)} g` : alt.amount}</option>)}</select></label>}
                {chosen.source && <small className={styles.source}>Kaynak: {chosen.source}</small>}
              </div>;
            })}</div>
            <div className={styles.mealFooter}><div className={styles.mealNutrition}>{mealTotal.known > 0 ? <>{formatNutrient(mealTotal.totals.calories)} kcal · P {formatNutrient(mealTotal.totals.protein_g)} g · K {formatNutrient(mealTotal.totals.carbs_g)} g · Y {formatNutrient(mealTotal.totals.fats_g)} g{!mealTotal.complete && <><br />Makrosu bilinen besinlerin toplamı</>}</> : "Öğün tamamlandığında kaydet."}</div><button type="button" className={`v2-button${record.done ? " secondary" : ""}`} aria-pressed={record.done} disabled={loading || !!error || busy[key]} onClick={() => void persist(plan.id, meal, { done: !record.done })}>{busy[key] ? "Kaydediliyor…" : record.done ? "Tamamlamayı geri al" : "Öğünü tamamladım"}</button></div>
            {messages[key]?.text && <p className={messages[key].error ? "v2-error" : styles.saveNotice} role={messages[key].error ? "alert" : "status"}>{messages[key].text}</p>}
          </section>;
        })}
      </article>;
    })}
  </div>;
}
