"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { coachFollowUpWindow } from "@/lib/coaching/coach-followups";
import { coachTodayLoadPhase, coachTodayLoadScope, coachTodaySummary } from "@/lib/coaching/coach-today-status";
import { normalizeNutrition } from "@/lib/coaching/nutrition";
import styles from "./coach-today-tracker.module.css";

type Athlete = { id: string; full_name: string | null; email?: string | null; status?: string | null };
type Plan = { id: string; athlete_id: string; is_active: boolean; plan_data: unknown };
type Daily = { athlete_id: string; water_liters: number | null; steps: number | null; closed_at: string | null };
type MealLog = { athlete_id: string; entry_key: string; payload: unknown };
type Workout = { athlete_id: string; completed_at: string | null };
type TrackerLoad =
  | { scope: string; status: "loading" | "error" }
  | { scope: string; status: "ready"; daily: Daily[]; meals: MealLog[]; workouts: Workout[]; refreshedAt: number }
  | null;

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
  const [day, setDay] = useState(() => coachFollowUpWindow().today);
  const [load, setLoad] = useState<TrackerLoad>(null);
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const requestVersion = useRef(0);
  const active = athletes.filter(a => a.status !== "inactive");
  const idsKey = active.map(a => a.id).sort().join(",");
  const scope = coachTodayLoadScope(day, idsKey);
  const phase = coachTodayLoadPhase(load, scope);
  const snapshot = load?.scope === scope && load.status === "ready" ? load : null;
  const loading = phase === "loading";

  const reload = useCallback(async (date: string, athleteIds: string[]) => {
    const request = ++requestVersion.current;
    if (!athleteIds.length) return;
    const requestScope = coachTodayLoadScope(date, athleteIds.join(","));
    setLoad({ scope: requestScope, status: "loading" });
    try {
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
        setLoad({ scope: requestScope, status: "error" });
        return;
      }
      setLoad({
        scope: requestScope,
        status: "ready",
        daily: (dailyResult.data || []) as Daily[],
        meals: (mealResult.data || []) as MealLog[],
        workouts: (workoutResult.data || []) as Workout[],
        refreshedAt: Date.now(),
      });
    } catch {
      if (request !== requestVersion.current) return;
      setLoad({ scope: requestScope, status: "error" });
    }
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

  const dailyMap = new Map((snapshot?.daily ?? []).map(row => [row.athlete_id, row]));
  const workoutSet = new Set((snapshot?.workouts ?? []).filter(row => !!row.completed_at).map(row => row.athlete_id));
  const completedByAthlete = new Map<string, Set<string>>();
  for (const meal of snapshot?.meals ?? []) {
    if (!isMealDone(meal.payload)) continue;
    const keys = completedByAthlete.get(meal.athlete_id) || new Set<string>();
    keys.add(meal.entry_key);
    completedByAthlete.set(meal.athlete_id, keys);
  }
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
    <summary className={styles.summary}><span>Bugünkü öğrenci takibi</span><small>{day} · {coachTodaySummary(phase, closedCount, active.length)}</small></summary>
    {expanded && <div className={styles.content}>
      {snapshot && <div className={styles.overview}>
        <div><strong>{closedCount} / {active.length}</strong><span>Gün sonu bildirildi</span></div>
        <div><strong>{trainedCount} / {active.length}</strong><span>Antrenman tamamlandı</span></div>
      </div>}
      {active.length > 0 && <div className={styles.toolbar}>
        <label className={styles.search}><span className={styles.srOnly}>Öğrenci ara</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Öğrenci ara..." /></label>
        <div className={styles.filters} role="group" aria-label="Gün sonu bildirimi filtresi">
          {(["all","pending","done"] as const).map(option => <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>{option === "all" ? "Tümü" : option === "pending" ? "Gün sonu bildirilmedi" : "Gün sonu bildirildi"}</button>)}
        </div>
        <button type="button" className={styles.refresh} disabled={loading} onClick={() => void reload(day, idsKey ? idsKey.split(",") : [])}>Yenile</button>
      </div>}
      <p className={styles.hint}>Türkiye saatine göre yalnızca sana bağlı aktif öğrenciler gösterilir. Gün sonu bildirimi, öğün veya antrenman kayıtlarından ayrıdır.</p>
      {snapshot && <p className="v2-muted">Son yenileme: {new Date(snapshot.refreshedAt).toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" })}</p>}
      {active.length === 0 && <div className={styles.empty}>Henüz aktif öğrencin yok.</div>}
      {active.length > 0 && phase === "error" && <p className="v2-error" role="alert">Bugünkü takip kayıtları yüklenemedi. Yenile'ye basarak tekrar dene.</p>}
      {active.length > 0 && (phase === "idle" || phase === "loading") && <p className="v2-muted" role="status">Günlük kayıtlar yükleniyor…</p>}
      {snapshot && <div className={styles.cards}>
        {visible.map(({athlete,row,eaten,expected,trained,finished}) => <article key={athlete.id} className={styles.card}>
          <div className={styles.cardTop}>
            <div className={styles.identity}><span className={styles.avatar} aria-hidden="true">{displayName(athlete).slice(0,1).toLocaleUpperCase("tr-TR")}</span><div><strong>{displayName(athlete)}</strong><small>{finished ? "Gün sonu bilgisi geldi" : "Gün sonu bilgisi yok"}</small></div></div>
            <span className={finished ? styles.done : styles.pending}>{finished ? "Bildirildi" : "Bildirilmedi"}</span>
          </div>
          <div className={styles.metrics}>
            <div><span>Öğünler</span><strong>{expected ? eaten + " / " + expected : "Plan yok"}</strong></div>
            <div><span>Su</span><strong>{row?.water_liters == null ? "Kayıt yok" : Number(row.water_liters).toLocaleString("tr-TR") + " L"}</strong></div>
            <div><span>Adım</span><strong>{row?.steps == null ? "Kayıt yok" : Number(row.steps).toLocaleString("tr-TR")}</strong></div>
            <div><span>Antrenman</span><strong>{trained ? "Tamamlandı" : "Kayıt yok"}</strong></div>
          </div>
          <button type="button" className={styles.openProfile} onClick={() => onSelect(athlete.id)}>Öğrenci gelişimini aç <span aria-hidden="true">→</span></button>
        </article>)}
        {!visible.length && <div className={styles.empty}>Bu filtreye uygun öğrenci bulunamadı.</div>}
      </div>}
    </div>}
  </details>;
}
