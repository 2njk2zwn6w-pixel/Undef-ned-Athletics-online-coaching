"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createClient } from "@/utils/supabase/client";
import { displayName, formatDate, type CoachingPlan, type Profile, type TrainingDay, type TrainingExercise } from "@/lib/coaching/types";
import { normalizeTraining, safeExerciseImageUrl, safeVideoUrl } from "@/lib/coaching/workouts";
import { cleanNutritionAmounts, copyNutrition, effectivePieceGrams, displayPortionAmount, formatNutrient, NUTRIENTS, NUTRIENT_LABELS, normalizeNutrition, portionNote, portionNutrition, summarizeNutrition, validateNutrition, type LibraryFood, type Nutrients, type NutritionFood, type NutritionMeal, type NutritionPortion } from "@/lib/coaching/nutrition";
import { Icon } from "./icons";
import { ExercisePicker } from "./exercise-picker";
import { appendCatalogExercises, availableExerciseSlots, validBatchTargets, type BatchTargets } from "@/lib/coaching/exercise-draft";
import { muscleNames } from "@/lib/coaching/talktofit-search";
import { EXERCISES_3D, findExercise3D } from "@/lib/coaching/talktofit-catalog";
import { ExerciseGuide } from "./exercise-guide";
import styles from "./programs.module.css";

type Kind = "training" | "nutrition";
type TrainingTemplate = { id:string; coach_id:string; title:string; notes:string; plan_data:TrainingDay[]; updated_at:string };
type NutritionTemplate = { id:string; coach_id:string; title:string; notes:string; plan_data:NutritionMeal[]; calories:number|null; protein_g:number|null; carbs_g:number|null; fats_g:number|null; updated_at:string };
type Targets = Record<keyof Nutrients, string>;
type Draft = {
  id: string | null; revision: string | null; kind: Kind; title: string; notes: string;
  athleteId: string; days: TrainingDay[]; meals: NutritionMeal[]; targets: Targets; dirty: boolean;
};
const emptyTargets = (): Targets => ({ calories: "", protein_g: "", carbs_g: "", fats_g: "" });
const newId = () => crypto.randomUUID();
const newExercise = (): TrainingExercise => ({ id: newId(), name: "", sets: 3, reps: "8–12", rir: 2, rest_seconds: 90, notes: "" });
const newDay = (count: number): TrainingDay => ({ id: newId(), day: `Gün ${count}`, exercises: [newExercise()], notes: "" });
const newPortion = (): NutritionPortion => ({ id: newId(), name: "", amount: "", grams: null, per100: null, source: "" });
const newFood = (): NutritionFood => ({ ...newPortion(), alternatives: [] });
const newMeal = (count: number): NutritionMeal => ({ id: newId(), meal: `Öğün ${count}`, notes: "", foods: [newFood()] });
const errText = (error: unknown) => error && typeof error === "object" && "message" in error ? String(error.message) : "İşlem tamamlanamadı. Tekrar dene.";
const move = <T,>(items: T[], from: number, direction: number): T[] => { const to = from + direction; if (to < 0 || to >= items.length) return items; const next = [...items]; [next[from], next[to]] = [next[to], next[from]]; return next; };
const numericValue = (value: number | null | undefined) => value != null && Number.isFinite(value) ? value : "";
const numberFrom = (value: string) => value.trim() === "" ? Number.NaN : Number(value.replace(",", "."));
const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
 const ui=useUiLanguage();
  return <label className="v2-field"><span>{ui(label)}</span>{children}{hint && <span className={styles.hint}>{ui(hint)}</span>}</label>;
}

function RowActions({ index, total, label, onMove, onRemove, compact=false }: { index: number; total: number; label: string; onMove: (direction: number) => void; onRemove: () => void; compact?:boolean }) {
 const ui=useUiLanguage();

  return <div className={styles.rowActions+(compact?" "+styles.compactActions:"")}>
    <button type="button" disabled={index === 0} aria-label={`${label} ${ui("Öne al")}`} onClick={() => onMove(-1)}>{compact?"↑":ui("Öne al")}</button>
    <button type="button" disabled={index === total - 1} aria-label={`${label} ${ui("Sona al")}`} onClick={() => onMove(1)}>{compact?"↓":ui("Sona al")}</button>
    <button type="button" className={styles.deleteButton} disabled={total <= 1} aria-label={`${label} ${ui("Kaldır")}`} onClick={onRemove}>{compact?"×":ui("Kaldır")}</button>
  </div>;
}

export function MacroSummary({ totals, label = "Günlük toplam" }: { totals: Nutrients; label?: string }) {
 const ui=useUiLanguage();
  return <section className={styles.macroSummary} aria-label={ui(label)}><div className={styles.summaryHeading}><Icon name="nutrition"/><p>{ui(label)}</p></div><div className={styles.totals}>{NUTRIENTS.map(key => <div key={key}><span>{ui(NUTRIENT_LABELS[key])}</span><strong>{formatNutrient(totals[key])}<small> {key === "calories" ? "kcal" : "g"}</small></strong></div>)}</div></section>;
}

async function assertCoach(coachId: string) {
  const db = createClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || user?.id !== coachId) throw new Error("Oturumun doğrulanamadı. Yeniden giriş yap.");
  const profile = await db.from("profiles").select("role").eq("id", coachId).single();
  if (profile.error || profile.data?.role !== "coach") throw new Error("Bu işlem için koç hesabı gerekli.");
  return db;
}

function FoodLibrary({ coachId, foods, onRefresh }: { coachId: string; foods: LibraryFood[]; onRefresh: () => Promise<void> }) {
 const ui=useUiLanguage();

  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState(""); const [brand, setBrand] = useState(""); const [source, setSource] = useState("");
  const [values, setValues] = useState<Targets>(emptyTargets); const [busy, setBusy] = useState(false); const pending = useRef(false);
  const [notice, setNotice] = useState(""); const [error, setError] = useState(""); const [search, setSearch] = useState("");
  const [usdaQuery, setUsdaQuery] = useState("");
  const [usdaResults, setUsdaResults] = useState<{source_id:string;source_name:string;source_url:string;nutrients_per_100g:Partial<Nutrients>}[]>([]);
  const [usdaBusy, setUsdaBusy] = useState(false);
  const [usdaError, setUsdaError] = useState("");
  async function lookupUsda(event: FormEvent) {
    event.preventDefault();
    if (usdaBusy || usdaQuery.trim().length < 2) return;
    setUsdaBusy(true); setUsdaError(""); setUsdaResults([]);
    try {
      const response = await fetch("/api/foods/usda?q=" + encodeURIComponent(usdaQuery.trim()), { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "USDA araması başarısız.");
      setUsdaResults(Array.isArray(payload.foods) ? payload.foods : []);
    } catch (error) { setUsdaError(errText(error)); }
    finally { setUsdaBusy(false); }
  }
  function selectUsda(item: {source_name:string;source_url:string;nutrients_per_100g:Partial<Nutrients>}) {
    const data = item.nutrients_per_100g;
    if (NUTRIENTS.some(key => !Number.isFinite(data[key]) || Number(data[key]) < 0 || Number(data[key]) > (key === "calories" ? 1000 : 100))) {
      setUsdaError("Bu kayıtta dört temel makro eksik veya geçersiz. Başka bir sonuç seç.");
      return;
    }
    setEditing(null); setName(item.source_name.slice(0, 120)); setBrand(""); setSource(item.source_url);
    setValues(Object.fromEntries(NUTRIENTS.map(key => [key, String(data[key])])) as Targets);
    setUsdaError(""); setNotice("USDA değerleri forma aktarıldı. Besinin çiğ/pişmiş durumunu kontrol edip kütüphaneye kaydet.");
  }
  const reset = () => { setEditing(null); setName(""); setBrand(""); setSource(""); setValues(emptyTargets()); };
  async function save(event: FormEvent) {
    event.preventDefault(); if (pending.current) return; pending.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const nutrients = Object.fromEntries(NUTRIENTS.map(key => [key, numberFrom(values[key])])) as Nutrients;
      if (!name.trim() || !source.trim()) throw new Error("Besin adını ve değerlerin kaynağını tamamla.");
      if (NUTRIENTS.some(key => !Number.isFinite(nutrients[key]) || nutrients[key] < 0 || nutrients[key] > (key === "calories" ? 1000 : 100))) throw new Error("100 g için dört değeri de doğru aralıkta gir.");
      const db = await assertCoach(coachId);
      const payload = { coach_id: coachId, name: name.trim(), brand: brand.trim(), source: source.trim(), ...nutrients, updated_at: new Date().toISOString() };
      const result = editing
        ? await db.from("food_library").update(payload).eq("id", editing).eq("coach_id", coachId).select("id").single()
        : await db.from("food_library").insert(payload).select("id").single();
      if (result.error) throw result.error;
      if (!result.data) throw new Error("Besin kaydı doğrulanamadı.");
      reset(); setNotice("Besin kütüphaneye kaydedildi. Programdaki mevcut porsiyonlar değişmedi."); await onRefresh();
    } catch (error) { setError(errText(error)); } finally { pending.current = false; setBusy(false); }
  }
  async function remove(food: LibraryFood) {
    if (pending.current || !confirm(`“${food.name}” kütüphaneden kaldırılsın mı? Programlara eklenen porsiyonları korunur.`)) return;
    pending.current = true; setBusy(true); setError(""); setNotice("");
    try { const db = await assertCoach(coachId); const result = await db.from("food_library").delete().eq("id", food.id).eq("coach_id", coachId).select("id").single(); if (result.error) throw result.error; if (!result.data) throw new Error("Silme işlemi doğrulanamadı."); if (editing === food.id) reset(); setNotice("Besin kütüphaneden kaldırıldı."); await onRefresh(); }
    catch (error) { setError(errText(error)); } finally { pending.current = false; setBusy(false); }
  }
  return <details className={styles.foodManager}><summary><span className={styles.summaryIcon}><Icon name="nutrition"/></span><span><strong>{""+ui("Besin kütüphanem")+""}</strong><small>{""+ui("Etiket değerlerini sakla, öğünlerde tekrar kullan.")+""}</small></span><span className={styles.summaryCount}>{foods.length}{" "+ui("besin")+""}</span></summary><div className={styles.managerBody}>
    <form onSubmit={lookupUsda} style={{display:"grid",gap:8,marginBottom:16}}>
      <label htmlFor="usda-search" style={{fontWeight:700}}>{""+ui("USDA besin veritabanında ara")+""}</label>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><input id="usda-search" className="v2-input" style={{flex:"1 1 200px"}} value={usdaQuery} minLength={2} maxLength={100} placeholder={ui("Örn. oats, chicken breast, banana")} onChange={event => setUsdaQuery(event.target.value)} /><button type="submit" className="v2-button secondary" disabled={usdaBusy || busy || usdaQuery.trim().length<2}>{usdaBusy?ui("Aranıyor…"):ui("USDA'da ara")}</button></div>
      <small className={styles.hint}>{""+ui("Sonuçlar 100 gram içindir. USDA araması İngilizce besin adlarıyla daha iyi çalışır.")+""}</small>
    </form>
    {usdaError && <p className="v2-error" role="alert">{usdaError}</p>}
    {usdaResults.length>0 && <div className={styles.managerList} aria-label={ui("USDA besin sonuçları")}>{usdaResults.map(item=><div key={item.source_id} className={styles.managerItem}><div><strong>{item.source_name}</strong><small>{NUTRIENTS.every(key=>Number.isFinite(item.nutrients_per_100g[key])) ? `${formatNutrient(Number(item.nutrients_per_100g.calories))} kcal · P ${formatNutrient(Number(item.nutrients_per_100g.protein_g))} · K ${formatNutrient(Number(item.nutrients_per_100g.carbs_g))} · Y ${formatNutrient(Number(item.nutrients_per_100g.fats_g))} /100 g` : ui("Temel besin değerleri eksik")}</small></div><button type="button" className="v2-button secondary" disabled={busy} onClick={()=>selectUsda(item)}>{""+ui("Forma aktar")+""}</button></div>)}</div>}
    <p className={styles.note}>{""+ui("Ürün etiketindeki veya kullandığın kaynaktaki")+" "}<strong>{""+ui("100 g değerlerini")+""}</strong>{" "+ui("bir kez kaydet. Öğünlere eklediğinde gram miktarı üzerinden hesaplanır.")+""}</p>
    <input className="v2-input" aria-label={ui("Kütüphanede besin ara")} placeholder={ui("Besin veya marka ara")} value={search} onChange={e => setSearch(e.target.value)} />
    <div className={styles.managerList}>{foods.filter(food => `${food.name} ${food.brand}`.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr"))).map(food => <div className={styles.managerItem} key={food.id}><div><strong>{food.name} {food.brand && `· ${food.brand}`}</strong><small>{formatNutrient(food.calories)} kcal / 100 g · {food.source}</small></div><div className={styles.planActions}><button type="button" disabled={busy} onClick={() => { setEditing(food.id); setName(food.name); setBrand(food.brand); setSource(food.source); setValues(Object.fromEntries(NUTRIENTS.map(key => [key, String(food[key])])) as Targets); setError(""); setNotice(""); }}>{""+ui("Düzenle")+""}</button><button type="button" disabled={busy} className={styles.deleteButton} onClick={() => void remove(food)}>{""+ui("Kaldır")+""}</button></div></div>)}{!foods.length && <p className={styles.hint}>{""+ui("Kütüphanen henüz boş. İlk besinini aşağıdan ekleyebilirsin.")+""}</p>}</div>
    <form className={styles.managerForm} onSubmit={save}><h4 style={{ margin: 0 }}>{editing ? ui("Besini düzenle") : ui("Yeni besin ekle")}</h4><div className={styles.twoColumns}><Field label={ui("Besin adı")}><input className="v2-input" required maxLength={120} value={name} disabled={busy} onChange={e => setName(e.target.value)} placeholder={ui("Örn. yulaf ezmesi")} /></Field><Field label={ui("Marka (isteğe bağlı)")}><input className="v2-input" maxLength={120} value={brand} disabled={busy} onChange={e => setBrand(e.target.value)} /></Field></div>
      <div className={styles.numericGrid}>{NUTRIENTS.map(key => <Field key={key} label={`${ui(NUTRIENT_LABELS[key])} / 100 g`}><input className="v2-input" inputMode="decimal" type="number" required min="0" max={key === "calories" ? 1000 : 100} step="0.01" value={values[key]} disabled={busy} onChange={e => setValues(current => ({ ...current, [key]: e.target.value }))} /></Field>)}</div>
      <Field label={ui("Kaynak / ürün etiketi")}><input className="v2-input" required maxLength={500} value={source} disabled={busy} onChange={e => setSource(e.target.value)} placeholder={ui("Ürün adı ve etiket bilgisi veya kaynak bağlantısı")} /></Field>
      <div className={styles.bottomActions}>{editing && <button type="button" className="v2-button secondary" disabled={busy} onClick={reset}>{""+ui("Düzenlemeyi iptal et")+""}</button>}<button className="v2-button" disabled={busy}>{busy ? ui("Kaydediliyor…") : ui("Kütüphaneye kaydet")}</button></div>
    </form>{error && <p className="v2-error" role="alert">{ui(error)}</p>}{notice && <p className={styles.success} role="status">{ui(notice)}</p>}
  </div></details>;
}

function PortionEditor({ food, onChange, library }: { food: NutritionPortion; onChange: (patch: Partial<NutritionPortion>) => void; library: LibraryFood[] }) {
 const ui=useUiLanguage();

  const total = portionNutrition(food);
  const useLibrary = (id: string) => { const item = library.find(food => food.id === id); if (!item) return; const grams = food.unit === "adet" ? effectivePieceGrams(food) : food.grams ?? 100; onChange({ library_id: item.id, name: [item.name, item.brand].filter(Boolean).join(" · "), source: item.source, grams, amount: portionNote({ grams, amount: food.amount }), per100: { calories: Number(item.calories), protein_g: Number(item.protein_g), carbs_g: Number(item.carbs_g), fats_g: Number(item.fats_g) } }); };
  return <>
    {library.length > 0 && <Field label={ui("Kütüphaneden ekle")}><select className="v2-input" value="" onChange={e => useLibrary(e.target.value)}><option value="">{""+ui("Besin seç")+""}</option>{library.map(item => <option key={item.id} value={item.id}>{item.name}{item.brand ? ` · ${item.brand}` : ""}</option>)}</select></Field>}
    <Field label={ui("Besin adı")}><input className="v2-input" required maxLength={120} value={food.name} onChange={e => onChange({ name: e.target.value })} placeholder={ui("Besin veya ürün adı")} /></Field>
    <div className={styles.twoColumns}>
      <Field label={ui("Miktar birimi")}><select className="v2-input" value={food.unit === "adet" ? "adet" : "gram"} onChange={e => {
        if (e.target.value === "adet") onChange({ unit: "adet", piece_count: null, grams_per_piece: null, grams: null, amount: "" });
        else onChange({ unit: "gram", piece_count: null, grams_per_piece: null, grams: null, amount: "" });
      }}><option value="gram">{""+ui("Gram (g)")+""}</option><option value="adet">{""+ui("Adet")+""}</option></select></Field>
      {food.unit === "adet"
        ? <Field label={ui("Adet sayısı")}><input className="v2-input" inputMode="numeric" type="number" min="1" max="5000" step="1" required value={numericValue(food.piece_count)} onChange={e => {
          const piece_count = e.target.value === "" ? null : numberFrom(e.target.value);
          onChange({ piece_count, grams: effectivePieceGrams({ unit: "adet", piece_count, grams_per_piece: food.grams_per_piece }) });
        }} placeholder={ui("Örn. 3")} /></Field>
        : <Field label={ui("Miktar (gram)")}><input className="v2-input" inputMode="decimal" type="number" min="0.1" max="5000" step="0.1" value={numericValue(food.grams)} onChange={e => { const grams = e.target.value === "" ? null : numberFrom(e.target.value); onChange({ grams, amount: portionNote({ grams, amount: food.amount }) }); }} placeholder={ui("Örn. 150")} /></Field>}
    </div>
    {food.unit === "adet" && <div className={styles.twoColumns}><Field label={ui("1 adet kaç gram? (yenilebilir miktar)")} hint={ui("Koç belirler; yumurta boyuna göre değişebilir.")}><input className="v2-input" inputMode="decimal" type="number" min="0.1" max="5000" step="0.1" required value={numericValue(food.grams_per_piece)} onChange={e => {
      const grams_per_piece = e.target.value === "" ? null : numberFrom(e.target.value);
      onChange({ grams_per_piece, grams: effectivePieceGrams({ unit: "adet", piece_count: food.piece_count, grams_per_piece }) });
    }} placeholder={ui("Örn. 50")} /></Field><div className={styles.foodTotal}><span>{""+ui("Hesaplanan toplam")+""}</span><strong>{effectivePieceGrams(food) === null ? "—" : `${formatNutrient(effectivePieceGrams(food)!)} g`}</strong></div></div>}
    <Field label={ui("Porsiyon açıklaması")} hint={ui("İsteğe bağlı açıklama; örn. kabuksuz veya pişmiş ağırlık.")}><input className="v2-input" required={food.unit !== "adet" && food.grams === null} maxLength={160} value={food.amount} onChange={e => onChange({ amount: e.target.value })} placeholder={ui("Örn. kabuksuz / pişmiş ağırlık")} /></Field>
    <div className={styles.macroTop}><span className={styles.hint}>{food.per100 ? ui("Besin değerleri · 100 g için") : ui("Makro bilgisi henüz eklenmedi")}</span><button type="button" className={styles.toggle} onClick={() => onChange({ per100: food.per100 ? null : { calories: NaN, protein_g: NaN, carbs_g: NaN, fats_g: NaN } })}>{food.per100 ? ui("Makroları kaldır") : ui("Makro bilgisi ekle")}</button></div>
    {food.per100 && <div className={styles.macroEditor}><div className={styles.numericGrid}>{NUTRIENTS.map(key => <Field label={key === "calories" ? ui("Kalori (kcal)") : `${ui(NUTRIENT_LABELS[key])} (g)`} key={key}><input className="v2-input" inputMode="decimal" type="number" required min="0" max={key === "calories" ? 1000 : 100} step="0.01" value={numericValue(food.per100![key])} onChange={e => onChange({ per100: { ...food.per100!, [key]: numberFrom(e.target.value) } })} /></Field>)}</div><Field label={ui("Kaynak / ürün etiketi")}><input className="v2-input" required maxLength={500} value={food.source} onChange={e => onChange({ source: e.target.value })} placeholder={ui("Değerleri aldığın ürün veya kaynak")} /></Field></div>}
    {total ? <div className={styles.foodTotal}><span>{displayPortionAmount(food)}</span><strong>{formatNutrient(total.calories)} <small>kcal</small></strong><span>P <b>{formatNutrient(total.protein_g)} g</b></span><span>{""+ui("K")+" "}<b>{formatNutrient(total.carbs_g)} g</b></span><span>{""+ui("Y")+" "}<b>{formatNutrient(total.fats_g)} g</b></span></div> : <p className={styles.hint}>{""+ui("Gram miktarı ve 100 g değerleri eklendiğinde bu porsiyon otomatik hesaplanır.")+""}</p>}
  </>;
}

function NutritionEditor({ meals, onChange, library }: { meals: NutritionMeal[]; onChange: (meals: NutritionMeal[]) => void; library: LibraryFood[] }) {
 const ui=useUiLanguage();

  const editMeal = (id: string, patch: Partial<NutritionMeal>) => onChange(meals.map(meal => meal.id === id ? { ...meal, ...patch } : meal));
  const editFood = (meal: NutritionMeal, id: string, patch: Partial<NutritionFood>) => editMeal(meal.id, { foods: meal.foods.map(food => food.id === id ? { ...food, ...patch } : food) });
  return <><div className={styles.sectionNav} aria-label={ui("Öğünlere git")}>{meals.map(meal => <button type="button" key={meal.id} onClick={() => scrollToSection(`editor-meal-${meal.id}`)}><Icon name="nutrition"/>{meal.meal || "Öğün"}<span>{meal.foods.length}</span></button>)}</div>{meals.map((meal, index) => <section className={styles.sectionCard} key={meal.id} id={`editor-meal-${meal.id}`}>
    <div className={styles.sectionHead}><div className={styles.sectionIdentity}><span className={styles.sectionIcon}><Icon name="nutrition"/></span><div><strong>{meal.meal || "Yeni öğün"}</strong><small>{meal.foods.length}{" "+ui("besin ·")+" "}{meal.foods.reduce((sum, food) => sum + food.alternatives.length, 0)}{" "+ui("alternatif")+""}</small></div></div><RowActions index={index} total={meals.length} label={ui("Öğünü")} onMove={direction => onChange(move(meals, index, direction))} onRemove={() => onChange(meals.filter(row => row.id !== meal.id))} /></div>
    <div className={styles.sectionBody}><Field label={ui("Öğün adı")}><input className="v2-input" required maxLength={80} value={meal.meal} onChange={e => editMeal(meal.id, { meal: e.target.value })} placeholder={ui("Örn. Kahvaltı veya antrenman sonrası")} /></Field>
      {meal.foods.map((food, foodIndex) => <div className={styles.exercise} key={food.id}><div className={styles.rowHead}><div className={styles.itemTitle}><Icon name="nutrition"/><h4>{food.name || "Yeni besin"}</h4></div><RowActions index={foodIndex} total={meal.foods.length} label={ui("Besini")} onMove={direction => editMeal(meal.id, { foods: move(meal.foods, foodIndex, direction) })} onRemove={() => editMeal(meal.id, { foods: meal.foods.filter(row => row.id !== food.id) })} /></div>
        <PortionEditor food={food} library={library} onChange={patch => editFood(meal, food.id, patch)} />
        {food.alternatives.map(alternative => <div key={alternative.id} className={styles.alternative}><div className={styles.rowHead}><div><span className={styles.eyebrow}>{""+ui("Alternatif porsiyon")+""}</span><h4>{alternative.name || "Bir alternatif ekle"}</h4></div><button type="button" className={styles.toggle} onClick={() => editFood(meal, food.id, { alternatives: food.alternatives.filter(item => item.id !== alternative.id) })}>{""+ui("Alternatifi kaldır")+""}</button></div><PortionEditor food={alternative} library={library} onChange={patch => editFood(meal, food.id, { alternatives: food.alternatives.map(item => item.id === alternative.id ? { ...item, ...patch } : item) })} /></div>)}
        <button type="button" className={styles.toggle} disabled={food.alternatives.length >= 5} onClick={() => editFood(meal, food.id, { alternatives: [...food.alternatives, newPortion()] })}><Icon name="plus" width={18} height={18}/>{""+ui("Alternatif ekle")+""}</button>
      </div>)}
      <button type="button" className={styles.addButton} disabled={meal.foods.length >= 30} onClick={() => editMeal(meal.id, { foods: [...meal.foods, newFood()] })}><Icon name="plus"/>{""+ui("Besin ekle")+""}</button>
      <details className={styles.detailFields}><summary>{""+ui("Öğün notu")+" "}<span>{meal.notes ? ui("Not eklendi") : ui("İsteğe bağlı")}</span></summary><Field label={ui("Hazırlama ve tüketim notu")}><textarea className="v2-input" maxLength={2000} value={meal.notes} onChange={e => editMeal(meal.id, { notes: e.target.value })} placeholder={ui("Sporcunun bu öğünle ilgili bilmesini istediklerin")} /></Field></details>
    </div>
  </section>)}<button type="button" className={styles.addButton} disabled={meals.length >= 12} onClick={() => onChange([...meals, newMeal(meals.length + 1)])}><Icon name="plus"/>{""+ui("Yeni öğün ekle")+""}</button></>;
}

function TrainingEditor({ days, onChange }: { days: TrainingDay[]; onChange: (days: TrainingDay[]) => void }) {
 const ui=useUiLanguage();

  const editDay = (id: string, patch: Partial<TrainingDay>) => onChange(days.map(day => day.id === id ? { ...day, ...patch } : day));
  const editExercise = (day: TrainingDay, id: string, patch: Partial<TrainingExercise>) => editDay(day.id, { exercises: day.exercises.map(exercise => exercise.id === id ? { ...exercise, ...patch } : exercise) });
  const [expanded,setExpanded]=useState<Set<string>>(()=>new Set());
  const toggleExercise=(id:string)=>setExpanded(previous=>{const next=new Set(previous);if(next.has(id))next.delete(id);else next.add(id);return next;});
  const expandDay=(day:TrainingDay,open:boolean)=>setExpanded(previous=>{const next=new Set(previous);for(const e of day.exercises){if(open)next.add(e.id);else next.delete(e.id);}return next;});
  const invalid=(e:TrainingExercise)=>!e.name.trim()||!validBatchTargets(e)||Boolean(e.imageUrl?.trim()&&!safeExerciseImageUrl(e.imageUrl))||Boolean(e.video_url?.trim()&&!safeVideoUrl(e.video_url));
  const capacity=(day:TrainingDay)=>availableExerciseSlots(day.exercises);
  const addMany=(day:TrainingDay,names:string[],targets:BatchTargets)=>editDay(day.id,{exercises:appendCatalogExercises(day.exercises,names,targets,newId,name=>findExercise3D(name)?.name)});
  return <><datalist id="undefined-exercise-library">{EXERCISES_3D.map(guide => <option key={guide.id} value={guide.name}>{guide.muscles.map(m => m.name).join(" · ")}</option>)}</datalist><div className={styles.sectionNav} aria-label={ui("Antrenman günlerine git")}>{days.map(day => <button type="button" key={day.id} onClick={() => scrollToSection(`editor-day-${day.id}`)}><Icon name="training"/>{day.day || "Gün"}<span>{day.exercises.length}</span></button>)}</div>{days.map((day, index) => <section className={styles.sectionCard} key={day.id} id={`editor-day-${day.id}`}>
    <div className={styles.sectionHead}><div className={styles.sectionIdentity}><span className={styles.sectionIcon}><Icon name="training"/></span><div><strong>{day.day || "Yeni antrenman günü"}</strong><small>{day.exercises.length}{" "+ui("hareket ·")+" "}{day.exercises.reduce((sum, exercise) => sum + (Number.isFinite(exercise.sets) ? exercise.sets : 0), 0)}{" "+ui("hedef set")+""}</small></div></div><RowActions index={index} total={days.length} label={ui("Günü")} onMove={direction => onChange(move(days, index, direction))} onRemove={() => onChange(days.filter(item => item.id !== day.id))} /></div>
    <div className={styles.sectionBody}><Field label={ui("Gün adı")}><input className="v2-input" required maxLength={80} value={day.day} onChange={e => editDay(day.id, { day: e.target.value })} placeholder={ui("Örn. Üst vücut A")} /></Field>
      <ExercisePicker maxSelection={capacity(day)} dayLabel={day.day} onAddMany={(list,targets)=>addMany(day,list.map(e=>e.name),targets)}/>
      {day.exercises.length>0&&<div className={styles.dayExerciseTools}><span>{day.exercises.length}{" "+ui("hareket")+""}</span><div><button type="button" onClick={()=>expandDay(day,true)}>{""+ui("Tümünü aç")+""}</button><button type="button" onClick={()=>expandDay(day,false)}>{""+ui("Tümünü daralt")+""}</button></div></div>}
      {day.exercises.map((exercise, exerciseIndex) => {
        const needsAttention=invalid(exercise);
        const open=needsAttention||expanded.has(exercise.id);
        const catalog=findExercise3D(exercise.name);
        return <div className={styles.exercise+" "+styles.compactExercise} key={exercise.id} data-open={open}>
          <div className={styles.compactExerciseHead}>
            <button type="button" className={styles.exerciseSummary} aria-expanded={open} disabled={needsAttention} aria-label={(exercise.name||"Yeni hareket")+ui(" ayrıntıları")} onClick={()=>toggleExercise(exercise.id)}>
              <span className={styles.exerciseOrdinal}>{exerciseIndex+1}</span>
              <span className={styles.exerciseSummaryText}><strong>{exercise.name||"Yeni hareket"}</strong><small>{catalog?.muscles[0]?.name?muscleNames[catalog.muscles[0].name]||catalog.muscles[0].name:""}{needsAttention?ui(" · Eksik bilgi"):""}</small></span>
              <span className={styles.exerciseSummaryTargets}><span>{Number.isFinite(exercise.sets)?exercise.sets:"–"} × {exercise.reps||"–"}</span><small>RIR {exercise.rir??"–"} · {Number.isFinite(exercise.rest_seconds)?exercise.rest_seconds:"–"}{" "+ui("sn")+""}</small></span><span className={styles.exerciseChevron} aria-hidden="true">{open?"⌃":"⌄"}</span>
            </button>
            <RowActions compact index={exerciseIndex} total={day.exercises.length} label={ui("Egzersizi")} onMove={direction => editDay(day.id, { exercises: move(day.exercises, exerciseIndex, direction) })} onRemove={() => editDay(day.id, { exercises: day.exercises.filter(item => item.id !== exercise.id) })} />
          </div>
          {open&&<div className={styles.compactExerciseBody} onFocusCapture={()=>setExpanded(previous=>previous.has(exercise.id)?previous:new Set([...previous,exercise.id]))}>
        <Field label={ui("Egzersiz")}><input className="v2-input" required maxLength={120} list="undefined-exercise-library" value={exercise.name} onChange={e => editExercise(day, exercise.id, { name: e.target.value })} placeholder={ui("Egzersiz ara veya kendi adını yaz")} /></Field>
        <ExercisePicker exerciseName={exercise.name} imageUrl={exercise.imageUrl} onSelect3D={name=>editExercise(day,exercise.id,{name,...(findExercise3D(exercise.name)?.name===name?{}:{imageUrl:undefined,video_url:undefined,notes:""})})}/>
        <div className={styles.numericGrid}><Field label={ui("Hedef set")}><input className="v2-input" inputMode="numeric" type="number" min="1" max="30" required value={numericValue(exercise.sets)} onChange={e => editExercise(day, exercise.id, { sets: numberFrom(e.target.value) })} /></Field><Field label={ui("Hedef tekrar")}><input className="v2-input" required maxLength={40} value={exercise.reps} onChange={e => editExercise(day, exercise.id, { reps: e.target.value })} /></Field><Field label="RIR"><input className="v2-input" inputMode="numeric" type="number" min="0" max="10" value={numericValue(exercise.rir)} onChange={e => editExercise(day, exercise.id, { rir: e.target.value === "" ? null : numberFrom(e.target.value) })} placeholder={ui("İsteğe bağlı")} /></Field><Field label={ui("Dinlenme (sn)")}><input className="v2-input" inputMode="numeric" type="number" min="0" max="900" required value={numericValue(exercise.rest_seconds)} onChange={e => editExercise(day, exercise.id, { rest_seconds: numberFrom(e.target.value) })} /></Field></div>
        <details className={styles.detailFields}><summary>{""+ui("Teknik notu, görsel ve video")+" "}<span>{exercise.notes || exercise.video_url || exercise.imageUrl ? ui("Ek bilgi var") : ui("İsteğe bağlı")}</span></summary><Field label={ui("Egzersiz notu")}><textarea className="v2-input" maxLength={2000} value={exercise.notes} onChange={e => editExercise(day, exercise.id, { notes: e.target.value })} placeholder={ui("Teknik, tempo veya dikkat edilecek noktalar")} /></Field><Field label={ui("Özel hareket görseli (HTTPS)")} hint={ui("Kendi görsel bağlantını ekleyebilirsin. Boş bırakırsan kütüphane görseli kullanılır.")}><input className="v2-input" inputMode="url" maxLength={1000} value={exercise.imageUrl ?? ""} onChange={e => editExercise(day, exercise.id, { imageUrl: e.target.value })} placeholder="https://…" /></Field><Field label={ui("Video bağlantısı")}><input className="v2-input" inputMode="url" maxLength={1000} value={exercise.video_url ?? ""} onChange={e => editExercise(day, exercise.id, { video_url: e.target.value })} placeholder="https://…" /></Field></details>

          </div>}
        </div>;
      })}
      <button type="button" className={styles.addButton} disabled={day.exercises.length >= 30} onClick={() => editDay(day.id, { exercises: [...day.exercises, newExercise()] })}><Icon name="plus"/>{""+ui("Özel hareket ekle")+""}</button>
      <details className={styles.detailFields}><summary>{""+ui("Antrenman notu")+" "}<span>{day.notes ? ui("Not eklendi") : ui("İsteğe bağlı")}</span></summary><Field label={ui("Isınma ve antrenman notları")}><textarea className="v2-input" maxLength={2000} value={day.notes ?? ""} onChange={e => editDay(day.id, { notes: e.target.value })} placeholder={ui("Isınma veya antrenman öncesi notlar")} /></Field></details>
    </div>
  </section>)}<button type="button" className={styles.addButton} disabled={days.length >= 14} onClick={() => onChange([...days, newDay(days.length + 1)])}><Icon name="plus"/>{""+ui("Yeni antrenman günü ekle")+""}</button><p className={styles.hint}>{""+ui("Burada program hedeflerini belirlersin. Sporcun her sette gerçekleşen ağırlığı ve tekrarı kaydeder.")+""}</p></>;
}

function validateTraining(days: TrainingDay[]): string | null {
  if (days.length < 1 || days.length > 14) return "Programda 1–14 antrenman günü olmalı.";
  const ids = new Set<string>();
  for (const day of days) {
    if (!day.id || ids.has(day.id)) return "Gün kimliği tekrar ediyor."; ids.add(day.id);
    if (!day.day.trim() || day.day.length > 80 || (day.notes?.length ?? 0) > 2000) return "Gün adını ve notunu kontrol et.";
    if (day.exercises.length < 1 || day.exercises.length > 30) return "Her gün 1–30 egzersiz olmalı.";
    for (const exercise of day.exercises) {
      if (!exercise.id || ids.has(exercise.id)) return "Egzersiz kimliği tekrar ediyor."; ids.add(exercise.id);
      if (!exercise.name.trim() || exercise.name.length > 120 || !exercise.reps.trim() || exercise.reps.length > 40) return "Egzersiz adını ve tekrar hedefini tamamla.";
      if (!Number.isInteger(exercise.sets) || exercise.sets < 1 || exercise.sets > 30) return "Set sayısı 1–30 arasında tam sayı olmalı.";
      if (exercise.rir !== null && (!Number.isInteger(exercise.rir) || exercise.rir < 0 || exercise.rir > 10)) return "RIR 0–10 arasında tam sayı olmalı.";
      if (!Number.isInteger(exercise.rest_seconds) || exercise.rest_seconds < 0 || exercise.rest_seconds > 900) return "Dinlenme süresi 0–900 saniye arasında tam sayı olmalı.";
      if (exercise.notes.length > 2000) return "Egzersiz notu en fazla 2.000 karakter olabilir.";
      if (exercise.video_url?.trim() && !safeVideoUrl(exercise.video_url)) return "Video bağlantısı geçerli bir HTTPS adresi olmalı ve kullanıcı bilgisi içermemeli.";
      if (exercise.imageUrl?.trim() && (!safeExerciseImageUrl(exercise.imageUrl) || exercise.imageUrl.trim().length > 1000)) return "Görsel bağlantısı en fazla 1.000 karakterlik geçerli bir HTTPS adresi olmalı ve kullanıcı bilgisi içermemeli.";
    }
  }
  return null;
}

export function CoachPrograms({ coachId, athletes, initialAthleteId, initialKind = "training", onChange }: { coachId: string; athletes: Profile[]; initialAthleteId?: string; initialKind?: Kind; onChange?: () => void }) {
 const ui=useUiLanguage();

  const [athleteId, setAthleteId] = useState(initialAthleteId || athletes[0]?.id || "");
  const [kind, setKind] = useState<Kind>(initialKind); const [plans, setPlans] = useState<CoachingPlan[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({}); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const pending = useRef(false); const loadVersion = useRef(0);
  const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [archived, setArchived] = useState(false);
  const [library, setLibrary] = useState<LibraryFood[]>([]); const [libraryError, setLibraryError] = useState("");
  const [planSearch, setPlanSearch] = useState("");
  const [templates, setTemplates] = useState<TrainingTemplate[]>([]);
  const [nutritionTemplates, setNutritionTemplates] = useState<NutritionTemplate[]>([]);
  const [templateBusy, setTemplateBusy] = useState(false);
  const context = `${athleteId}:${kind}`; const draft = drafts[context];
  useEffect(() => { if (initialAthleteId) setAthleteId(initialAthleteId); }, [initialAthleteId]);
  useEffect(() => { setKind(initialKind); setNotice(""); }, [initialKind]);
  useEffect(() => { if (!athleteId && athletes[0]) setAthleteId(athletes[0].id); }, [athleteId, athletes]);
  useEffect(() => {
    if (!Object.values(drafts).some(draft => draft.dirty)) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn);
  }, [drafts]);
  const loadPlans = useCallback(async () => {
    const version = ++loadVersion.current; setLoading(true); setError("");
    if (!athleteId) { setPlans([]); setLoading(false); return; }
    try {
      const db = createClient();
      const result = await db.from(kind === "training" ? "training_plans" : "nutrition_plans").select("*").eq("coach_id", coachId).eq("athlete_id", athleteId).order("created_at", { ascending: false }).limit(200);
      if (version !== loadVersion.current) return;
      if (result.error) throw result.error;
      setPlans(result.data ?? []);
    } catch (error) { if (version === loadVersion.current) setError(`Programlar yüklenemedi: ${errText(error)}`); }
    finally { if (version === loadVersion.current) setLoading(false); }
  }, [athleteId, coachId, kind]);
  useEffect(() => { setPlans([]); void loadPlans(); return () => { loadVersion.current++; }; }, [loadPlans]);
  const loadLibrary = useCallback(async () => {
    try { const result = await createClient().from("food_library").select("id,coach_id,name,brand,source,calories,protein_g,carbs_g,fats_g").eq("coach_id", coachId).order("name").limit(1000); if (result.error) throw result.error; setLibrary(result.data ?? []); setLibraryError(""); }
    catch (error) { setLibraryError(`Besin kütüphanesi yüklenemedi: ${errText(error)}`); }
  }, [coachId]);
  useEffect(() => { void loadLibrary(); }, [loadLibrary]);
  const loadTemplates = useCallback(async()=>{
    const response=await createClient().from("ua_training_templates").select("id,coach_id,title,notes,plan_data,updated_at").eq("coach_id",coachId).order("updated_at",{ascending:false}).limit(100);
    if(response.error)throw response.error;
    setTemplates((response.data||[]) as TrainingTemplate[]);
  },[coachId]);
  useEffect(()=>{void loadTemplates().catch(e=>setError("Şablonlar yüklenemedi: "+errText(e)));},[loadTemplates]);
  const loadNutritionTemplates = useCallback(async()=>{
    const result=await createClient().from("ua_nutrition_templates").select("id,coach_id,title,notes,plan_data,calories,protein_g,carbs_g,fats_g,updated_at").eq("coach_id",coachId).order("updated_at",{ascending:false}).limit(100);
    if(result.error)throw result.error;
    setNutritionTemplates((result.data||[]) as NutritionTemplate[]);
  },[coachId]);
  useEffect(()=>{void loadNutritionTemplates().catch(e=>setError("Beslenme şablonları yüklenemedi: "+errText(e)));},[loadNutritionTemplates]);
  function fromNutritionTemplate(template:NutritionTemplate){
    if(!discardAllowed())return;
    const meals=copyNutrition(normalizeNutrition(template.plan_data,template.id),newId);
    setKind("nutrition");
    setDrafts(current=>({...current,[`${athleteId}:nutrition`]:{
      id:null,revision:null,kind:"nutrition",title:template.title,notes:template.notes,athleteId,days:[],meals,
      targets:{calories:template.calories==null?"":String(template.calories),protein_g:template.protein_g==null?"":String(template.protein_g),carbs_g:template.carbs_g==null?"":String(template.carbs_g),fats_g:template.fats_g==null?"":String(template.fats_g)},dirty:true
    }}));
    setNotice("Beslenme şablonu taslağa aktarıldı. Öğrenciyi seçip kaydetmedikçe atanmaz.");setError("");
  }
  async function storeNutritionTemplate(plan:CoachingPlan){
    if(templateBusy)return;
    setTemplateBusy(true);setError("");setNotice("");
    try{
      const db=await assertCoach(coachId);
      const meals=normalizeNutrition(plan.plan_data,plan.id);
      const error=validateNutrition(meals);if(error)throw new Error(error);
      const result=await db.from("ua_nutrition_templates").insert({coach_id:coachId,title:plan.title,notes:plan.notes||"",plan_data:cleanNutritionAmounts(meals),
        calories:plan.calories,protein_g:plan.protein_g,carbs_g:plan.carbs_g,fats_g:plan.fats_g}).select("id").single();
      if(result.error)throw result.error;
      await loadNutritionTemplates();setNotice("Beslenme programı şablonlara kaydedildi. Öğrenci programı değişmedi.");
    }catch(e){setError("Beslenme şablonu kaydedilemedi: "+errText(e));}finally{setTemplateBusy(false);}
  }
  async function deleteNutritionTemplate(template:NutritionTemplate){
    if(templateBusy||!confirm(`“${template.title}” beslenme şablonu silinsin mi? Atanan programlar korunur.`))return;
    setTemplateBusy(true);setError("");
    try{const db=await assertCoach(coachId);const result=await db.from("ua_nutrition_templates").delete().eq("id",template.id).eq("coach_id",coachId).select("id").single();
      if(result.error)throw result.error;await loadNutritionTemplates();setNotice("Beslenme şablonu silindi.");}
    catch(e){setError(errText(e));}finally{setTemplateBusy(false);}
  }
  async function storeTemplate(plan:CoachingPlan){
    if(templateBusy)return;
    setTemplateBusy(true);setError("");setNotice("");
    try{
      const db=await assertCoach(coachId);
      const days=normalizeTraining(plan.plan_data,plan.id);
      if(validateTraining(days))throw new Error("Program şablon olarak kaydedilemedi.");
      const result=await db.from("ua_training_templates").insert({coach_id:coachId,title:plan.title,notes:plan.description||"",plan_data:days.map(day=>({...day,exercises:day.exercises.map(e=>({...e,imageUrl:safeExerciseImageUrl(e.imageUrl)}))}))}).select("id").single();
      if(result.error)throw result.error;
      await loadTemplates();setNotice("Program şablonlara kaydedildi. Öğrenci programı değişmedi.");
    }catch(e){setError("Şablon kaydedilemedi: "+errText(e));}finally{setTemplateBusy(false);}
  }
  function fromTemplate(template:TrainingTemplate){
    if(!discardAllowed())return;
    const days=normalizeTraining(template.plan_data,template.id).map(day=>({...day,id:newId(),exercises:day.exercises.map(({legacy_entry:_legacy,...exercise})=>({...exercise,id:newId()}))}));
    setKind("training");
    setDrafts(current=>({...current,[`${athleteId}:training`]:{id:null,revision:null,kind:"training",title:template.title,notes:template.notes,athleteId,days,meals:[],targets:emptyTargets(),dirty:true}}));
    setNotice("Şablon taslağa aktarıldı. Sporcuyu seç ve programı kaydet.");setError("");
  }
  async function deleteTemplate(template:TrainingTemplate){
    if(templateBusy||!confirm(`“${template.title}” şablonu silinsin mi? Atanan programlar korunur.`))return;
    setTemplateBusy(true);setError("");try{
      const db=await assertCoach(coachId);const r=await db.from("ua_training_templates").delete().eq("id",template.id).eq("coach_id",coachId).select("id").single();
      if(r.error)throw r.error;await loadTemplates();setNotice("Şablon silindi. Atanmış programlar değişmedi.");
    }catch(e){setError(errText(e));}finally{setTemplateBusy(false);}
  }
  function updateDraft(patch: Partial<Draft>) { setDrafts(current => current[context] ? { ...current, [context]: { ...current[context], ...patch, dirty: true } } : current); setNotice(""); }
  function discardAllowed() { return !draft?.dirty || confirm("Bu taslaktaki kaydedilmemiş değişiklikler silinsin mi?"); }
  function createDraft() {
    if (!discardAllowed()) return;
    setDrafts(current => ({ ...current, [context]: { id: null, revision: null, kind, title: "", notes: "", athleteId, days: [newDay(1)], meals: [newMeal(1)], targets: emptyTargets(), dirty: false } })); setError(""); setNotice("");
  }
  function openPlan(plan: CoachingPlan, copy: boolean) {
    if (!discardAllowed()) return;
    const raw = Array.isArray(plan.plan_data) ? plan.plan_data : plan.plan_data && typeof plan.plan_data === "object" ? (plan.plan_data as Record<string, unknown>)[kind === "training" ? "days" : "meals"] : null;
    if (!Array.isArray(raw) || raw.some(row => !row || typeof row !== "object" || !Array.isArray(row[kind === "training" ? "exercises" : "foods"]) || row[kind === "training" ? "exercises" : "foods"].some((item: unknown) => !item || typeof item !== "object"))) { setError("Bu programın yapısı otomatik düzenlemeye uygun değil. Mevcut veri korunuyor; yeni program oluşturabilirsin."); return; }
    let days = kind === "training" ? normalizeTraining(plan.plan_data, plan.id) : [];
    let meals = kind === "nutrition" ? normalizeNutrition(plan.plan_data, plan.id) : [];
    if (copy) { days = days.map(day => ({ ...day, id: newId(), exercises: day.exercises.map(({ legacy_entry: _legacy, ...exercise }) => ({ ...exercise, id: newId() })) })); meals = copyNutrition(meals, newId); }
    setDrafts(current => ({ ...current, [context]: { id: copy ? null : plan.id, revision: copy ? null : plan.updated_at, kind, title: `${plan.title}${copy ? " · Kopya" : ""}`.slice(0, 120), notes: (kind === "training" ? plan.description : plan.notes) ?? "", athleteId, days, meals, targets: Object.fromEntries(NUTRIENTS.map(key => [key, plan[key] != null ? String(plan[key]) : ""])) as Targets, dirty: copy } })); setError(""); setNotice(copy ? "Kopya taslak hazır. Sporcu seçip kaydettiğinde ayrı bir program atanır." : "");
  }
  async function toggleActive(plan: CoachingPlan) {
    if (pending.current || !confirm(plan.is_active ? `“${plan.title}” arşivlensin mi? Sporcu aktif programlarında görmeyecek; kayıtları korunacak.` : `“${plan.title}” tekrar aktif olsun mu?`)) return;
    pending.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const db = await assertCoach(coachId);
      const result = await db.from(kind === "training" ? "training_plans" : "nutrition_plans").update({ is_active: !plan.is_active, updated_at: new Date().toISOString() }).eq("id", plan.id).eq("coach_id", coachId).eq("athlete_id", athleteId).eq("updated_at", plan.updated_at).select("id,updated_at").single();
      if (result.error) throw result.error; if (!result.data) throw new Error("Program değişmiş olabilir. Listeyi yenile.");
      if (draft?.id === plan.id) setDrafts(current => ({ ...current, [context]: { ...current[context], revision: result.data.updated_at } }));
      setNotice(plan.is_active ? "Program arşivlendi." : "Program aktif edildi."); await loadPlans(); onChange?.();
    } catch (error) { setError(`İşlem tamamlanamadı: ${errText(error)}`); } finally { pending.current = false; setBusy(false); }
  }
  async function save(event: FormEvent) {
    event.preventDefault(); if (!draft || pending.current) return; pending.current = true; setBusy(true); setError(""); setNotice("");
    try {
      if (!draft.title.trim() || draft.title.length > 120 || draft.notes.length > 4000) throw new Error("Program adını ve notunu kontrol et.");
      if (!athletes.some(athlete => athlete.id === draft.athleteId)) throw new Error("Program için bağlı bir sporcu seç.");
      const validation = kind === "training" ? validateTraining(draft.days) : validateNutrition(draft.meals); if (validation) throw new Error(validation);
      const db = await assertCoach(coachId); const base = { coach_id: coachId, athlete_id: draft.athleteId, title: draft.title.trim(), updated_at: new Date().toISOString() };
      let saved: CoachingPlan;
      if (kind === "training") {
        const payload = { ...base, description: draft.notes.trim(), plan_data: draft.days.map(day => ({ ...day, exercises: day.exercises.map(exercise => ({ ...exercise, imageUrl: safeExerciseImageUrl(exercise.imageUrl) })) })) };
        const result = draft.id
          ? await db.from("training_plans").update(payload).eq("id", draft.id).eq("coach_id", coachId).eq("athlete_id", athleteId).eq("updated_at", draft.revision!).select("*").single()
          : await db.from("training_plans").insert({ ...payload, is_active: true }).select("*").single();
        if (result.error) throw result.error; if (!result.data) throw new Error("Program kaydı doğrulanamadı."); saved = result.data;
      } else {
        const summary = summarizeNutrition(draft.meals.flatMap(meal => meal.foods));
        const macros: Record<keyof Nutrients, number | null> = { calories: null, protein_g: null, carbs_g: null, fats_g: null };
        for (const key of NUTRIENTS) {
          const value = summary.complete ? summary.totals[key] : draft.targets[key] === "" ? null : numberFrom(draft.targets[key]);
          if (value !== null && (!Number.isFinite(value) || value < 0 || value > (key === "calories" ? 30000 : 99999))) throw new Error("Günlük hedef değerlerini kontrol et.");
          macros[key] = value === null ? null : key === "calories" ? Math.round(value) : Math.round(value * 100) / 100;
        }
        const payload = { ...base, notes: draft.notes.trim(), plan_data: cleanNutritionAmounts(draft.meals), ...macros };
        const result = draft.id
          ? await db.from("nutrition_plans").update(payload).eq("id", draft.id).eq("coach_id", coachId).eq("athlete_id", athleteId).eq("updated_at", draft.revision!).select("*").single()
          : await db.from("nutrition_plans").insert({ ...payload, is_active: true }).select("*").single();
        if (result.error) throw result.error; if (!result.data) throw new Error("Program kaydı doğrulanamadı."); saved = result.data;
      }
      setDrafts(current => ({ ...current, [context]: { ...draft, days: kind === "training" ? normalizeTraining(saved.plan_data, saved.id) : draft.days, meals: cleanNutritionAmounts(draft.meals), id: saved.id, revision: saved.updated_at, dirty: false } }));
      if (draft.athleteId !== athleteId) {
        setDrafts(current => { const next = { ...current }; delete next[context]; return next; });
        setAthleteId(draft.athleteId);
      }
      setNotice(`Program kaydedildi${saved.is_active ? "; sporcunun aktif programlarında görünecek." : "; arşivde tutuluyor."}`);
      await loadPlans(); onChange?.();
    } catch (error) { setError(`Kaydedilemedi. Taslağın korunuyor. ${errText(error)}`); } finally { pending.current = false; setBusy(false); }
  }
  const nutritionSummary = draft?.kind === "nutrition" ? summarizeNutrition(draft.meals.flatMap(meal => meal.foods)) : null;
  const visiblePlans = plans.filter(plan => (archived || plan.is_active) && plan.title.toLocaleLowerCase("tr").includes(planSearch.toLocaleLowerCase("tr")));
  const selectedAthlete = athletes.find(athlete => athlete.id === athleteId);
  const sectionCount = draft ? kind === "training" ? draft.days.length : draft.meals.length : 0;
  const itemCount = draft ? kind === "training" ? draft.days.reduce((sum, day) => sum + day.exercises.length, 0) : draft.meals.reduce((sum, meal) => sum + meal.foods.length, 0) : 0;
  const totalSets = draft?.days.reduce((sum, day) => sum + day.exercises.reduce((sets, exercise) => sets + (Number.isFinite(exercise.sets) ? exercise.sets : 0), 0), 0) ?? 0;
  if (!athletes.length) return <div className="v2-empty"><h3>{""+ui("Önce bir sporcu ekle")+""}</h3><p>{""+ui("Sporcunu ekledikten sonra antrenman ve beslenme programlarını burada hazırlayabilirsin.")+""}</p></div>;
  return <div className={styles.workspace}>
    <header className={styles.studioHeader}>
      <div className={styles.studioIntro}><span className={styles.studioIcon}><Icon name={kind === "training" ? "training" : "nutrition"} width={28} height={28}/></span><div><span className={styles.eyebrow}>{""+ui("UNDEFINED · Program stüdyosu")+""}</span><h2>{kind === "training" ? ui("Her hareketin bir planı var.") : ui("Her öğün, sporcuna özel.")}</h2><p>{kind === "training" ? ui("Günleri oluştur, hareketleri seç, hedefleri netleştir.") : ui("Öğünleri kur, porsiyonları ayarla, makroları birlikte gör.")}</p></div></div>
      <div className={styles.toolbar}><div className={styles.athleteSelect}><span className={styles.athleteAvatar}>{selectedAthlete ? displayName(selectedAthlete).slice(0, 2).toLocaleUpperCase("tr") : ""}</span><Field label={ui("Programlarını yönettiğin sporcu")}><select className="v2-input" value={athleteId} disabled={busy} onChange={e => { setAthleteId(e.target.value); setNotice(""); }}>{athletes.map(athlete => <option key={athlete.id} value={athlete.id}>{displayName(athlete)}</option>)}</select></Field></div><div className={styles.segmented} aria-label={ui("Program türü")}>{(["training", "nutrition"] as const).map(value => <button key={value} type="button" aria-pressed={kind === value} disabled={busy} onClick={() => { setKind(value); setNotice(""); }}><Icon name={value === "training" ? "training" : "nutrition"} width={18} height={18}/>{value === "training" ? ui("Antrenman") : ui("Beslenme")}</button>)}</div></div>
    </header>
    {kind === "training" && <section className="v2-card" aria-label={ui("Program şablonlarım")} style={{marginBottom:18}}>
      <div className="v2-section-heading"><div><h3>{""+ui("Şablonlarım")+""}</h3><p className="v2-muted">{""+ui("Kaydettiğin antrenmanları farklı sporculara yeniden ata.")+""}</p></div><span className="v2-muted">{templates.length}{" "+ui("şablon")+""}</span></div>
      {templates.length===0?<p className="v2-muted">{""+ui("Kayıtlı şablon yok. Bir programın yanındaki “Şablon kaydet” seçeneğini kullan.")+""}</p>:<div style={{display:"grid",gap:9}}>{templates.map(t=><div key={t.id} style={{border:"1px solid #ffffff22",padding:12,borderRadius:12,display:"flex",justifyContent:"space-between",flexWrap:"wrap",alignItems:"center",gap:10}}><div><strong>{t.title}</strong><p className="v2-muted" style={{margin:0}}>{Array.isArray(t.plan_data)?t.plan_data.length:0}{" "+ui("gün")+""}</p><details style={{marginTop:8}}><summary>{""+ui("Hareketler ve yapılışları")+""}</summary><div style={{display:"grid",gap:12,marginTop:10}}>{normalizeTraining(t.plan_data,t.id).map(day=><div key={day.id}><strong>{day.day}</strong>{day.exercises.map(e=><div key={e.id} style={{marginTop:7}}><span>{e.name} · {e.sets} × {e.reps}</span><ExerciseGuide exerciseName={e.name} imageUrl={e.imageUrl} videoUrl={e.video_url}/></div>)}</div>)}</div></details></div><div style={{display:"flex",gap:8}}><button className="v2-button secondary" type="button" disabled={templateBusy||busy} onClick={()=>fromTemplate(t)}>{""+ui("Şablondan ata")+""}</button><button type="button" className="v2-button secondary" disabled={templateBusy||busy} onClick={()=>void deleteTemplate(t)}>{""+ui("Sil")+""}</button></div></div>)}</div>}
    </section>}
    {kind === "nutrition" && <section className="v2-card" aria-label={ui("Beslenme şablonlarım")} style={{marginBottom:18}}>
      <div className="v2-section-heading"><div><h3>{""+ui("Beslenme şablonlarım")+""}</h3><p className="v2-muted">{""+ui("Kendi koç hesabında sakla; sporcuya yalnızca istediğinde ata.")+""}</p></div><span className="v2-muted">{nutritionTemplates.length}{" "+ui("şablon")+""}</span></div>
      {nutritionTemplates.length===0?<p className="v2-muted">{""+ui("Henüz beslenme şablonu yok. Mevcut bir beslenme programından “Şablon kaydet” ile oluşturabilirsin.")+""}</p>:
        <div style={{display:"grid",gap:9}}>{nutritionTemplates.map(t=><div key={t.id} style={{border:"1px solid #ffffff22",padding:12,borderRadius:12,display:"flex",justifyContent:"space-between",flexWrap:"wrap",alignItems:"center",gap:10}}>
          <div><strong>{t.title}</strong><p className="v2-muted" style={{margin:0}}>{Array.isArray(t.plan_data)?t.plan_data.length:0}{" "+ui("öğün ·")+" "}{t.calories??"—"} kcal · P {t.protein_g??"—"}{" "+ui("g · K")+" "}{t.carbs_g??"—"}{" "+ui("g · Y")+" "}{t.fats_g??"—"} g</p></div>
          <div style={{display:"flex",gap:8}}><button type="button" className="v2-button secondary" disabled={templateBusy||busy} onClick={()=>fromNutritionTemplate(t)}>{""+ui("Şablondan ata")+""}</button><button type="button" className="v2-button secondary" disabled={templateBusy||busy} onClick={()=>void deleteNutritionTemplate(t)}>{""+ui("Sil")+""}</button></div>
        </div>)}</div>}
    </section>}
    {kind === "nutrition" && <FoodLibrary coachId={coachId} foods={library} onRefresh={loadLibrary} />}
    {kind === "nutrition" && libraryError && <div className="v2-error" role="alert">{libraryError} <button type="button" className="v2-button secondary" onClick={() => void loadLibrary()}>{""+ui("Tekrar dene")+""}</button></div>}
    <div className={styles.layout}><aside className={styles.planRail}><div className={styles.libraryHead}><h3>{""+ui("Program kitaplığı")+""}</h3><span>{loading ? "—" : plans.length}</span></div><button type="button" className={`v2-button ${styles.newProgram}`} disabled={busy} onClick={createDraft}><Icon name="plus" width={18} height={18}/>{""+ui("Yeni program")+""}</button><label className={styles.planSearch}><Icon name="search" width={18} height={18}/><input aria-label={ui("Program ara")} value={planSearch} onChange={e => setPlanSearch(e.target.value)} placeholder={ui("Program ara")}/></label><div className={styles.allProgramsHead}><label><input type="checkbox" checked={archived} onChange={e => setArchived(e.target.checked)} />{" "+ui("Arşivdekiler")+""}</label><button type="button" className={styles.refreshButton} aria-label={ui("Program listesini yenile")} title={ui("Yenile")} disabled={loading || busy} onClick={() => void loadPlans()}><Icon name="refresh" width={18} height={18}/></button></div><div className={styles.libraryList}>
      {loading ? <div className="v2-empty" role="status">{""+ui("Programlar yükleniyor…")+""}</div> : visiblePlans.length ? visiblePlans.map(plan => <article className={`${styles.planCard} ${draft?.id === plan.id ? styles.selectedPlan : ""} ${plan.is_active ? "" : styles.archived}`} key={plan.id}><div className={styles.planMeta}><span>{plan.is_active ? ui("Aktif") : ui("Arşivde")}</span><time>{formatDate(plan.updated_at || plan.created_at)}</time></div><button type="button" className={styles.planOpen} disabled={busy} aria-pressed={draft?.id === plan.id} onClick={() => openPlan(plan, false)}><h4>{plan.title}</h4><span>{draft?.id === plan.id ? ui("Düzenleniyor") : ui("Programı düzenle")}</span></button><div className={styles.planActions}><button type="button" disabled={busy} onClick={() => openPlan(plan, true)}>{""+ui("Kopyala")+""}</button>{kind === "training" ? <button type="button" disabled={busy||templateBusy} onClick={()=>void storeTemplate(plan)}>{""+ui("Şablon kaydet")+""}</button> : <button type="button" disabled={busy||templateBusy} onClick={()=>void storeNutritionTemplate(plan)}>{""+ui("Şablon kaydet")+""}</button>}<button type="button" disabled={busy} onClick={() => void toggleActive(plan)}>{plan.is_active ? ui("Arşivle") : ui("Aktif et")}</button></div></article>) : <div className="v2-empty">{planSearch ? ui("Aramana uygun program yok.") : archived ? ui("Henüz program yok.") : ui("Henüz aktif program yok.")}</div>}
    </div><div className={styles.railNote}><Icon name="check" width={17} height={17}/><p>{""+ui("Kaydettiğin aktif program sporcunun panelinde görünür.")+""}</p></div></aside><div className={styles.editor}>
      {notice && <p className={styles.success} role="status">{ui(notice)}</p>}{error && <div className="v2-error" role="alert">{ui(error)}</div>}
      {!draft ? <div className={styles.emptyEditor}><span className={styles.emptyIcon}><Icon name={kind === "training" ? "training" : "nutrition"} width={38} height={38}/></span><span className={styles.eyebrow}>{kind === "training" ? ui("Antrenman stüdyosu") : ui("Beslenme stüdyosu")}</span><h3>{""+ui("İyi bir plan, burada başlar.")+""}</h3><p>{kind === "training" ? ui("Sporcuna özel antrenman günleri, net hedefler ve hareket rehberleriyle programını hazırla.") : ui("Öğünlerini ve alternatiflerini hazırla. Gram değiştikçe besin değerleri birlikte hesaplansın.")}</p><button type="button" className="v2-button" onClick={createDraft}><Icon name="plus" width={18} height={18}/>{""+ui("Program oluştur")+""}</button><span className={styles.emptyFoot}>{""+ui("Kayıtlı programlarından birini açarak da devam edebilirsin.")+""}</span></div> : <>
        <div className={styles.editorHeader}><div><span className={styles.eyebrow}>{kind === "training" ? ui("Antrenman planı") : ui("Beslenme planı")}</span><h3>{draft.title || (draft.id ? "Programı düzenle" : "Yeni program")}</h3></div><span className={`${styles.badge} ${!draft.dirty && draft.id ? styles.savedBadge : ""}`}>{!draft.dirty && draft.id && <Icon name="check" width={15} height={15}/>} {draft.dirty ? ui("Kaydedilmedi") : draft.id ? ui("Kaydedildi") : ui("Taslak")}</span></div>
        <div className={styles.draftOverview}><div><span>{kind === "training" ? ui("Antrenman günü") : ui("Öğün")}</span><strong>{sectionCount}</strong></div><div><span>{kind === "training" ? ui("Hareket") : ui("Besin")}</span><strong>{itemCount}</strong></div><div><span>{kind === "training" ? ui("Hedef set") : ui("Makro bilgisi tam")}</span><strong>{kind === "training" ? totalSets : `${nutritionSummary?.known ?? 0}/${nutritionSummary?.count ?? 0}`}</strong></div></div>
        <form className={styles.form} onSubmit={save}><fieldset disabled={busy}><div className={styles.programInfo}><div className={styles.infoHeading}><h4>{""+ui("Program bilgileri")+""}</h4><span>{""+ui("Sporcunun göreceği başlık")+""}</span></div><div className={!draft.id ? styles.twoColumns : ""}><Field label={ui("Program adı")}><input className="v2-input" required maxLength={120} value={draft.title} onChange={e => updateDraft({ title: e.target.value })} placeholder={kind === "training" ? ui("Örn. Hipertrofi · 4 günlük plan") : ui("Örn. Antrenman günü beslenmesi")} /></Field>
          {!draft.id && <Field label={ui("Atanacak sporcu")}><select className="v2-input" value={draft.athleteId} onChange={e => updateDraft({ athleteId: e.target.value })}>{athletes.map(athlete => <option key={athlete.id} value={athlete.id}>{displayName(athlete)}</option>)}</select></Field>}</div></div>
          {kind === "training" ? <TrainingEditor days={draft.days} onChange={days => updateDraft({ days })} /> : <>
            {nutritionSummary && nutritionSummary.known > 0 && <MacroSummary totals={nutritionSummary.totals} label={nutritionSummary.complete ? ui("Günlük planın özeti") : ui("Bilinen besin değerlerinin toplamı")} />}
            <NutritionEditor meals={draft.meals} onChange={meals => updateDraft({ meals })} library={library} />
            {nutritionSummary && !nutritionSummary.complete && <div className={styles.warning}>{nutritionSummary.count - nutritionSummary.known}{" "+ui("besinin gram veya makro bilgisi eksik. Bunların kalorisi toplamda sıfır kabul edilmez; günlük toplam henüz tamamlanmadı.")+""}</div>}
            {!nutritionSummary?.complete && <details className={styles.foodManager}><summary>{""+ui("Günlük hedefler (isteğe bağlı)")+""}</summary><div className={`${styles.numericGrid} ${styles.managerBody}`}>{NUTRIENTS.map(key => <Field key={key} label={`${ui(NUTRIENT_LABELS[key])} ${key === "calories" ? "(kcal)" : "(g)"}`}><input className="v2-input" type="number" min="0" max={key === "calories" ? 30000 : 99999} step={key === "calories" ? "1" : "0.01"} value={draft.targets[key]} onChange={e => updateDraft({ targets: { ...draft.targets, [key]: e.target.value } })} /></Field>)}</div><p className={styles.hint}>{""+ui("Besinlerin tamamı hesaplanabildiğinde hedef yerine hesaplanan toplam kaydedilir.")+""}</p></details>}
          </>}
          <div className={styles.programInfo}><Field label={ui("Program notu (isteğe bağlı)")}><textarea className="v2-input" maxLength={4000} value={draft.notes} onChange={e => updateDraft({ notes: e.target.value })} placeholder={ui("Sporcunun programında göreceği not")} /></Field></div>
        </fieldset><div className={styles.savebar}><div><span className={styles.saveState}><Icon name={draft.dirty || !draft.id ? "training" : "check"} width={18} height={18}/>{busy ? ui("Kaydediliyor…") : draft.dirty || !draft.id ? ui("Programın hazır olduğunda kaydet.") : ui("Değişiklikler kaydedildi.")}</span><small>{sectionCount} {kind === "training" ? ui("gün") : ui("öğün")} · {itemCount} {kind === "training" ? ui("hareket") : ui("besin")}</small></div><button className="v2-button" disabled={busy || !!draft.id && !draft.dirty}>{busy ? ui("Kaydediliyor…") : draft.id ? ui("Değişiklikleri kaydet") : ui("Programı kaydet ve ata")}</button></div></form>
      </>}
    </div></div>
  </div>;
}

