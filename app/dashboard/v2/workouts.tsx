"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import type { CoachingPlan, TrainingExercise } from "@/lib/coaching/types";
import { formatDate, localDate } from "@/lib/coaching/types";
import {
  aggregateSets, decodeLegacySet, durationLabel, elapsedSeconds,
  normalizeTraining, parseSetValues, selectMovementHistory,
} from "@/lib/coaching/workouts";
import type { LegacyWorkoutSet, WorkoutSession, WorkoutSet } from "@/lib/coaching/workouts";
import { ExerciseGuide } from "./exercise-guide";
import styles from "./workouts.module.css";

const number = (value: number) => value.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
const WORKOUT_UPDATED = "undefined:workout-updated";

function errorText(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "code" in error) {
    if (error.code === "23505") return "Devam eden bir antrenmanın var. Sayfayı yenileyerek kaldığın yerden devam et.";
    if (error.code === "42501") return "Bu kayıt için erişimin doğrulanamadı. Oturumunu ve koç bağlantını kontrol et.";
  }
  return fallback;
}

async function sessionSets(athleteId: string, sessionId: string): Promise<WorkoutSet[]> {
  const db = createClient();
  const result: WorkoutSet[] = [];
  for (let offset = 0; offset < 10_000; offset += 500) {
    const { data, error } = await db.from("workout_sets").select("*")
      .eq("athlete_id", athleteId).eq("session_id", sessionId)
      .order("exercise_id").order("set_index").range(offset, offset + 499);
    if (error) throw error;
    const rows = (data ?? []) as WorkoutSet[];
    result.push(...rows);
    if (rows.length < 500) return result;
  }
  throw new Error("Set sayısı yükleme sınırını aştı.");
}

function useClock(enabled: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!enabled) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [enabled]);
  return now;
}

type Previous = { weight: number; reps: number; date: string } | null;

function SetEntry({ exercise, index, saved, previous, best, disabled, onSave, onDirty }: {
  exercise: TrainingExercise;
  index: number;
  saved?: WorkoutSet;
  previous: Previous;
  best: number | null;
  disabled: boolean;
  onSave: (exercise: TrainingExercise, index: number, weight: number, reps: number, completed: boolean) => Promise<boolean>;
  onDirty: (key: string, dirty: boolean) => void;
}) {
 const ui=useUiLanguage();

  const [weight, setWeight] = useState(saved ? String(saved.weight_kg) : "");
  const [reps, setReps] = useState(saved ? String(saved.reps) : "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const mutation = useRef(false);
  const key = `${exercise.id}:${index}`;
  const values = parseSetValues(weight, reps);
  const unchanged = !!saved && values?.weight === Number(saved.weight_kg) && values?.reps === saved.reps;
  const dirty = saved ? !unchanged : weight !== "" || reps !== "";

  useEffect(() => { onDirty(key, dirty); return () => onDirty(key, false); }, [dirty, key, onDirty]);

  async function save(event: FormEvent, completed = true) {
    event.preventDefault();
    if (mutation.current || disabled) return;
    if (!values) { setError("Ağırlık 0–2000 kg, tekrar 1–1000 arasında olmalı."); return; }
    mutation.current = true;
    setPending(true);
    setError("");
    try {
      const success = await onSave(exercise, index, values.weight, values.reps, completed);
      if (!success) setError("Set kaydedilemedi. Girdiğin değerler korunuyor; tekrar dene.");
    } finally { mutation.current = false; setPending(false); }
  }

  return <div className={`${styles.setRow} ${saved?.completed && unchanged ? styles.saved : ""}`}>
    <form onSubmit={save} className={styles.setForm}>
      <span className={styles.setIndex} aria-label={`${index + 1}. set`}>{index + 1}</span>
      <label className={styles.setField}><span>Kg</span><input className="v2-input" aria-label={`${exercise.name}, ${index + 1}. set, kilogram`} inputMode="decimal" autoComplete="off" placeholder={previous ? String(previous.weight) : "0"} value={weight} disabled={disabled || pending} onChange={event => setWeight(event.target.value)} maxLength={8} required /></label>
      <label className={styles.setField}><span>{""+ui("Tekrar")+""}</span><input className="v2-input" aria-label={`${exercise.name}, ${index + 1}. set, tekrar`} inputMode="numeric" autoComplete="off" placeholder={previous ? String(previous.reps) : "—"} value={reps} disabled={disabled || pending} onChange={event => setReps(event.target.value)} maxLength={4} required /></label>
      <button className={`v2-button ${styles.saveButton}`} disabled={disabled || pending || (!!saved?.completed && unchanged)} aria-label={`${exercise.name}, ${index + 1}. seti kaydet`}>
        {pending ? "…" : saved?.completed && unchanged ? "✓" : ui("Kaydet")}
      </button>
    </form>
    <div className={styles.setMeta}>
      <span>{previous ? `${ui("Önceki:")} ${number(previous.weight)} kg × ${previous.reps}` : ui("Önceki seans kaydı yok.")}</span>
      {saved?.completed && unchanged && <button type="button" className={styles.undo} disabled={disabled || pending} onClick={event => void save(event, false)}>{""+ui("Geri al")+""}</button>}
    </div>
    {saved?.completed && unchanged && best !== null && Number(saved.weight_kg) > best && <p className={styles.record}>{""+ui("Bu harekette yeni ağırlık rekorun.")+""}</p>}
    {error && <p className="v2-error" role="alert">{ui(error)}</p>}
  </div>;
}

export function WorkoutPanel({ athleteId, plan, onChange }: { athleteId: string; plan: CoachingPlan; onChange?: () => void }) {
 const ui=useUiLanguage();

  const days = useMemo(() => normalizeTraining(plan.plan_data, plan.id), [plan.plan_data, plan.id]);
  const [selectedDay, setSelectedDay] = useState(days[0]?.id ?? "");
  const [active, setActive] = useState<WorkoutSession | null>(null);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [history, setHistory] = useState<WorkoutSet[]>([]);
  const [legacy, setLegacy] = useState<LegacyWorkoutSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(0);
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [completed, setCompleted] = useState<WorkoutSession | null>(null);
  const [notes, setNotes] = useState("");
  const [restUntil, setRestUntil] = useState(0);
  const [restName, setRestName] = useState("");
  const [restNow, setRestNow] = useState(Date.now());
  const request = useRef(0);
  const mounted = useRef(true);
  const mutation = useRef(false);
  const setMutations = useRef(new Set<string>());
  const now = useClock(!!active);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; request.current += 1; }; }, []);

  const load = useCallback(async () => {
    const ticket = ++request.current;
    setLoading(true);
    setError("");
    try {
      const db = createClient();
      const [sessionResult, setResult, legacyResult] = await Promise.all([
        db.from("workout_sessions").select("*").eq("athlete_id", athleteId).is("completed_at", null).maybeSingle(),
        db.from("workout_sets").select("*").eq("athlete_id", athleteId).eq("completed", true).order("updated_at", { ascending: false }).limit(1000),
        db.from("ua_v2_logs").select("entry_key,log_date,payload").eq("athlete_id", athleteId).eq("kind", "set").order("log_date", { ascending: false }).limit(500),
      ]);
      if (sessionResult.error) throw sessionResult.error;
      if (setResult.error) throw setResult.error;
      if (legacyResult.error) throw legacyResult.error;
      const current = sessionResult.data as WorkoutSession | null;
      const currentSets = current ? await sessionSets(athleteId, current.id) : [];
      if (!mounted.current || request.current !== ticket) return;
      setActive(current);
      setSets(currentSets);
      setNotes(current?.notes ?? "");
      setHistory((setResult.data ?? []) as WorkoutSet[]);
      setLegacy((legacyResult.data ?? []) as LegacyWorkoutSet[]);
      setDirtyKeys(new Set());
    } catch (failure) {
      if (mounted.current && request.current === ticket) setError(errorText(failure, "Antrenman kayıtları yüklenemedi. Bağlantını kontrol edip yeniden dene."));
    } finally { if (mounted.current && request.current === ticket) setLoading(false); }
  }, [athleteId]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!restUntil) return;
    const tick = () => {
      const time = Date.now();
      setRestNow(time);
      if (time >= restUntil) window.clearInterval(timer);
    };
    const timer = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(timer);
  }, [restUntil]);

  const trackDirty = useCallback((key: string, dirty: boolean) => {
    setDirtyKeys(current => {
      if (current.has(key) === dirty) return current;
      const next = new Set(current);
      if (dirty) next.add(key); else next.delete(key);
      return next;
    });
  }, []);

  const activeDay = active ? normalizeTraining([active.day_snapshot], active.plan_id)[0] : null;
  const day = activeDay ?? days.find(item => item.id === selectedDay) ?? days[0];
  const totals = aggregateSets(sets);
  const planned = active?.planned_sets ?? day?.exercises.reduce((sum, exercise) => sum + exercise.sets, 0) ?? 0;
  const completedPercent = planned ? Math.min(100, Math.round(totals.completedSets / planned * 100)) : 0;
  const oldSets = useMemo(() => legacy.map(decodeLegacySet).filter((row): row is NonNullable<ReturnType<typeof decodeLegacySet>> => row !== null), [legacy]);
  const today = localDate();
  const dateBlocked = !!((plan.starts_on && plan.starts_on > today) || (plan.ends_on && plan.ends_on < today));
  const secondsLeft = Math.max(0, Math.ceil((restUntil - restNow) / 1000));

  function rest(exercise: TrainingExercise) {
    setRestName(exercise.name);
    setRestNow(Date.now());
    setRestUntil(Date.now() + exercise.rest_seconds * 1000);
  }

  async function start() {
    if (mutation.current || active || !day || !plan.is_active) return;
    mutation.current = true;
    setBusy(true);
    setError("");
    setCompleted(null);
    try {
      const db = createClient();
      const { data: fresh, error: freshError } = await db.from("training_plans").select("id,title,plan_data,is_active,starts_on,ends_on").eq("id", plan.id).eq("athlete_id", athleteId).single();
      if (freshError || !fresh?.is_active) throw freshError ?? new Error("Program artık aktif değil.");
      if ((fresh.starts_on && fresh.starts_on > localDate()) || (fresh.ends_on && fresh.ends_on < localDate())) throw new Error("Program tarihi uygun değil.");
      const freshDay = normalizeTraining(fresh.plan_data, plan.id).find(item => item.id === day.id);
      if (!freshDay || !freshDay.exercises.length) {
        setError("Koçun programı güncelledi. Güncel günleri görmek için sayfayı yenile.");
        onChange?.();
        return;
      }
      const payload = {
        athlete_id: athleteId, plan_id: plan.id, day_id: freshDay.id, day_name: freshDay.day,
        program_title: fresh.title, day_snapshot: freshDay, log_date: localDate(),
        planned_sets: freshDay.exercises.reduce((sum, exercise) => sum + exercise.sets, 0), notes: "",
      };
      const { data, error: saveError } = await db.from("workout_sessions").insert(payload).select("*").single();
      if (saveError || !data) throw saveError ?? new Error("Kayıt doğrulanamadı.");
      if (!mounted.current) return;
      setActive(data as WorkoutSession);
      setSets([]);
      setNotes("");
      setDirtyKeys(new Set());
      window.dispatchEvent(new CustomEvent(WORKOUT_UPDATED, { detail: { athleteId } }));
      onChange?.();
    } catch (failure) {
      if (mounted.current) setError(errorText(failure, "Antrenman başlatılamadı. Yenile'ye basarak devam eden bir kayıt olup olmadığını kontrol et."));
    } finally { mutation.current = false; if (mounted.current) setBusy(false); }
  }

  async function saveSet(exercise: TrainingExercise, index: number, weight: number, reps: number, complete: boolean): Promise<boolean> {
    if (!active || mutation.current) return false;
    const key = `${exercise.id}:${index}`;
    if (setMutations.current.has(key)) return false;
    setMutations.current.add(key);
    setSaving(setMutations.current.size);
    try {
      const existing = sets.find(row => row.exercise_id === exercise.id && row.set_index === index);
      const { data, error: saveError } = await createClient().from("workout_sets").upsert({
        ...(existing ? { id: existing.id } : {}),
        athlete_id: athleteId, session_id: active.id, exercise_id: exercise.id, exercise_name: exercise.name,
        set_index: index, weight_kg: weight, reps, completed: complete, updated_at: new Date().toISOString(),
      }, { onConflict: "session_id,exercise_id,set_index" }).select("*").single();
      if (saveError || !data) throw saveError ?? new Error("Kayıt doğrulanamadı.");
      if (!mounted.current) return false;
      const saved = data as WorkoutSet;
      setSets(current => [...current.filter(row => !(row.exercise_id === exercise.id && row.set_index === index)), saved]);
      if (complete && exercise.rest_seconds > 0) rest(exercise);
      return true;
    } catch { return false; }
    finally {
      setMutations.current.delete(key);
      if (mounted.current) setSaving(setMutations.current.size);
    }
  }

  async function finish() {
    if (!active || mutation.current || setMutations.current.size || dirtyKeys.size) return;
    mutation.current = true;
    setBusy(true);
    setError("");
    try {
      const savedSets = await sessionSets(athleteId, active.id);
      const savedTotals = aggregateSets(savedSets);
      const { data, error: finishError } = await createClient().from("workout_sessions").update({
        completed_at: new Date().toISOString(), completed_sets: savedTotals.completedSets,
        total_volume: savedTotals.totalVolume, notes: notes.trim(),
      }).eq("id", active.id).eq("athlete_id", athleteId).is("completed_at", null).select("*").single();
      if (finishError || !data) throw finishError ?? new Error("Tamamlanma doğrulanamadı.");
      if (!mounted.current) return;
      setCompleted(data as WorkoutSession);
      setActive(null);
      setConfirmFinish(false);
      setRestUntil(0);
      setSets([]);
      setDirtyKeys(new Set());
      await load();
      window.dispatchEvent(new CustomEvent(WORKOUT_UPDATED, { detail: { athleteId } }));
      onChange?.();
    } catch (failure) {
      if (mounted.current) setError(errorText(failure, "Antrenman bitirilemedi. Kaydettiğin setler korunuyor; yeniden dene."));
    } finally { mutation.current = false; if (mounted.current) setBusy(false); }
  }

  if (loading) return <div className="v2-card" role="status">{""+ui("Antrenman kayıtları yükleniyor…")+""}</div>;

  return <section className={styles.panel} aria-label={ui("Antrenman takibi")}>
    {error && <div className="v2-error" role="alert"><p>{ui(error)}</p><button type="button" className="v2-button" disabled={busy || saving > 0} onClick={() => void load()}>{""+ui("Yenile")+""}</button></div>}
    {completed && <div className={styles.completed} role="status"><span className={styles.eyebrow}>{""+ui("ANTRENMAN KAYDEDİLDİ")+""}</span><h3>{completed.day_name}{" "+ui("tamamlandı.")+""}</h3><p>{completed.completed_sets}{" "+ui("set ·")+" "}{number(Number(completed.total_volume))}{" "+ui("kg hacim ·")+" "}{durationLabel(elapsedSeconds(completed.started_at, completed.completed_at ?? completed.started_at))}</p></div>}
    <div className={`v2-card ${styles.planHeader}`}>
      <div className={styles.planIdentity}><span className={styles.programMark} aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="M14 16v16M20 12v24M28 12v24M34 16v16M20 24h8M8 24h6M34 24h6" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg></span><div><span className={styles.eyebrow}>{active ? ui("DEVAM EDEN ANTRENMAN") : ui("ANTRENMAN PROGRAMIN")}</span><h2>{active?.program_title ?? plan.title}</h2><p className="v2-muted">{active ? ui("Antrenmanın açık. Kaldığın yerden devam et.") : `${days.length} ${ui("günlük plan · Her sette kendi performansını kaydet.")}`}</p></div></div>
      {active && <span className={styles.liveBadge}>{""+ui("Devam ediyor")+""}</span>}
      {!active && plan.description && <p className={styles.coachNote}>{plan.description}</p>}
      {!active && <div className={styles.dayTabs} aria-label={ui("Antrenman günü")}>{days.map((item, index) => <button type="button" key={item.id} aria-pressed={day?.id === item.id} className={day?.id === item.id ? styles.dayActive : ""} onClick={() => { setSelectedDay(item.id); setCompleted(null); }}><span>{""+ui("GÜN")+" "}{String(index + 1).padStart(2, "0")}</span><strong>{item.day}</strong></button>)}</div>}
      {active && active.plan_id !== plan.id && <p className={styles.coachNote}>{""+ui("Başlattığın “")+""}{active.program_title}{""+ui("” seansına devam ediyorsun. Bitirdiğinde diğer programını açabilirsin.")+""}</p>}
    </div>

    {!day?.exercises.length ? <div className="v2-empty">{""+ui("Bu günün hareketleri henüz hazır değil. Koçun programı güncellediğinde burada görünecek.")+""}</div> : <>
      <div className={`v2-card ${styles.sessionCard}`}>
        <div className="v2-section-heading"><div><span className={styles.eyebrow}>{""+ui("BUGÜNÜN ODAĞI")+""}</span><h3>{day.day}</h3><p className={styles.sessionSubline}>{day.exercises.length}{" "+ui("hareket ·")+" "}{planned}{" "+ui("hedef set")+""}</p></div>{active && <span className={styles.clock} aria-label={ui("Geçen süre")}><small>{""+ui("SEANS SÜRESİ")+""}</small>{durationLabel(elapsedSeconds(active.started_at, now))}</span>}</div>
        <div className={styles.sessionStats}><div><span>{""+ui("Kaydedilen set")+""}</span><strong>{totals.completedSets}<small> / {planned}</small></strong></div><div><span>{""+ui("Toplam hacim")+""}</span><strong>{number(totals.totalVolume)}<small> kg</small></strong></div><div><span>{""+ui("Tamamlanma")+""}</span><strong>%{completedPercent}</strong></div></div>
        <progress className={styles.progress} value={totals.completedSets} max={Math.max(1, planned)} aria-label={ui("Tamamlanan setler")} />
        {day.notes && <p className={styles.coachNote}>{day.notes}</p>}
        {!active && <><button type="button" className="v2-button" disabled={busy || !!error || !plan.is_active || dateBlocked} onClick={() => void start()}>{busy ? ui("Başlatılıyor…") : ui("Antrenmana başla")}</button>{!plan.is_active ? <p className="v2-muted">{""+ui("Bu program arşivde. Yeni bir seans için aktif programını seç.")+""}</p> : dateBlocked ? <p className="v2-muted">{""+ui("Programın geçerlilik tarihleri:")+" "}{plan.starts_on ?? "—"} – {plan.ends_on ?? "—"}.</p> : <p className={styles.hint}>{""+ui("Sayacı başlat, ardından her seti tamamladığında kaydet.")+""}</p>}</>}
      </div>

      {restUntil > 0 && <div className={styles.restTimer} role="status"><div><span>{""+ui("Dinlenme ·")+" "}{restName}</span><strong>{secondsLeft > 0 ? durationLabel(secondsLeft) : ui("Sıradaki sete hazırsın.")}</strong></div><button type="button" onClick={() => setRestUntil(0)} aria-label={ui("Dinlenme sayacını kapat")}>{""+ui("Kapat")+""}</button></div>}

      <div className={styles.exercises}>{day.exercises.map((exercise, exerciseIndex) => {
        const { prior, legacy: old } = selectMovementHistory(exercise, history, oldSets, active?.id);
        const weights = [...prior.map(row => Number(row.weight_kg)), ...old.map(row => row.weight)];
        const best = weights.length ? Math.max(...weights) : null;
        const exerciseSets = sets.filter(row => row.exercise_id === exercise.id);
        const exerciseTotal = aggregateSets(exerciseSets);
        return <article key={`${active?.id ?? "preview"}:${day.id}:${exercise.id}`} className={`v2-card ${styles.exercise}`}>
          <header className={styles.exerciseHeader}><span className={styles.exerciseNumber}>{String(exerciseIndex + 1).padStart(2, "0")}</span><div><span className={styles.exerciseLabel}>{""+ui("PROGRAM HEDEFİ")+""}</span><h3>{exercise.name}</h3><div className={styles.targetTags} aria-label={ui("Koçun belirlediği hedefler")}><span>{exercise.sets}{" "+ui("set")+""}</span><span>{exercise.reps || "Serbest"}{" "+ui("tekrar")+""}</span>{exercise.rir !== null && <span title={ui("Set sonunda yedekte bırakılacak tekrar")}>RIR {exercise.rir}</span>}<span>{exercise.rest_seconds}{" "+ui("sn dinlenme")+""}</span></div></div></header>
          {exercise.notes && <p className={styles.coachNote}>{exercise.notes}</p>}
          <ExerciseGuide exerciseName={exercise.name} videoUrl={exercise.video_url} imageUrl={exercise.imageUrl} />
          {best !== null && <p className={styles.best}>{""+ui("Önceki en yüksek ağırlık")+" "}<strong>{number(best)} kg</strong></p>}
          {active ? <>
            <div className={styles.setHeading}><span>{""+ui("GERÇEKLEŞEN SETLERİN")+""}</span><strong>{exerciseTotal.completedSets}<small> / {exercise.sets}</small></strong></div>
            {Array.from({ length: exercise.sets }, (_, index) => {
              const previous = prior.find(row => row.set_index === index);
              const previousLegacy = old.find(row => row.index === index);
              return <SetEntry key={index} exercise={exercise} index={index} saved={exerciseSets.find(row => row.set_index === index)} previous={previous ? { weight: Number(previous.weight_kg), reps: previous.reps, date: previous.updated_at } : previousLegacy ?? null} best={best} disabled={busy} onSave={saveSet} onDirty={trackDirty} />;
            })}
            {exercise.rest_seconds > 0 && <button type="button" className={styles.restButton} onClick={() => rest(exercise)}>{exercise.rest_seconds}{" "+ui("sn dinlenmeyi başlat")+""}</button>}
          </> : <div className={styles.previewNotice}>{""+ui("Kg ve tekrarlarını girmek için antrenmanı başlat.")+""}</div>}
        </article>;
      })}</div>

      {active && <div className={`v2-card ${styles.finishCard}`}>
        <div><span className={styles.eyebrow}>{""+ui("SEANSIN SONUNDA")+""}</span><h3>{""+ui("Bugün nasıl geçti?")+""}</h3></div>
        <label className="v2-field">{""+ui("Seans notun")+""}<textarea className="v2-input" value={notes} onChange={event => setNotes(event.target.value)} maxLength={2000} rows={3} placeholder={ui("Bugün antrenman nasıl geçti?")} disabled={busy} /></label>
        {dirtyKeys.size > 0 && <p className="v2-muted">{""+ui("Bitirmeden önce değiştirdiğin")+" "}{dirtyKeys.size}{" "+ui("seti kaydet.")+""}</p>}
        {confirmFinish ? <div className={styles.confirm} role="group" aria-label={ui("Antrenmanı bitirme onayı")}><h3>{""+ui("Bu seansı tamamlayalım mı?")+""}</h3><p>{totals.completedSets}/{planned}{" "+ui("set,")+" "}{number(totals.totalVolume)}{" "+ui("kg hacim kaydedildi.")+" "}{totals.completedSets < planned && "Yapmadığın setler tamamlanmış sayılmayacak."}</p><div className={styles.actions}><button className="v2-button" disabled={busy || saving > 0 || dirtyKeys.size > 0} onClick={() => void finish()}>{busy ? ui("Kaydediliyor…") : ui("Seansı bitir ve kaydet")}</button><button className={styles.restButton} disabled={busy} onClick={() => setConfirmFinish(false)}>{""+ui("Devam et")+""}</button></div></div> : <button type="button" className="v2-button" disabled={busy || saving > 0 || dirtyKeys.size > 0} onClick={() => setConfirmFinish(true)}>{""+ui("Antrenmanı bitir")+""}</button>}
      </div>}
    </>}
  </section>;
}

export function WorkoutHistory({ athleteId }: { athleteId: string }) {
 const ui=useUiLanguage();

  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [legacy, setLegacy] = useState<LegacyWorkoutSet[]>([]);
  const [details, setDetails] = useState<Record<string, WorkoutSet[]>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState("");
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);
  const detailRequest = useRef(0);
  const pending = useRef(false);
  const owner = useRef(athleteId);

  const load = useCallback(async (offset = 0) => {
    const ticket = ++request.current;
    pending.current = true;
    setLoading(true);
    setError("");
    try {
      const db = createClient();
      const result = await db.from("workout_sessions").select("*").eq("athlete_id", athleteId).order("started_at", { ascending: false }).range(offset, offset + 19);
      if (result.error) throw result.error;
      const old = offset === 0 ? await db.from("ua_v2_logs").select("entry_key,log_date,payload").eq("athlete_id", athleteId).eq("kind", "set").order("log_date", { ascending: false }).limit(100) : null;
      if (old?.error) throw old.error;
      if (ticket !== request.current || owner.current !== athleteId) return;
      const rows = (result.data ?? []) as WorkoutSession[];
      setSessions(current => offset ? [...current, ...rows.filter(row => !current.some(item => item.id === row.id))] : rows);
      setHasMore(rows.length === 20);
      if (old) setLegacy((old.data ?? []) as LegacyWorkoutSet[]);
    } catch {
      if (ticket === request.current) setError("Antrenman geçmişi yüklenemedi. Yeniden deneyebilirsin.");
    } finally { if (ticket === request.current) { pending.current = false; setLoading(false); } }
  }, [athleteId]);

  useEffect(() => {
    owner.current = athleteId;
    setSessions([]); setDetails({}); setExpanded(null); setLegacy([]); setDetailLoading("");
    void load();
    return () => { request.current += 1; detailRequest.current += 1; };
  }, [athleteId, load]);

  useEffect(() => {
    const update = (event: Event) => {
      if ((event as CustomEvent<{ athleteId: string }>).detail?.athleteId !== athleteId) return;
      setDetails({});
      void load();
    };
    window.addEventListener(WORKOUT_UPDATED, update);
    return () => window.removeEventListener(WORKOUT_UPDATED, update);
  }, [athleteId, load]);

  async function expand(session: WorkoutSession) {
    if (expanded === session.id) { setExpanded(null); return; }
    setExpanded(session.id);
    if (details[session.id] && session.completed_at) return;
    const ticket = ++detailRequest.current;
    setDetailLoading(session.id);
    setError("");
    try {
      const rows = await sessionSets(athleteId, session.id);
      if (ticket === detailRequest.current && owner.current === athleteId) setDetails(current => ({ ...current, [session.id]: rows }));
    } catch { if (ticket === detailRequest.current) setError("Seansın set detayları yüklenemedi. Seansı yeniden açarak tekrar dene."); }
    finally { if (ticket === detailRequest.current) setDetailLoading(""); }
  }

  const oldRows = legacy.map(decodeLegacySet).filter((row): row is NonNullable<ReturnType<typeof decodeLegacySet>> => row !== null);
  return <section className={styles.history}>
    <div className="v2-section-heading"><div><span className={styles.eyebrow}>{""+ui("PERFORMANS GÜNLÜĞÜ")+""}</span><h2>{""+ui("Antrenman geçmişi")+""}</h2></div><button type="button" className={styles.restButton} disabled={loading} onClick={() => { setDetails({}); void load(); }}>{""+ui("Yenile")+""}</button></div>
    {error && <p role="alert" className="v2-error">{ui(error)}</p>}
    {loading && sessions.length === 0 && <p className="v2-muted" role="status">{""+ui("Seanslar yükleniyor…")+""}</p>}
    {!loading && !error && sessions.length === 0 && oldRows.length === 0 && <div className="v2-empty">{""+ui("İlk antrenman tamamlandığında süre, hacim ve setlerin burada görünecek.")+""}</div>}
    {sessions.map(session => <article className={`v2-card ${styles.historyCard}`} key={session.id}>
      <button type="button" className={styles.historyToggle} aria-expanded={expanded === session.id} onClick={() => void expand(session)}><div><span className="v2-muted">{formatDate(session.log_date)} · {session.program_title}</span><h3>{session.day_name}</h3><p>{session.completed_at ? `${session.completed_sets} set · ${number(Number(session.total_volume))} kg · ${durationLabel(elapsedSeconds(session.started_at, session.completed_at))}` : ui("Devam eden seans")}</p></div><span aria-hidden="true">{expanded === session.id ? "−" : "+"}</span></button>
      {expanded === session.id && <div className={styles.historyDetails}>
        {detailLoading === session.id ? <p role="status">{""+ui("Setler yükleniyor…")+""}</p> : <>
          {details[session.id]?.length === 0 && <p className="v2-muted">{""+ui("Bu seansta set kaydı yok.")+""}</p>}
          {(details[session.id] ?? []).map(set => <div className={styles.historySet} key={set.id}><div><strong>{set.exercise_name}</strong><span>{set.set_index + 1}{""+ui(". set")+""}{!set.completed && " · Tamamlanmadı"}</span></div><strong>{number(Number(set.weight_kg))} kg × {set.reps}</strong></div>)}
          {session.notes && <p className={styles.coachNote}>{session.notes}</p>}
        </>}
      </div>}
    </article>)}
    {hasMore && <button type="button" className="v2-button" disabled={loading} onClick={() => { if (!pending.current) void load(sessions.length); }}>{loading ? ui("Yükleniyor…") : ui("Daha eski seanslar")}</button>}
    {oldRows.length > 0 && <details className={`v2-card ${styles.legacy}`}><summary>{""+ui("Önceki sürümde kaydedilen setler")+""}</summary><p className="v2-muted">{""+ui("Bu kayıtlar seans süresi olmadan kaydedilmişti.")+""}</p>{oldRows.map((row, index) => <div className={styles.historySet} key={`${row.entry}:${row.index}:${row.date}:${index}`}><div><strong>{row.name} · {row.index + 1}{""+ui(". set")+""}</strong><span>{formatDate(row.date)}</span></div><strong>{number(row.weight)} kg × {row.reps}</strong></div>)}</details>}
  </section>;
}

