"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { coachFollowUpWindow } from "@/lib/coaching/coach-followups";
import { normalizeNutrition } from "@/lib/coaching/nutrition";
import styles from "./coach-today-tracker.module.css";

type Athlete = { id: string; full_name: string | null; email?: string | null; status?: string | null };
type Plan = { id: string; athlete_id: string; is_active: boolean; plan_data: unknown };
type Daily = { athlete_id: string; water_liters: number | null; steps: number | null; closed_at: string | null };
type MealLog = { athlete_id: string; entry_key: string; payload: unknown };
type Workout = { athlete_id: string; completed_at: string | null };

function isMealDone(payload: unknown): boolean {
  return typeof payload === "object" && payload !== null && !Array.isArray(payload)
    && (payload as { done?: unknown }).done === true;
}

function displayName(athlete: Athlete) {
  return athlete.full_name?.trim() || athlete.email?.split("@")[0] || "Sporcu";
}

export default function CoachTodayTracker({ athletes, nutritionPlans, onSelect }: {
  athletes: Athlete[];
  nutritionPlans: Plan[];
  onSelect: (athleteId: string) => void;
}) {
 const ui=useUiLanguage();

  const [day, setDay] = useState(() => coachFollowUpWindow().today);
  const [daily, setDaily] = useState<Daily[]>([]);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const requestVersion = useRef(0);
  const ids = athletes.filter(a => a.status !== "inactive").map(a => a.id);
  const idsKey = ids.join(",");

  const reload = useCallback(async (date: string, athleteIds: string[]) => {
    const request = ++requestVersion.current;
    if (!athleteIds.length) {
      setDaily([]); setMeals([]); setWorkouts([]); setError(""); setLoading(false);
      return;
    }
    setLoading(true); setError("");
    const db = createClient();
    const [dailyResult, mealResult, workoutResult] = await Promise.all([
      db.from("daily_logs")
        .select("athlete_id,water_liters,steps,closed_at")
        .in("athlete_id", athleteIds).eq("log_date", date).limit(100),
      db.from("ua_v2_logs")
        .select("athlete_id,entry_key,payload")
        .in("athlete_id", athleteIds).eq("kind", "meal").eq("log_date", date).limit(1500),
      db.from("workout_sessions")
        .select("athlete_id,completed_at")
        .in("athlete_id", athleteIds).eq("log_date", date).not("completed_at", "is", null).limit(150),
    ]);
    if (request !== requestVersion.current) return;
    if (dailyResult.error || mealResult.error || workoutResult.error) {
      setError("Bugünkü takip kayıtları yüklenemedi. Tekrar dene.");
    } else {
      setDaily((dailyResult.data || []) as Daily[]);
      setMeals((mealResult.data || []) as MealLog[]);
      setWorkouts((workoutResult.data || []) as Workout[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const athleteIds = idsKey ? idsKey.split(",") : [];
    void reload(day, athleteIds);
    return () => { requestVersion.current++; };
  }, [day, idsKey, reload, expanded]);

  useEffect(() => {
    const refreshDate = () => setDay(coachFollowUpWindow().today);
    const onVisible = () => { if (document.visibilityState === "visible") refreshDate(); };
    const timer = window.setInterval(refreshDate, 60000);
    window.addEventListener("focus", refreshDate);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshDate);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const dailyMap = new Map(daily.map(row => [row.athlete_id, row]));
  const workoutSet = new Set(workouts.filter(row => !!row.completed_at).map(row => row.athlete_id));
  const completedByAthlete = new Map<string, Set<string>>();
  for (const meal of meals) {
    if (!isMealDone(meal.payload)) continue;
    const keys = completedByAthlete.get(meal.athlete_id) || new Set<string>();
    keys.add(meal.entry_key);
    completedByAthlete.set(meal.athlete_id, keys);
  }
  const active = athletes.filter(a => a.status !== "inactive");
  const closedCount = active.filter(a => !!dailyMap.get(a.id)?.closed_at).length;
  const trainedCount = active.filter(a => workoutSet.has(a.id)).length;

  const entries = active.map(athlete => {
    const row = dailyMap.get(athlete.id);
    const plans = nutritionPlans.filter(p => p.athlete_id === athlete.id && p.is_active);
    const expected = plans.flatMap(plan => normalizeNutrition(plan.plan_data, plan.id).map(meal => ({key: plan.id + ":" + meal.id, legacy: meal.legacy_entry})));
    const done = completedByAthlete.get(athlete.id) || new Set<string>();
    const eaten = expected.filter(meal => done.has(meal.key) || (meal.legacy && done.has(meal.legacy))).length;
    return { athlete, row, eaten, expected: expected.length, trained: workoutSet.has(athlete.id), finished: !!row?.closed_at };
  });
  const visible = entries.filter(item => {
    const match = displayName(item.athlete).toLocaleLowerCase("tr-TR").includes(query.trim().toLocaleLowerCase("tr-TR"));
    return match && (filter === "all" || (filter === "done" ? item.finished : !item.finished));
  });

  return <details className={styles.root} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary className={styles.summary}><span>{""+ui("Bugünkü öğrenci takibi")+""}</span><small>{day} · {closedCount}/{active.length}{" "+ui("tamamladı")+""}</small></summary>
    {expanded && <div className={styles.content}>
      <div className={styles.overview}>
        <div><strong>{closedCount} / {active.length}</strong><span>{""+ui("Günlük görev tamamlandı")+""}</span></div>
        <div><strong>{trainedCount} / {active.length}</strong><span>{""+ui("Antrenman tamamlandı")+""}</span></div>
      </div>
      <div className={styles.toolbar}>
        <label className={styles.search}><span className={styles.srOnly}>{""+ui("Öğrenci ara")+""}</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={ui("Öğrenci ara...")} /></label>
        <div className={styles.filters} role="group" aria-label={ui("Günlük görev filtresi")}>
          {(["all","pending","done"] as const).map(option => <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>{option === "all" ? ui("Tümü") : option === "pending" ? ui("Eksikler") : ui("Tamamlanan")}</button>)}
        </div>
        <button type="button" className={styles.refresh} disabled={loading} onClick={() => void reload(day, idsKey ? idsKey.split(",") : [])}>{""+ui("Yenile")+""}</button>
      </div>
      <p className={styles.hint}>{""+ui("Türkiye saatine göre yalnızca sana bağlı aktif öğrenciler gösterilir. Kayıt yok, görev yapılmadığı anlamına gelmeyebilir.")+""}</p>
      {error && <p className="v2-error" role="alert">{ui(error)}</p>}
      {loading && <p className="v2-muted" role="status">{""+ui("Günlük kayıtlar yükleniyor…")+""}</p>}
      {!loading && !error && <div className={styles.cards}>
        {visible.map(({athlete,row,eaten,expected,trained,finished}) => <article key={athlete.id} className={styles.card}>
          <div className={styles.cardTop}>
            <div className={styles.identity}><span className={styles.avatar} aria-hidden="true">{displayName(athlete).slice(0,1).toLocaleUpperCase("tr-TR")}</span><div><strong>{displayName(athlete)}</strong><small>{finished ? ui("Günlük görev tamamlandı") : ui("Günlük görev bekliyor")}</small></div></div>
            <span className={finished ? styles.done : styles.pending}>{finished ? ui("Tamamlandı") : ui("Bekliyor")}</span>
          </div>
          <div className={styles.metrics}>
            <div><span>{""+ui("Öğünler")+""}</span><strong>{expected ? eaten + " / " + expected : ui("Plan yok")}</strong></div>
            <div><span>{""+ui("Su")+""}</span><strong>{row?.water_liters == null ? ui("Kayıt yok") : Number(row.water_liters).toLocaleString("tr-TR") + " L"}</strong></div>
            <div><span>{""+ui("Adım")+""}</span><strong>{row?.steps == null ? ui("Kayıt yok") : Number(row.steps).toLocaleString("tr-TR")}</strong></div>
            <div><span>{""+ui("Antrenman")+""}</span><strong>{trained ? ui("Tamamlandı") : ui("Kayıt yok")}</strong></div>
          </div>
          <button type="button" className={styles.openProfile} onClick={() => onSelect(athlete.id)}>{""+ui("Öğrenci gelişimini aç")+" "}<span aria-hidden="true">→</span></button>
        </article>)}
        {!visible.length && <div className={styles.empty}>{!active.length ? ui("Henüz aktif öğrencin yok.") : ui("Bu filtreye uygun öğrenci bulunamadı.")}</div>}
      </div>}
    </div>}
  </details>;
}

