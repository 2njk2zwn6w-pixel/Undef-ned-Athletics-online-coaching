"use client";

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SignOutButton from "./sign-out-button";
import CoachTools from "./coach-tools";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Plan = {
  id: string;
  title: string;
  plan_data: unknown;
  calories?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fats_g?: number | null;
  created_at: string;
};

function AthletePlan({ plan, kind }: { plan: Plan; kind: "training" | "nutrition" }) {
  const items = Array.isArray(plan.plan_data) ? plan.plan_data as Array<Record<string, unknown>> : [];
  return (
    <article className="card" style={{ marginTop: 12 }}>
      <div className="kicker">{kind === "training" ? "ANTRENMAN PROGRAMI" : "BESLENME PROGRAMI"}</div>
      <h3 style={{ marginTop: 6 }}>{plan.title}</h3>
      {kind === "nutrition" && (
        <div className="grid" style={{ marginTop: 12 }}>
          {plan.calories != null && <div><small>Kalori</small><div className="metric">{plan.calories}</div></div>}
          {plan.protein_g != null && <div><small>Protein</small><div className="metric">{plan.protein_g} g</div></div>}
          {plan.carbs_g != null && <div><small>Karbonhidrat</small><div className="metric">{plan.carbs_g} g</div></div>}
          {plan.fats_g != null && <div><small>Yağ</small><div className="metric">{plan.fats_g} g</div></div>}
        </div>
      )}
      {items.length ? items.map((item, index) => (
        <div key={index} className="welcome" style={{ marginTop: 12, padding: 14 }}>
          <strong>{String(item.day ?? item.meal ?? `Bölüm ${index + 1}`)}</strong>
          {kind === "training" && Array.isArray(item.exercises) && (
            <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
              {(item.exercises as Array<Record<string, unknown>>).map((exercise, exerciseIndex) => (
                <div key={exerciseIndex} className="athlete-row">
                  <strong>{String(exercise.name ?? "Egzersiz")}</strong>
                  <small style={{ display: "block" }}>{String(exercise.sets ?? "—")} set · {String(exercise.reps ?? "—")} tekrar · RIR {String(exercise.rir ?? "—")}</small>
                </div>
              ))}
            </div>
          )}
          {kind === "nutrition" && Array.isArray(item.foods) && (
            <div style={{ display: "grid", gap: 7, marginTop: 10 }}>
              {(item.foods as Array<Record<string, unknown>>).map((food, foodIndex) => (
                <div key={foodIndex} className="athlete-row">
                  <strong>{String(food.name ?? "Besin")}</strong>
                  <small>{String(food.amount ?? "")}</small>
                </div>
              ))}
            </div>
          )}
        </div>
      )) : <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify(plan.plan_data, null, 2)}</pre>}
    </article>
  );
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  const { data: secureRole } = await supabase.rpc("get_my_profile_role");
  const role = secureRole === "coach" ? "coach" : (profile?.role ?? "athlete");
  const isCoach = role === "coach";
  let athleteCount = 0;
  let planCount = 0;
  let trainingPlans: Plan[] = [];
  let nutritionPlans: Plan[] = [];
  let planError = "";

  if (isCoach) {
    const { count } = await supabase.from("athlete_coaches").select("*", { count: "exact", head: true }).eq("coach_id", user.id);
    athleteCount = count ?? 0;
    const { count: plans } = await supabase.from("training_plans").select("*", { count: "exact", head: true }).eq("coach_id", user.id);
    planCount = plans ?? 0;
  } else {
    const [trainingResult, nutritionResult] = await Promise.all([
      supabase.from("training_plans").select("id,title,plan_data,created_at").eq("athlete_id", user.id).eq("is_active", true).order("created_at", { ascending: false }),
      supabase.from("nutrition_plans").select("id,title,plan_data,calories,protein_g,carbs_g,fats_g,created_at").eq("athlete_id", user.id).eq("is_active", true).order("created_at", { ascending: false })
    ]);
    if (trainingResult.error) planError = trainingResult.error.message;
    else trainingPlans = trainingResult.data ?? [];
    if (nutritionResult.error) planError = [planError, nutritionResult.error.message].filter(Boolean).join(" · ");
    else nutritionPlans = nutritionResult.data ?? [];
  }

  return <main className="shell">
    <header className="topbar">
      <div><div className="brand">UNDEFINED<span>.</span></div><div className="eyebrow">ATHLETICS · ONLINE COACHING</div></div>
      <SignOutButton />
    </header>
    <section className="hero">
      <div className="kicker">{isCoach ? "COACH WORKSPACE" : "ATHLETE SPACE"}</div>
      <h1>{isCoach ? "Koç paneline hoş geldin." : "Gelişim alanına hoş geldin."}</h1>
      <p className="sub">{profile?.full_name ? `Merhaba, ${profile.full_name}.` : user.email} · {isCoach ? "Sporcularını ve programlarını buradan yöneteceksin." : "Antrenman, beslenme ve haftalık gelişim takibin burada olacak."}</p>
    </section>
    {isCoach ? <section className="section">
      <h2>Koç özeti</h2>
      <div className="grid">
        <div className="card"><small>Bağlı sporcu</small><div className="metric">{athleteCount}</div></div>
        <div className="card"><small>Antrenman programı</small><div className="metric">{planCount}</div></div>
        <div className="card"><small>Haftalık kontrol</small><div className="metric">—</div></div>
      </div>
      <CoachTools />
    </section> : <section className="section">
      <h2>Programlarım</h2>
      {planError && <p className="form-message error">Programlar yüklenirken bir sorun oluştu: {planError}</p>}
      {!trainingPlans.length && !nutritionPlans.length && !planError && <div className="welcome dashboard-note"><div className="kicker">SPORCU PANELİ</div><h2>Henüz program atanmadı.</h2><p className="note">Koçun sana program gönderdiğinde burada görünecek.</p></div>}
      {trainingPlans.length > 0 && <div style={{ marginTop: 16 }}><h3>Antrenman</h3>{trainingPlans.map(plan => <AthletePlan key={plan.id} plan={plan} kind="training" />)}</div>}
      {nutritionPlans.length > 0 && <div style={{ marginTop: 20 }}><h3>Beslenme</h3>{nutritionPlans.map(plan => <AthletePlan key={plan.id} plan={plan} kind="nutrition" />)}</div>}
    </section>}
    <div className="footer">UNDEFINED ATHLETICS · BUILT FOR PROGRESS</div>
  </main>;
}
