"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { coachFollowUpWindow } from "@/lib/coaching/coach-followups";
import { normalizeNutrition } from "@/lib/coaching/nutrition";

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
  const [day, setDay] = useState(() => coachFollowUpWindow().today);
  const [daily, setDaily] = useState<Daily[]>([]);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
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

  return <details onToggle={event => setExpanded(event.currentTarget.open)} style={{marginTop:14,border:"1px solid #d4b77c35",borderRadius:14,padding:14}}>
    <summary style={{cursor:"pointer",fontWeight:700}}>Bugünkü öğrenci takibi · {day}</summary>
    {expanded && <>
    <p className="v2-muted">Türkiye saatine göre yalnızca sana bağlı aktif öğrenciler. Boş alanlar henüz kayıt girilmediğini gösterir.</p>
    <div style={{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",margin:"12px 0"}}>
      <span className="v2-muted">Görevini tamamlayan: <strong>{closedCount} / {active.length}</strong></span>
      <span className="v2-muted">Antrenman tamamlayan: <strong>{trainedCount} / {active.length}</strong></span>
      <button type="button" className="v2-button secondary" disabled={loading} onClick={() => void reload(day, idsKey ? idsKey.split(",") : [])}>Yenile</button>
    </div>
    {error && <p className="v2-error" role="alert">{error}</p>}
    {loading && <p className="v2-muted" role="status">Günlük kayıtlar yükleniyor…</p>}
    {!loading && !error && <div style={{overflowX:"auto"}}>
      <table>
        <thead><tr><th>Sporcu</th><th>Su</th><th>Adım</th><th>Öğün</th><th>Antrenman</th><th>Günlük görev</th></tr></thead>
        <tbody>{active.map(athlete => {
          const row = dailyMap.get(athlete.id);
          const plans = nutritionPlans.filter(p => p.athlete_id === athlete.id && p.is_active);
          const expected = plans.flatMap(plan => normalizeNutrition(plan.plan_data, plan.id).map(meal => ({key: plan.id + ":" + meal.id, legacy: meal.legacy_entry})));
          const done = completedByAthlete.get(athlete.id) || new Set<string>();
          const eaten = expected.filter(meal => done.has(meal.key) || (meal.legacy && done.has(meal.legacy))).length;
          return <tr key={athlete.id}>
            <td><button type="button" className="v2-button secondary" onClick={() => onSelect(athlete.id)}>{displayName(athlete)}</button></td>
            <td>{row?.water_liters == null ? "—" : Number(row.water_liters).toLocaleString("tr-TR") + " L"}</td>
            <td>{row?.steps == null ? "—" : Number(row.steps).toLocaleString("tr-TR")}</td>
            <td>{expected.length ? `${eaten} / ${expected.length}` : "Plan yok"}</td>
            <td>{workoutSet.has(athlete.id) ? "Tamamlandı" : "Kayıt yok"}</td>
            <td>{row?.closed_at ? "Tamamlandı" : "Henüz değil"}</td>
          </tr>;
        })}</tbody>
      </table>
      {!active.length && <p className="v2-muted">Aktif öğrenci bulunmuyor.</p>}
    </div>}
    </>}
  </details>;
}
