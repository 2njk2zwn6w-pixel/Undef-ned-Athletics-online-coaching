import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import SignOutButton from "./sign-out-button";
import CoachTools from "./coach-tools";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  // Read role via a narrowly scoped SECURITY DEFINER function to avoid RLS read issues.
  const { data: secureRole } = await supabase.rpc("get_my_profile_role");
  const role = secureRole === "coach" ? "coach" : (profile?.role ?? "athlete");
  const isCoach = role === "coach";
  let athleteCount = 0;
  let planCount = 0;

  if (isCoach) {
    const { count } = await supabase.from("athlete_coaches").select("*", { count: "exact", head: true }).eq("coach_id", user.id);
    athleteCount = count ?? 0;
    const { count: plans } = await supabase.from("training_plans").select("*", { count: "exact", head: true }).eq("coach_id", user.id);
    planCount = plans ?? 0;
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
      <h2>Bugünkü takibin</h2>
      <div className="grid">
        <div className="card"><small>Antrenman</small><div className="metric">—</div></div>
        <div className="card"><small>Beslenme</small><div className="metric">—</div></div>
        <div className="card"><small>Son kilo kaydı</small><div className="metric">—</div></div>
      </div>
      <div className="welcome dashboard-note"><div className="kicker">SPORCU PANELİ</div><h2>Programların burada.</h2><p className="note">Koçun sana program atadığında günlük görevlerin ve gelişim kayıtların bu ekranda görünecek.</p></div>
    </section>}
    <div className="footer">UNDEFINED ATHLETICS · BUILT FOR PROGRESS</div>
  </main>;
}
