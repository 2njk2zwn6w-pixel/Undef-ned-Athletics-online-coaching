"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { displayName, type Profile, type CoachingPlan } from "@/lib/coaching/types";
import { normalizeNutrition } from "@/lib/coaching/nutrition";
import { istanbulDay } from "@/lib/coaching/daily-mission";
import { mealWasCompleted, selectDailyNutrition } from "@/lib/coaching/weekly-nutrition";

type SetRecord = { exercise_name: string; weight_kg: number; reps: number; set_index: number; updated_at: string; completed: boolean };
type MealRecord = { entry_key: string; payload: unknown; log_date: string };
type SessionRecord = { completed_at: string | null; completed_sets: number; total_volume: number; log_date: string; day_name: string };
type DailyRecord = { log_date: string; water_liters: number | null; sleep_hours: number | null; energy_level: number | null; steps: number | null; cardio_minutes: number | null; closed_at: string | null };
type AthleteActivity = { sets: SetRecord[]; meals: MealRecord[]; sessions: SessionRecord[]; daily: DailyRecord[]; note: string };

export default function AthleteActivity({ athletes, plans }: { athletes: Profile[]; plans: CoachingPlan[] }) {
  const [selected, setSelected] = useState("");
  const [activity, setActivity] = useState<AthleteActivity | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const athlete = athletes.find(p => p.id === selected) ?? athletes[0];
  const athleteId = athlete?.id ?? "";
  const [today, setToday] = useState(istanbulDay);
  const [loadedScope, setLoadedScope] = useState("");
  const version = useRef(0);
  const scope = athleteId + ":" + today;
  const start = new Date(Date.parse(today + "T00:00:00Z") - 6 * 86400000).toISOString().slice(0,10);
  useEffect(() => {
    const update = () => setToday(istanbulDay());
    const interval = window.setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", update); };
  }, []);
  const load = useCallback(async () => {
    const call = ++version.current;
    setLoadedScope("");
    if (!athleteId) { setActivity(null); setLoading(false); return; }
    setLoading(true); setError("");
    const db = createClient();
    const [sets, meals, sessions, daily] = await Promise.all([
      db.from("workout_sets").select("exercise_name,weight_kg,reps,set_index,updated_at,completed").eq("athlete_id", athleteId).eq("completed", true).gte("updated_at", `${start}T00:00:00+03:00`).order("updated_at", { ascending: false }).limit(30),
      db.from("ua_v2_logs").select("entry_key,payload,log_date").eq("athlete_id", athleteId).eq("kind", "meal").eq("log_date", today).limit(500),
      db.from("workout_sessions").select("completed_at,completed_sets,total_volume,log_date,day_name").eq("athlete_id", athleteId).gte("log_date", start).order("log_date", { ascending: false }).limit(30),
      db.from("daily_logs").select("log_date,water_liters,sleep_hours,energy_level,steps,cardio_minutes,closed_at").eq("athlete_id", athleteId).gte("log_date", start).order("log_date", { ascending: false }).limit(7)
    ]);
    if (call !== version.current) return;
    if (sets.error || meals.error || sessions.error || daily.error) setError("Sporcu kayıtları alınamadı. Erişim izinlerini kontrol et.");
    else { setLoadedScope(scope); setActivity({ sets: sets.data as SetRecord[], meals: meals.data as MealRecord[], sessions: sessions.data as SessionRecord[], daily: (daily.data || []) as DailyRecord[], note: "" }); }
    setLoading(false);
  }, [athleteId, start, today, scope]);
  useEffect(() => { void load(); return () => { version.current++; }; }, [load]);

  if (!athleteId) return <section className="v2-card"><h2>Sporcu aktivite takibi</h2><p className="v2-muted">Takip için önce bir sporcu ekle.</p></section>;
  const menu = selectDailyNutrition(plans.filter(p => p.athlete_id === athleteId), today);
  const plannedMeals = menu.plans.flatMap(plan => normalizeNutrition(plan.plan_data, plan.id).map(meal => ({planId:plan.id,meal})));
  const completedMeals = new Map((activity?.meals ?? []).map(row => [row.entry_key,row.payload]));
  const mealsDone = plannedMeals.filter(entry => mealWasCompleted(completedMeals,entry.planId,entry.meal)).length;
  const workoutsDone = activity?.sessions.filter(s => s.completed_at).length ?? 0;
  return <section className="v2-card" aria-label="Sporcu antrenman ve beslenme takibi">
    <div className="v2-section-heading"><div><h2>Sporcu aktivite takibi</h2><p className="v2-muted">Son 7 günün antrenmanı ve bugün işaretlenen öğünler.</p></div><button type="button" className="v2-button secondary" onClick={() => void load()} disabled={loading}>Yenile</button></div>
    <label className="v2-field">Sporcu seç
      <select className="v2-input" value={athleteId} onChange={e => setSelected(e.target.value)}>{athletes.map(p => <option key={p.id} value={p.id}>{displayName(p)}</option>)}</select>
    </label>
    {loading && <p className="v2-muted">Kayıtlar yükleniyor…</p>}
    {error && <p className="v2-error" role="alert">{error}</p>}
    {activity && loadedScope === scope && !loading && !error && <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, margin: "16px 0" }}>
        <div className="v2-card"><span className="v2-muted">Bugünkü öğünler</span><h3>{menu.mode === "unavailable" ? "Plan kontrol edilmeli" : `${mealsDone} / ${plannedMeals.length}`}</h3></div>
        <div className="v2-card"><span className="v2-muted">7 günde antrenman</span><h3>{workoutsDone}</h3></div>
        <div className="v2-card"><span className="v2-muted">Kaydedilen set (son 30)</span><h3>{activity.sets.length}{activity.sets.length === 30 ? "+" : ""}</h3></div>
      </div>
      <h3>Gün sonu & sağlık alışkanlıkları</h3>
      <p className="v2-muted">Öğrencinin su, enerji ve uyku kayıtları · Türkiye saatiyle son 7 gün. Öğün durumu yukarıdaki kartta görünür.</p>
      {activity.daily.length ? <div style={{overflowX:"auto"}}><table><thead><tr><th>Gün</th><th>Su</th><th>Uyku</th><th>Enerji</th><th>Adım</th><th>Kapanış</th></tr></thead><tbody>
        {activity.daily.map(entry=><tr key={entry.log_date}><td>{entry.log_date}</td><td>{entry.water_liters ?? "—"} L</td><td>{entry.sleep_hours ?? "—"} sa</td><td>{entry.energy_level ? entry.energy_level + " / 5" : "—"}</td><td>{entry.steps ?? "—"}</td><td>{entry.closed_at ? "✓ Tamamlandı" : "Ara kayıt"}</td></tr>)}
      </tbody></table></div> : <p className="v2-muted">Henüz günlük takip kaydı bulunmuyor.</p>}
      <h3>Son set kayıtları</h3>
      {activity.sets.length ? <div style={{ overflowX: "auto" }}><table><thead><tr><th>Hareket</th><th>Kg</th><th>Tekrar</th><th>Tarih</th></tr></thead><tbody>
        {activity.sets.slice(0, 12).map((set, index) => <tr key={`${set.updated_at}:${index}`}><td>{set.exercise_name}</td><td>{Number(set.weight_kg).toLocaleString("tr-TR")}</td><td>{set.reps}</td><td>{new Date(set.updated_at).toLocaleDateString("tr-TR")}</td></tr>)}
      </tbody></table></div> : <p className="v2-muted">Bu hafta henüz tamamlanan set kaydı yok.</p>}
      <h3 style={{ marginTop: 20 }}>Tamamlanan antrenmanlar</h3>
      {activity.sessions.filter(s => s.completed_at).slice(0, 5).map((session, i) => <p key={i} className="v2-muted">{session.log_date} · {session.day_name} · {session.completed_sets} set · {Number(session.total_volume).toLocaleString("tr-TR")} kg hacim</p>)}
      {!activity.sessions.some(s => s.completed_at) && <p className="v2-muted">Bu hafta tamamlanmış seans yok.</p>}
    </>}
  </section>;
}
