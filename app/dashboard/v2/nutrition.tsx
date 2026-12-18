"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { CoachingPlan } from "@/lib/coaching/types";
import { istanbulDay } from "@/lib/coaching/daily-mission";
import { selectDailyNutrition } from "@/lib/coaching/weekly-nutrition";
import { displayPortionAmount, formatNutrient, NUTRIENTS, NUTRIENT_LABELS, normalizeNutrition, portionNote, portionNutrition, selectedPortion, summarizeNutrition, type Nutrients, type NutritionMeal } from "@/lib/coaching/nutrition";
import { Icon } from "./icons";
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

function DailyProgress({target, consumed, ready}: {target: Partial<Nutrients>; consumed: Nutrients; ready: boolean}) {
 const ratio=(key: keyof Nutrients)=>ready && Number(target[key])>0 ? Math.min(100,Math.max(0,consumed[key]/Number(target[key])*100)):0;
 return <section className={styles.macroSummary}><p style={{margin:"0 0 12px",color:"#d4b77c",fontSize:12}}>GÜNLÜK BESLENME TAKİBİ</p><div style={{display:"grid",gridTemplateColumns:"100px minmax(0,1fr)",gap:16,alignItems:"center"}}><div className={styles.progressRing} style={{width:100,height:100}}><svg viewBox="0 0 112 112" aria-hidden="true"><circle className={styles.ringTrack} cx="56" cy="56" r="47"/><circle className={styles.ringFill} cx="56" cy="56" r="47" pathLength="100" strokeDasharray="100" strokeDashoffset={100-ratio("calories")}/></svg><div style={{textAlign:"center"}}><strong style={{fontSize:20}}>{ready?formatNutrient(consumed.calories):"—"}</strong><div style={{fontSize:10,color:"#9da3ad"}}>/ {target.calories==null?"—":formatNutrient(target.calories)} kcal</div></div></div><div style={{display:"grid",gap:10}}>{(["protein_g","carbs_g","fats_g"] as const).map(key=><div key={key}><div style={{display:"flex",justifyContent:"space-between",gap:4,fontSize:11,flexWrap:"wrap"}}><span>{NUTRIENT_LABELS[key]}</span><span>{ready?formatNutrient(consumed[key]):"—"} / {target[key]==null?"—":formatNutrient(Number(target[key]))} g</span></div><div style={{height:5,background:"#35363d",borderRadius:8,marginTop:5}}><div style={{height:"100%",width:ratio(key)+"%",background:"#d4b77c",borderRadius:8}}/></div></div>)}</div></div></section>;
}

export function AthleteNutrition({ athleteId, plans, onChange }: { athleteId: string; plans: CoachingPlan[]; onChange?: () => void }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [date, setDate] = useState(istanbulDay); const currentDate = useRef(date); currentDate.current = date;
  const [loadedScope, setLoadedScope] = useState("");
  const scope = athleteId + ":" + date;
  const [records, setRecords] = useState<Record<string, MealRecord>>({});
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [busy, setBusy] = useState<Record<string, boolean>>({}); const pending = useRef(new Set<string>());
  const [messages, setMessages] = useState<Record<string, { error: boolean; text: string }>>({}); const version = useRef(0);
  const menu = useMemo(() => selectDailyNutrition(plans, date), [plans, date]);
  const normalized = useMemo(() => menu.plans.map(plan => ({ plan, meals: normalizeNutrition(plan.plan_data, plan.id) })), [menu]);
  useEffect(() => { const check = () => setDate(istanbulDay()); const id = window.setInterval(check, 60000); window.addEventListener("focus", check); return () => { window.clearInterval(id); window.removeEventListener("focus", check); }; }, []);
  const load = useCallback(async () => {
    const call = ++version.current; setLoadedScope(""); setLoading(true); setError(""); setMessages({});
    try {
      const db = createClient(); const { data: { user }, error: authError } = await db.auth.getUser();
      if (authError || user?.id !== athleteId) throw new Error("Oturumun doğrulanamadı. Yeniden giriş yap.");
      const result = await db.from("ua_v2_logs").select("entry_key,payload").eq("athlete_id", athleteId).eq("kind", "meal").eq("log_date", date).limit(1000);
      if (call !== version.current) return;
      if (result.error) throw result.error;
      setLoadedScope(scope);
      setRecords(Object.fromEntries((result.data as MealLog[] ?? []).map(row => [row.entry_key, parseRecord(row.payload)])));
    } catch (error) { if (call === version.current) setError(`Öğün takibi yüklenemedi: ${errorText(error)}`); }
    finally { if (call === version.current) setLoading(false); }
  }, [athleteId, date, scope]);
  useEffect(() => { setRecords({}); void load(); return () => { version.current++; }; }, [load]);
  const ready = loadedScope === scope && !loading && !error;
  function recordFor(planId: string, meal: NutritionMeal): MealRecord {
    if (!ready) return emptyRecord();
    return records[`${planId}:${meal.id}`] ?? (meal.legacy_entry ? records[meal.legacy_entry] : undefined) ?? emptyRecord();
  }
  async function persist(planId: string, meal: NutritionMeal, patch: Partial<MealRecord>) {
    const key = `${planId}:${meal.id}`; const savedDate = date;
    if (!ready || pending.current.has(key) || !menu.plans.some(plan => plan.id === planId)) return;
    if (savedDate !== istanbulDay()) { setDate(istanbulDay()); return; }
    pending.current.add(key); setBusy(current => ({ ...current, [key]: true })); setMessages(current => ({ ...current, [key]: { text: "", error: false } }));
    const payload = { ...recordFor(planId, meal), ...patch };
    try {
      const db = createClient(); const { data: { user }, error: authError } = await db.auth.getUser();
      if (authError || user?.id !== athleteId) throw new Error("Oturumun doğrulanamadı. Yeniden giriş yap.");
      if (savedDate !== istanbulDay()) { setDate(istanbulDay()); return; }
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

  if (menu.mode === "unavailable") return <div className="v2-empty" role="status"><h3>Bugünkü beslenme planı belirlenemedi.</h3><p>Koçundan haftalık programı kontrol etmesini iste.</p></div>;
  if (!menu.plans.length) return <div className="v2-empty"><h3>Beslenme programın hazır olduğunda burada.</h3><p>Koçun programını atadığında öğünlerini ve günlük takibini görebileceksin.</p></div>;
  return <div className={styles.workspace}>
    {error && <div className="v2-error" role="alert">{error} <button type="button" className="v2-button secondary" onClick={() => void load()}>Tekrar dene</button></div>}
    {normalized.map(({ plan, meals }) => {
      const allFoods = meals.flatMap(meal => meal.foods.map(food => selectedPortion(food, recordFor(plan.id, meal).choices)));
      const total = summarizeNutrition(allFoods);
      const consumed = summarizeNutrition(meals.filter(meal => recordFor(plan.id, meal).done).flatMap(meal => meal.foods.map(food => selectedPortion(food, recordFor(plan.id, meal).choices))));

      return <article className={styles.mealPlan} style={{gap:12,marginTop:0}} key={plan.id}>

        <p style={{fontSize:12,color:"#d4b77c",margin:"0 0 4px"}}>Tamamlanan öğünler / Günlük plan hedefi</p><DailyProgress target={Object.fromEntries(NUTRIENTS.map(key => [key, total.known > 0 ? total.totals[key] : plan[key] == null ? undefined : Number(plan[key])]))} consumed={consumed.totals} ready={ready}/>
        <details style={{fontSize:12,color:"#9da3ad"}}><summary>Plan ve hesaplama detayları</summary><p>{plan.title}</p>{plan.notes && <p className={styles.previewNotes}>{plan.notes}</p>}</details>{!total.complete && <p style={{fontSize:12,color:"#d4b77c",margin:0}}>Bilinen toplam: {total.known ? `${formatNutrient(total.totals.calories)} kcal · P ${formatNutrient(total.totals.protein_g)} g · K ${formatNutrient(total.totals.carbs_g)} g · Y ${formatNutrient(total.totals.fats_g)} g` : "Veri yok"}. Eksik besinler dahil değil.</p>}
        <div className={styles.planTitle}><strong>Bugünkü öğünler</strong><span className={styles.badge}>{ready ? completed : "—"} / {allMeals.length} tamamlandı</span></div>
        {!meals.length && <div className="v2-empty">Programın öğün bilgileri görüntülenemedi. Koçundan programı kontrol etmesini iste.</div>}
        <div className={styles.mealGrid} style={{gridTemplateColumns:"1fr",gap:8}}>{meals.map(meal => {
          const key = `${plan.id}:${meal.id}`; const record = recordFor(plan.id, meal);
          const mealTotal = summarizeNutrition(meal.foods.map(food => selectedPortion(food, record.choices)));
          const open = expanded[key] ?? false;
          return <section style={{padding:14,borderColor:record.done?"#d4b77c70":undefined}} key={meal.id} className={`${styles.mealCard} ${record.done ? styles.mealDone : ""}`}>
            <button type="button" aria-expanded={open} onClick={()=>setExpanded(prev=>({...prev,[key]:!open}))} className={styles.mealHeader} style={{width:"100%",textAlign:"left",background:"transparent",color:"inherit",border:0,padding:0,margin:0,cursor:"pointer"}}><div className={styles.mealIdentity}><span className={styles.mealIcon}><Icon name={record.done ? "check" : "nutrition"}/></span><div><h4>{meal.meal}</h4><span>{mealTotal.known ? formatNutrient(mealTotal.totals.calories)+" kcal · " : ""}{meal.foods.length} besin{meal.foods.some(food => food.alternatives.length > 0) ? " · Alternatifli" : ""}</span></div></div><span style={{color:"#d4b77c",whiteSpace:"nowrap"}}>{record.done ? "✓ " : ""}{open ? "⌃" : "⌄"}</span></button>
            {open && <div style={{marginTop:12}}>
            {meal.notes && <p className={styles.previewNotes}>{meal.notes}</p>}
            <div className={styles.foodList}>{meal.foods.map(food => {
              const chosen = selectedPortion(food, record.choices); const values = portionNutrition(chosen);
              return <div className={styles.foodLine} style={{padding:"7px 0",gap:3}} key={food.id}><div className={styles.foodLineTop}><strong>{chosen.name}</strong><span>{displayPortionAmount(chosen)}</span></div>
                
                {values ? <div className={styles.foodMacros}><strong>{formatNutrient(values.calories)} <small>kcal</small></strong><span>P {formatNutrient(values.protein_g)} g</span><span>K {formatNutrient(values.carbs_g)} g</span><span>Y {formatNutrient(values.fats_g)} g</span></div> : <small>Makro verisi yok.</small>}
                {food.alternatives.length > 0 && <label className="v2-field"><span>Koçunun alternatifleri</span><select className="v2-input" value={chosen.id === food.id ? "" : chosen.id} disabled={!ready || busy[key]} onChange={e => { const choices = { ...record.choices }; if (e.target.value) choices[food.id] = e.target.value; else delete choices[food.id]; void persist(plan.id, meal, { choices }); }}><option value="">{food.name} (ana seçenek)</option>{food.alternatives.map(alt => <option value={alt.id} key={alt.id}>{alt.name} · {displayPortionAmount(alt)}</option>)}</select></label>}
                <details style={{fontSize:11,color:"#9da3ad"}}><summary>Besin detayları</summary>{portionNote(chosen) && <p>{portionNote(chosen)}</p>}{chosen.source && <p>{chosen.source}</p>}<p>Lif, vitamin ve mineral: kayıtlı veri yok.</p></details>
              </div>;
            })}</div>
            <div className={styles.mealFooter}><div className={styles.mealNutrition}>{mealTotal.known > 0 ? <><div><span>Öğün toplamı</span><strong>{formatNutrient(mealTotal.totals.calories)} <small>kcal</small></strong></div><p>P {formatNutrient(mealTotal.totals.protein_g)} g · K {formatNutrient(mealTotal.totals.carbs_g)} g · Y {formatNutrient(mealTotal.totals.fats_g)} g{!mealTotal.complete && <small>Makrosu bilinen besinlerin toplamı</small>}</p></> : <span>Öğününü bitirdiğinde kaydet.</span>}</div><div className={styles.mealSaveRow}>{record.done ? <><span className={styles.mealSaved} role="status"><Icon name="check" width={18} height={18}/>{busy[key] ? "Kaydediliyor…" : "Yedim · Kaydedildi"}</span><button type="button" className={styles.undoButton} disabled={!ready || busy[key]} onClick={() => void persist(plan.id, meal, { done: false })}>Geri al</button></> : <><span className={styles.mealSaveHint}>Bugünkü öğün takibine ekle.</span><button type="button" className="v2-button" disabled={!ready || busy[key]} onClick={() => void persist(plan.id, meal, { done: true })}><Icon name="check" width={18} height={18}/>{busy[key] ? "Kaydediliyor…" : "Yedim"}</button></>}</div></div>
            {messages[key]?.text && messages[key].error && <p className="v2-error" role="alert">{messages[key].text}</p>}{messages[key]?.text && !messages[key].error && !record.done && <p className={styles.saveNotice} role="status">{messages[key].text}</p>}
            </div>}
          </section>;
        })}</div>
      </article>;
    })}
  </div>;
}
