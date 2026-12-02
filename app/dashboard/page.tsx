import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import type { Profile } from "@/lib/coaching/types";
import Workspace from "./v2/workspace";
import { ExerciseCatalogProvider } from "./v2/exercise-catalog-provider";
import { loadExtendedExerciseCatalog } from "@/lib/coaching/extended-exercises";
import SignOutButton from "./sign-out-button";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (error || !profile || !["coach", "athlete"].includes(profile.role)) {
    return <main className="auth-shell"><section className="auth-card"><div className="brand">UNDEFINED<span>.</span></div><h1>Profil yüklenemedi.</h1><p className="sub">Hesabını doğruladık ancak panel bilgilerini alamadık. Sayfayı yenileyerek tekrar dene.</p><a className="primary-link" href="/dashboard">Tekrar dene</a><SignOutButton/></section></main>;
  }
  if (profile.status === "inactive") {
    return <main className="auth-shell"><section className="auth-card"><div className="brand">UNDEFINED<span>.</span></div><h1>Üyeliğin duraklatıldı.</h1><p className="sub">Programlarına devam etmek için koçunla iletişime geç.</p><SignOutButton/></section></main>;
  }
  const additional = await loadExtendedExerciseCatalog();
  return <ExerciseCatalogProvider additional={additional}><Workspace initialProfile={profile as Profile}/></ExerciseCatalogProvider>;
}
