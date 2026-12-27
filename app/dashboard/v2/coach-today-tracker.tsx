"use client";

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
  const [day, setDay] = useState(() => coachFollowUpWindow().today);
  const [daily, setDaily] = useState<Daily[]>([]);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [page,setPage]=useState(0);
  const requestVersion = useRef(0);
  const ids = athletes.filter(a => a.status !== "inactive").map(a => a.id);
  const idsKey = ids.join(",");

  const reload = useCallback(async (date: string, athleteIds: string[]) => {
    const request = ++requestVersion.current;
    if (!athleteIds.length) {
      setDaily([]); setMeals([]); setWorkouts([]); setError(""); setLoading(false); setLoadedKey(date+":");
      return;
    }
    setLoading(true); setError(""); setLoadedKey("");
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
      setWorkouts((workoutResult.data || []) as Workout[]); setLoadedKey(date+":"+athleteIds.join(","));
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
  const dataReady = loadedKey === day+":"+idsKey && !loading && !error;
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

  const pageCount=Math.max(1,Math.ceil(visible.length/6));
  const pageIndex=Math.min(page,pageCount-1);
  const pageEntries=visible.slice(pageIndex*6,pageIndex*6+6);
  return <details className={styles.root} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary className={styles.summary}><span>Bugünkü öğrenci takibi</span><small>{dataReady ? closedCount+"/"+active.length+" tamamladı" : loading ? "Yükleniyor…" : error ? "Tekrar dene" : "Görüntüle"}</small></summary>
    {expanded && <div className={styles.content}>
      {dataReady && <div className={styles.overview}>
        <div><strong>{closedCount} / {active.length}</strong><span>Günlük görev tamamlandı</span></div>
        <div><strong>{trainedCount} / {active.length}</strong><span>Antrenman tamamlandı</span></div>
      </div>}
      <div className={styles.toolbar}>
        <label className={styles.search}><span className={styles.srOnly}>Öğrenci ara</span><input type="search" value={query} onChange={event => {setQuery(event.target.value);setPage(0);}} placeholder="Öğrenci ara..." /></label>
        <div className={styles.filters} role="group" aria-label="Günlük görev filtresi">
          {(["all","pending","done"] as const).map(option => <button key={option} type="button" aria-pressed={filter === option} onClick={() => {setFilter(option);setPage(0);}}>{option === "all" ? "Tümü" : option === "pending" ? "Eksikler" : "Tamamlanan"}</button>)}
        </div>
        <button type="button" className={styles.refresh} disabled={loading} onClick={() => void reload(day, idsKey ? idsKey.split(",") : [])}>Yenile</button>
      </div>
      <p className={styles.hint}>Türkiye saatine göre yalnızca sana bağlı aktif öğrenciler gösterilir. Kayıt yok, görev yapılmadığı anlamına gelmeyebilir.</p>
      {error && <p className="v2-error" role="alert">{error}</p>}
      {loading && <p className="v2-muted" role="status">Günlük kayıtlar yükleniyor…</p>}
      {dataReady && <div className={styles.cards}>
        {pageEntries.map(({athlete,row,eaten,expected,trained,finished}) => <details key={athlete.id} className={styles.compactAthlete} name="ua-today-athletes"><summary className={styles.cardTop}>
            <div className={styles.identity}><span className={styles.avatar} aria-hidden="true">{displayName(athlete).slice(0,1).toLocaleUpperCase("tr-TR")}</span><div><strong>{displayName(athlete)}</strong></div></div>
            <span className={finished ? styles.done : styles.pending}>{finished ? "Tamamlandı" : "Bekliyor"}</span>
          </summary>
          <div className={styles.metrics}>
            <div><span>Öğünler</span><strong>{expected ? eaten + " / " + expected : "Plan yok"}</strong></div>
            <div><span>Su</span><strong>{row?.water_liters == null ? "Kayıt yok" : Number(row.water_liters).toLocaleString("tr-TR") + " L"}</strong></div>
            <div><span>Adım</span><strong>{row?.steps == null ? "Kayıt yok" : Number(row.steps).toLocaleString("tr-TR")}</strong></div>
            <div><span>Antrenman</span><strong>{trained ? "Tamamlandı" : "Kayıt yok"}</strong></div>
          </div>
          <button type="button" className={styles.openProfile} onClick={() => onSelect(athlete.id)}>Öğrenci gelişimini aç <span aria-hidden="true">→</span></button>
        </details>)}
        {!visible.length && <div className={styles.empty}>{!active.length ? "Henüz aktif öğrencin yok." : "Bu filtreye uygun öğrenci bulunamadı."}</div>}
      </div>}
      {dataReady && pageCount>1 && <div className={styles.pagination}><button type="button" className="v2-button secondary" disabled={pageIndex===0} onClick={()=>setPage(Math.max(0,pageIndex-1))}>Önceki</button><small>{pageIndex+1} / {pageCount}</small><button type="button" className="v2-button secondary" disabled={pageIndex+1===pageCount} onClick={()=>setPage(Math.min(pageCount-1,pageIndex+1))}>Sonraki</button></div>}
    </div>}
  </details>;
}
