"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { displayName, localDate, type CoachingPlan, type Profile } from "@/lib/coaching/types";
import {useWebLanguage,WebLanguageSwitch} from "@/lib/coaching/web-language";
import { Icon, type IconName } from "./icons";
import { CoachPrograms } from "./programs";
import { AthleteNutrition } from "./nutrition";
import { WorkoutPanel, WorkoutHistory } from "./workouts";
import { Exercise3DLibrary } from "./exercise-3d";
import { ProgressPanel } from "./progress";
import { MessagesPanel } from "./messages";
import { ProfilePanel } from "./profile";
import { DailyMission } from "./daily-mission";
import { AnnouncementBoard } from "./announcement-board";
import { GamePanel } from "./gamification";
import { CommandCore, type CommandTab, type GameDestination } from "./command-core";
import CoachInvite from "./coach-invite";
import OwnerCoachInvites from "./owner-coach-invites";
import ManualCoachingAccess from "./manual-coaching-access";
import DailyMotivation from "./daily-motivation";
import CoachPackagePrices from "./coach-package-prices";
import { AthleteOnlineCoaching, StudentCoachingAdmin } from "./online-coaching";
import AthleteActivity from "./athlete-activity";
import CoachCommandCenter from "./coach-command-center";
import CoachTodayTracker from "./coach-today-tracker";
import {PersonalRecords} from "./personal-records";
import NotificationsCenter from "./notifications-center";
import PTAppointments from "./pt-appointments";
import SupplementStore from "./supplement-store";
import styles from "./workspace.module.css";

type Tab = "library3d" | "overview" | "athletes" | "training" | "nutrition" | "formcheck" | "progress" | "game" | "messages" | "notifications" | "coaching" | "pricing" | "appointments" | "shop" | "profile";
type Stats = { pending: number; sessions: number; weight: number | null; unread: number; activePlan: string | null };
const labelsTr: Record<Tab, string> = { library3d: "Hareket Kütüphanesi", overview: "Genel bakış", athletes: "Sporcularım", training: "Antrenman", nutrition: "Beslenme", formcheck: "Form Check", progress: "Gelişim", game: "Oyun", messages: "Mesajlar", notifications: "Bildirimler", coaching: "Uzaktan Eğitim", pricing: "Fiyat Yönetimi", appointments: "PT Randevuları", shop: "Alışveriş", profile: "Profil" };
const titlesTr: Record<Tab, string> = { library3d: "3D Hareket Kütüphanesi", overview: "Genel bakış", athletes: "Sporcularım", training: "Antrenman stüdyosu", nutrition: "Beslenme stüdyosu", formcheck: "Form Check Gönder", progress: "Form & gelişim", game: "Undefined Arena", messages: "Mesajlar", notifications: "Bildirim merkezi", coaching: "Online Koçluk Paketleri", pricing: "Paket ve Ders Fiyatları", appointments: "Yüz Yüze PT Randevuları", shop: "Supplement Store", profile: "Profilim" };
const labelsEn:Record<Tab,string>={library3d:"Exercise library",overview:"Overview",athletes:"My athletes",training:"Training",nutrition:"Nutrition",formcheck:"Form check",progress:"Progress",game:"Game",messages:"Messages",notifications:"Notifications",coaching:"Online coaching",pricing:"Pricing",appointments:"PT appointments",shop:"Store",profile:"Profile"};
const titlesEn:Record<Tab,string>={...labelsEn,library3d:"3D exercise library",training:"Training studio",nutrition:"Nutrition studio",formcheck:"Submit form check",game:"Undefined Arena",pricing:"Package and lesson prices",appointments:"In-person PT appointments",profile:"My profile"};
const icons: Record<Tab, IconName> = { library3d: "training", overview: "home", athletes: "people", training: "training", nutrition: "nutrition", formcheck: "camera", progress: "progress", game: "trophy", messages: "message", notifications: "bell", coaching: "training", pricing: "training", appointments: "calendar", shop: "shopping-bag", profile: "profile" };

export default function Workspace({ initialProfile, nativeMobile = false }: { initialProfile: Profile; nativeMobile?: boolean }) {
  const {language,t}=useWebLanguage();
  const labels=language==="en"?labelsEn:labelsTr, pageTitles=language==="en"?titlesEn:titlesTr;
  const errorLabels:Record<string,string>={"Panel verileri alınamadı. Bağlantını kontrol edip tekrar dene.": "Unable to load dashboard data. Check your connection and try again.", "Sporcu bilgileri alınamadı.": "Unable to load athlete details.", "Gelişim özeti alınamadı. Yenileyerek tekrar dene.": "Unable to load progress summary. Refresh and try again.", "Bağlantı kurulamadı. Tekrar dene.": "Unable to connect. Try again.", "Çıkış yapılamadı. Tekrar dene.": "Could not sign out. Try again."};
  const router = useRouter();
  const [profile, setProfile] = useState(initialProfile);
  const [isSunday, setIsSunday] = useState(() => new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Istanbul" }).format(new Date()) === "Sun");
  useEffect(() => {
    const updateSunday = () => setIsSunday(new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Istanbul" }).format(new Date()) === "Sun");
    const timer = window.setInterval(updateSunday, 60000);
    window.addEventListener("focus", updateSunday);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", updateSunday); };
  }, []);
  const coach = profile.role === "coach";
  const [tab, setTab] = useState<Tab>("overview");
  const [visited, setVisited] = useState<Tab[]>(["overview"]);
  const [contacts, setContacts] = useState<Profile[]>([]);
  const [training, setTraining] = useState<CoachingPlan[]>([]);
  const [nutrition, setNutrition] = useState<CoachingPlan[]>([]);
  const [stats, setStats] = useState<Stats>({ pending: 0, sessions: 0, weight: null, unread: 0, activePlan: null });
  const [selectedAthlete, setSelectedAthlete] = useState("");
  const [focusedCheckinId, setFocusedCheckinId] = useState<string | null>(null);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [gameDestination, setGameDestination] = useState<{ section: GameDestination; sequence: number } | null>(null);
  const [selectedPlan, setSelectedPlan] = useState("");
  const [search, setSearch] = useState("");
  const [showMoreNavigation, setShowMoreNavigation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const loadVersion = useRef(0);
  const previousTab = useRef<Tab>("overview");

  const navigate = useCallback((next: Tab) => {
    if ((!coach && (next === "athletes" || next === "pricing")) || (nativeMobile && ["coaching","pricing","shop"].includes(next))) next = "overview";
    // Keep a real history entry for each distinct section, so the phone's back
    // gesture returns to the previous tab instead of leaving the application.
    if (window.location.hash !== `#${next}`) {
      window.history.pushState({ uaTab: next }, "", `#${next}`);
    }
    setTab(next);
    setVisited(old => old.includes(next) ? old : [...old, next]);
    setShowMoreNavigation(false);
    // "Smooth" on every tab made mobile transitions appear unresponsive.
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [coach, nativeMobile]);

  const commandNavigate = useCallback((next: CommandTab, destination?: GameDestination) => {
    if (next === "game" && destination) setGameDestination(old => ({ section: destination, sequence: (old?.sequence ?? 0) + 1 }));
    navigate(next);
  }, [navigate]);

  useEffect(() => {
    const sync = () => {
      const next = window.location.hash.slice(1) as Tab;
      if (nativeMobile && ["coaching","pricing","shop"].includes(next)) { window.history.replaceState({}, "", "#overview"); setTab("overview"); return; }
      if (Object.prototype.hasOwnProperty.call(labels, next) && (coach || (next !== "athletes" && next !== "pricing"))) {
        setTab(next); setVisited(old => old.includes(next) ? old : [...old, next]);
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, [coach, nativeMobile]);

  const refresh = useCallback(async () => {
    const version = ++loadVersion.current;
    setSyncing(true); setError("");
    try {
      const db = createClient();
      const ownFilter = coach ? "coach_id" : "athlete_id";
      const since = new Date(); since.setDate(since.getDate() - 6);
      const [links, plans, meals, checks, unread] = await Promise.all([
        db.from("athlete_coaches").select("coach_id,athlete_id").eq(ownFilter, profile.id),
        db.from("training_plans").select("*").eq(ownFilter, profile.id).order("created_at", { ascending: false }),
        db.from("nutrition_plans").select("*").eq(ownFilter, profile.id).order("created_at", { ascending: false }),
        db.from("check_ins").select("id", { count: "exact", head: true }).eq(ownFilter, profile.id).eq("status", "pending"),
        db.from("messages").select("id", { count: "exact", head: true }).eq("receiver_id", profile.id).is("read_at", null),
      ]);
      if ([links, plans, meals, checks, unread].some(r => r.error)) throw new Error("Panel verileri alınamadı. Bağlantını kontrol edip tekrar dene.");
      const ids = (links.data ?? []).map(l => coach ? l.athlete_id : l.coach_id);
      const people = ids.length ? await db.from("profiles").select("*").in("id", ids).order("full_name") : { data: [], error: null };
      if (people.error) throw new Error("Sporcu bilgileri alınamadı.");
      let sessionsQuery = db.from("workout_sessions").select("id", { count: "exact", head: true }).gte("log_date", localDate(since)).not("completed_at", "is", null);
      sessionsQuery = coach ? sessionsQuery.in("athlete_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]) : sessionsQuery.eq("athlete_id", profile.id);
      const [sessions, measurement, active] = await Promise.all([
        sessionsQuery,
        coach ? Promise.resolve({ data: null, error: null }) : db.from("body_measurements").select("body_weight_kg").eq("athlete_id", profile.id).order("measured_on", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle(),
        coach ? Promise.resolve({ data: null, error: null }) : db.from("workout_sessions").select("plan_id").eq("athlete_id", profile.id).is("completed_at", null).maybeSingle(),
      ]);
      if (sessions.error || measurement.error || active.error) throw new Error("Gelişim özeti alınamadı. Yenileyerek tekrar dene.");
      if (version !== loadVersion.current) return;
      const nextPeople = (people.data ?? []) as Profile[];
      setContacts(nextPeople);
      setSelectedAthlete(old => nextPeople.some(p => p.id === old) ? old : nextPeople[0]?.id ?? "");
      const nextTraining = (plans.data ?? []) as CoachingPlan[];
      setTraining(nextTraining); setNutrition((meals.data ?? []) as CoachingPlan[]);
      setSelectedPlan(old => nextTraining.some(p => p.id === old && (p.is_active || p.id === active.data?.plan_id)) ? old : active.data?.plan_id || nextTraining.find(p => p.is_active)?.id || "");
      setStats({ pending: checks.count ?? 0, unread: unread.count ?? 0, sessions: sessions.count ?? 0, weight: measurement.data?.body_weight_kg ?? null, activePlan: active.data?.plan_id ?? null });
      setReady(true);
    } catch (e) {
      if (version === loadVersion.current) setError(e instanceof Error ? e.message : "Bağlantı kurulamadı. Tekrar dene.");
    } finally { if (version === loadVersion.current) setSyncing(false); }
  }, [coach, profile.id]);

  useEffect(() => { void refresh(); return () => { loadVersion.current++; }; }, [refresh]);
  useEffect(() => {
    if (tab === "overview" && previousTab.current !== "overview") void refresh();
    previousTab.current = tab;
  }, [tab, refresh]);
  useEffect(() => {
    const db = createClient();
    const updateUnread = async () => {
      const result = await db.from("messages").select("id", { count: "exact", head: true }).eq("receiver_id", profile.id).is("read_at", null);
      if (!result.error) setStats(s => ({ ...s, unread: result.count ?? 0 }));
    };
    const timer = window.setInterval(() => { if (!document.hidden) void updateUnread(); }, 30000);
    window.addEventListener("focus", updateUnread);
    return () => { clearInterval(timer); window.removeEventListener("focus", updateUnread); };
  }, [profile.id]);

  async function signOut() {
    setBusy(true);
    try { const { error } = await createClient().auth.signOut(); if (error) throw error; router.replace("/login"); router.refresh(); }
    catch { setError("Çıkış yapılamadı. Tekrar dene."); setBusy(false); }
  }

  // Keep essential tasks visible; advanced features stay reachable under "Diğer".
  const primaryNav: Tab[] = coach
    ? ["overview", "athletes", "training", "messages"]
    : ["overview", "training", "nutrition", "progress", "messages"];
  const secondaryNav: Tab[] = (coach
    ? ["library3d", "nutrition", "progress", "pricing", "shop", "appointments", "game", "notifications", "profile"]
    : ["library3d", "formcheck", "shop", "appointments", "game", "notifications", "coaching", "profile"] as Tab[]).filter(id => !nativeMobile || !["coaching","pricing","shop"].includes(id)) as Tab[];
  const moreActive = secondaryNav.includes(tab);
  const athlete = contacts.find(p => p.id === selectedAthlete);
  const activeTraining = training.filter(p => p.is_active);
  const availableTraining = training.filter(p => p.is_active || p.id === stats.activePlan);
  const currentPlan = availableTraining.find(p => p.id === selectedPlan) || availableTraining[0];
  const todayLabel = new Intl.DateTimeFormat(language==="en"?"en-US":"tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "Europe/Istanbul" }).format(new Date());
  const name = displayName(profile).split(" ")[0];
  const setUnread = useCallback((unread: number) => setStats(s => ({ ...s, unread })), []);
  const changedProfile = (next: Profile) => {
    if (next.id === profile.id) setProfile(next);
    else setContacts(list => list.map(p => p.id === next.id ? next : p));
  };

  return <div lang={language} className={`${styles.workspace} ${coach ? styles.coach : styles.athlete}`}>
    <a className={styles.skip} href="#workspace-content">{t("İçeriğe geç","Skip to content")}</a>
    <aside className={styles.sidebar}>
      <div className={styles.brand}>UNDEFINED<span>.</span><small>{coach ? "COACH STUDIO" : "ATHLETE CLUB"}</small></div>
      <div className={styles.navCaption}>{coach ? t("ÇALIŞMA ALANIN","YOUR WORKSPACE") : t("SENİN ALANIN","YOUR SPACE")}</div>
      <nav className={styles.nav} aria-label={t("Ana menü","Main menu")}>
        {primaryNav.map(id => <button type="button" key={id} className={tab === id ? styles.active : ""} aria-current={tab === id ? "page" : undefined} onClick={() => navigate(id)}><Icon name={icons[id]}/><span>{id === "overview" ? t("Ana sayfa","Home") : id === "formcheck" ? "Form Check" : labels[id]}</span>{id === "messages" && stats.unread > 0 && <b className={styles.badge}>{stats.unread}</b>}</button>)}
        <div className={styles.navDivider} aria-hidden="true" />
        <button type="button" className={moreActive ? styles.moreActive : ""} aria-expanded={showMoreNavigation || moreActive} aria-controls="ua-secondary-nav" onClick={() => setShowMoreNavigation(value => !value)}><Icon name="plus"/><span>{t("Diğer özellikler","More features")}</span><span className={styles.moreChevron} aria-hidden="true">{showMoreNavigation || moreActive ? "−" : "+"}</span></button>
        {(showMoreNavigation || moreActive) && <div id="ua-secondary-nav" className={styles.secondaryNav}>
          {secondaryNav.map(id => <button type="button" key={id} className={tab === id ? styles.active : ""} aria-current={tab === id ? "page" : undefined} onClick={() => navigate(id)}><Icon name={icons[id]}/><span>{labels[id]}</span>{id === "notifications" && unreadAlerts > 0 && <b className={styles.badge}>{unreadAlerts}</b>}</button>)}
        </div>}
      </nav>
      <div className={styles.sidebarFoot}><div className={styles.avatar}>{displayName(profile).slice(0, 2).toLocaleUpperCase("tr-TR")}</div><div><strong>{displayName(profile)}</strong><small>{coach ? t("Koç hesabı","Coach account") : t("Sporcu hesabı","Athlete account")}</small></div><button type="button" title={t("Çıkış yap","Sign out")} aria-label={t("Çıkış yap","Sign out")} disabled={busy} onClick={signOut}><Icon name="logout"/></button></div>
    </aside>
    <main className={styles.main} id="workspace-content" aria-busy={!ready && syncing} aria-live="off">
      <header className={styles.topbar}><div><span className={styles.mobileBrand}>UNDEFINED<span>.</span></span><span className={styles.breadcrumb}>{coach ? t("Koç stüdyosu","Coach studio") : t("Sporcu alanı","Athlete space")}<span>/</span><b>{tab === "overview" && !coach ? t("Bugün","Today") : labels[tab]}</b></span></div><div className={styles.headerActions}><button type="button" aria-label={t("Paneli yenile","Refresh dashboard")} title={t("Yenile","Refresh")} onClick={refresh} disabled={syncing}><Icon name="refresh"/></button><button type="button" aria-label={`${t("Bildirimler","Notifications")}${unreadAlerts ? `, ${unreadAlerts} ${t("okunmamış","unread")}` : ""}`} onClick={() => navigate("notifications")}><Icon name="bell"/>{unreadAlerts > 0 && <b className={styles.badge}>{unreadAlerts}</b>}</button><button type="button" aria-label={`${t("Mesajlar","Messages")}${stats.unread ? `, ${stats.unread} ${t("okunmamış","unread")}` : ""}`} onClick={() => navigate("messages")}><Icon name="message"/>{stats.unread > 0 && <b className={styles.badge}>{stats.unread}</b>}</button><button type="button" aria-label={t("Profilimi aç","Open my profile")} className={styles.avatar} onClick={() => navigate("profile")}>{name.slice(0, 1).toLocaleUpperCase("tr-TR")}</button></div></header>
      {!nativeMobile&&<WebLanguageSwitch compact/>}
      {language==="en"&&!["overview","library3d"].includes(tab)&&<p className="sub" lang="en">Interface translations are under test. Saved plans, coach messages and server notices may retain their original language.</p>}
      {tab === "overview" && <section className={styles.previewHero} aria-label={t("Premium koçluk özeti","Premium coaching overview")}>
        <div className={styles.previewHeroText}>
          <span className={styles.previewPill}>{t("UNDEFINED · PREMIUM KOÇLUK","UNDEFINED · PREMIUM COACHING")}</span>
          <h2>{coach ? t("Koç stüdyon. Daha net, daha hızlı.","Your coach studio. Clearer, faster.") : t("Günün planı. Tek bakışta.","Your daily plan at a glance.")}</h2>
          <p>{coach ? t("Öğrencilerin, programların ve bekleyen işlemler tek bir akışta.","Your athletes, plans and pending actions in one place.") : t("Antrenmanın, öğünlerin ve günlük hedeflerin artık daha kolay ulaşılır.","Your workouts, meals and daily goals are easier to reach.")}</p>
        </div>
        <button type="button" className={styles.previewHeroButton} onClick={() => navigate(coach ? "athletes" : "training")}>
          {coach ? t("Öğrencilerime git","Go to my athletes") : t("Antrenmanı aç","Open workout")} <span aria-hidden="true">→</span>
        </button>
      </section>}
      {tab === "overview" && <AnnouncementBoard isCoach={coach}/> }
      <section className={styles.pageHeading} aria-live="polite" aria-atomic="true"><div><p className={styles.eyebrow}>{coach ? "UNDEFINED · COACHING STUDIO" : "UNDEFINED · ATHLETE CLUB"}</p><h1>{tab === "overview" ? `${t("Merhaba","Hello")}, ${name}` : !coach && tab === "training" ? t("Antrenmanım","My workout") : !coach && tab === "nutrition" ? t("Beslenmem","My nutrition") : pageTitles[tab]}</h1><p>{tab === "overview" ? coach ? t("Bugünün planı, sporcuların ve gelişimlerinin tamamı burada.","Today's plan, athletes and their progress are all here.") : t("Planına odaklan. Her setini, her adımını kaydet.","Focus on your plan. Track every set and every step.") : tab === "library3d" ? t("680 hareketi erkek veya kadın modelle, farklı açılardan incele.","Explore 680 exercises with male or female models from different angles.") : tab === "athletes" ? t("Sporcularını tanı, programlarını ve gelişimlerini yönet.","Manage your athletes, their programs and progress.") : tab === "training" ? coach ? t("Her sporcuya özel, net ve takip edilebilir antrenmanlar.","Clear, trackable workouts tailored to each athlete.") : t("Hedeflerini gör; kaldırdığın ağırlığı ve tekrarını kendin kaydet.","View your targets and log your actual weights and reps.") : tab === "nutrition" ? t("Öğünlerin, porsiyonların ve günlük beslenme takibin.","Your meals, portions and daily nutrition tracking.") : tab === "formcheck" ? t("Haftalık formunu tek ekrandan koçuna gönder.","Send your weekly check-in to your coach from one screen.") : tab === "progress" ? t("Ölçümler, haftalık değerlendirmeler ve değişimin.","Measurements, weekly reviews and your progress.") : tab === "game" ? t("Antrenman ve öğün kayıtlarını puana çevir, haftalık hedefini tamamla.","Turn workout and meal logs into points and complete your weekly goal.") : tab === "messages" ? coach ? t("Sporcularınla iletişimde kal.","Stay in touch with your athletes.") : t("Koçunla mesajlaş ve sorularını paylaş.","Message your coach and ask questions.") : tab === "coaching" ? t("Hedefine uygun koçluk paketlerini keşfet.","Explore coaching packages for your goals.") : tab === "pricing" ? t("Koçluk paketlerinin ve ders ücretlerinin tamamını buradan yönet.","Manage your coaching packages and lesson prices here.") : tab === "appointments" ? t("PT seanslarını planla, talepleri yönet ve onayları takip et.","Plan PT sessions, manage requests and track approvals.") : tab === "notifications" ? t("Sana özel bildirimleri ve hatırlatıcılarını yönet.","Manage your notifications and reminders.") : tab === "shop" ? t("Supplement ürünlerini ve indirim kodunu keşfet.","Explore supplements and your discount code.") : t("Profil bilgilerini buradan güncelleyebilirsin.","Update your profile here.")}</p></div><span className={styles.date}><Icon name="calendar" width={17} height={17}/>{todayLabel}</span></section>
      {error && <div className="v2-error" role="alert">{language==="en"?(errorLabels[error]??error):error} <button className="v2-button secondary" onClick={refresh}>{t("Tekrar dene","Try again")}</button></div>}
      {!ready && <div className="v2-empty" role="status">{syncing ? t("Çalışma alanın yükleniyor…","Loading your workspace…") : t("Verileri almak için tekrar dene.","Try again to load your data.")}</div>}
      {ready && <>
        <section hidden={tab !== "overview"} aria-label={coach ? t("Koç özeti","Coach overview") : t("Bugünkü özet","Today's overview")}>

          {!coach && isSunday && <section className={styles.formCheckShortcut} aria-label={t("Form Check hızlı erişim","Quick access to form check")}>
            <div className={styles.formCheckShortcutIcon}><Icon name="camera" width={28} height={28}/></div>
            <div className={styles.formCheckShortcutText}><span className={styles.eyebrow}>{t("HAFTALIK FORM KONTROLÜ","WEEKLY FORM CHECK")}</span><h2>{t("Form Check zamanı.","Time for your form check.")}</h2><p>{t("Fotoğraflarını, kilonu ve haftalık durumunu koçuna kolayca gönder.","Send your photos, weight and weekly status to your coach.")}</p></div>
            <button type="button" className={styles.formCheckShortcutButton} onClick={() => navigate("formcheck")}>{t("Form Check Gönder ","Submit form check ")}<span aria-hidden="true">→</span></button>
          </section>}
          {coach && <nav className={styles.coachPrimaryActions} aria-label={t("Koç hızlı erişim","Coach shortcuts")}>
            <button type="button" onClick={() => navigate("athletes")}><Icon name="people" width={21} height={21}/><span>{t("Öğrenciler","Athletes")}</span></button>
            <button type="button" onClick={() => navigate("training")}><Icon name="training" width={21} height={21}/><span>{t("Program hazırla","Create a program")}</span></button>
            <button type="button" onClick={() => navigate("formcheck")}><Icon name="camera" width={21} height={21}/><span>{t("Form kontrolleri","Form checks")}</span>{stats.pending > 0 && <small>{stats.pending}{t(" bekliyor"," pending")}</small>}</button>
            <button type="button" onClick={() => navigate("messages")}><Icon name="message" width={21} height={21}/><span>{t("Mesajlar","Messages")}</span>{stats.unread > 0 && <small>{stats.unread}{t(" yeni"," new")}</small>}</button>
          </nav>}
          {!coach && <nav className={styles.athleteQuickNav} aria-label={t("Bugünkü hızlı işlemler","Today's shortcuts")}>
            <button type="button" onClick={() => navigate("training")}><Icon name="training" width={19} height={19}/><span>{t("Antrenmanım","My workout")}</span></button>
            <button type="button" onClick={() => navigate("nutrition")}><Icon name="nutrition" width={19} height={19}/><span>{t("Öğünlerim","My meals")}</span></button>
            <button type="button" onClick={() => navigate("progress")}><Icon name="progress" width={19} height={19}/><span>{t("Gelişimim","My progress")}</span></button>
          </nav>}
          {!coach && <DailyMission athleteId={profile.id} profile={profile} onNavigate={navigate}/> }
          {coach && <details className={styles.coachAccordion} open><summary><strong>{t("Öğrenci takibi","Athlete tracking")}</strong><span>{t("Günlük durum ve kontroller","Daily status and checks")}</span></summary><div className={styles.coachAccordionBody}><CoachCommandCenter coachId={profile.id} athletes={contacts} nutritionPlans={nutrition} onAthlete={setSelectedAthlete} onTab={navigate} onOpenCheckin={(athleteId, checkinId) => { setSelectedAthlete(athleteId); setFocusedCheckinId(checkinId); navigate("formcheck"); }}/><CoachTodayTracker athletes={contacts} nutritionPlans={nutrition} onSelect={(id) => { setSelectedAthlete(id); navigate("progress"); }}/></div></details>}
          <details className={styles.coachAccordion} ><summary><strong>{coach ? t("Takım istatistikleri","Team statistics") : t("İlerleme ve istatistikler","Progress and statistics")}</strong><span>{t("Detayları göster","Show details")}</span></summary><div className={styles.coachAccordionBody}>
          <div className={styles.stats}>
            <Stat icon={coach ? "people" : "training"} label={coach ? t("Sporcuların","Your athletes") : t("Antrenman planın","Your workout plan")} value={coach ? contacts.length : activeTraining.length} detail={coach ? t("Birlikte gelişiyoruz","Growing together") : stats.activePlan ? t("Antrenmanın devam ediyor","Workout in progress") : t("Sana özel planlar","Your personalized plans")}/>
            <Stat icon={coach ? "training" : "nutrition"} label={coach ? t("Aktif programlar","Active programs") : t("Beslenme planın","Your nutrition plan")} value={coach ? activeTraining.length : nutrition.filter(p => p.is_active).length} detail={coach ? t("Sporcularına atanan","Assigned to your athletes") : t("Günlük öğün planların","Your daily meal plans")}/>
            <Stat icon="progress" label={coach ? t("Bekleyen check-in","Pending check-ins") : t("Son kilo kaydın","Latest weight")} value={coach ? stats.pending : stats.weight === null ? "—" : `${stats.weight} kg`} detail={coach ? t("Değerlendirmeni bekliyor","Awaiting your review") : t("Gelişim alanından kaydet","Log it on your progress page")}/>
          </div>
          <div className={styles.overviewGrid}><div className={styles.focusCard}><div className={styles.focusIcon}><Icon name="training" width={40} height={40}/></div><span className={styles.eyebrow}>{coach ? t("PROGRAM STÜDYOSU","PROGRAM STUDIO") : stats.activePlan ? t("KALDIĞIN YERDEN","CONTINUE WHERE YOU LEFT OFF") : t("BUGÜNKÜ ODAĞIN","TODAY'S FOCUS")}</span><h2>{coach ? t("Her sporcuya özel.","Tailored to every athlete.") : currentPlan?.title || t("Yeni bir başlangıç.","A fresh start.")}</h2><p>{coach ? t("Antrenman ve beslenme programlarını oluştur, sporcularına ata, sonuçlarını birlikte takip et.","Create training and nutrition plans, assign them to athletes and track results together.") : currentPlan ? t("Koçunun hedefleri yanında. Gerçek ağırlık ve tekrarlarını her setin sonunda kaydet.","Your coach's targets are here. Log actual weights and reps after each set.") : t("Koçun program atadığında burada göreceksin. Bu sırada profilini ve başlangıç ölçümlerini tamamlayabilirsin.","Your coach's program will appear here when assigned. Meanwhile, complete your profile and initial measurements.")}</p><div className={styles.heroActions}><button className="v2-button" onClick={() => navigate(coach || currentPlan ? "training" : "profile")}><Icon name={coach ? "plus" : "training"}/>{coach ? t("Antrenman yaz","Create workout") : stats.activePlan ? t("Antrenmana devam et","Continue workout") : currentPlan ? t("Programımı aç","Open my program") : t("Profilimi tamamla","Complete my profile")}</button><button className="v2-button secondary" onClick={() => navigate("nutrition")}><Icon name="nutrition"/>{coach ? t("Beslenme yaz","Create nutrition plan") : t("Öğünlerim","My meals")}</button></div></div><div className={styles.weekCard}><span className={styles.eyebrow}>{t("SON 7 GÜN","LAST 7 DAYS")}</span><h2>{t("Antrenman ritmi","Workout rhythm")}</h2><div className={styles.largeNumber}>{stats.sessions}<span>{t("tamamlanan antrenman","completed workouts")}</span></div><p>{coach ? t("Sporcularının tamamladığı antrenmanları gelişim alanında inceleyebilirsin.","Review your athletes' completed workouts on the progress page.") : t("Her tamamlanan antrenman, gelişim geçmişine kaydedilir.","Every completed workout is recorded in your progress history.")}</p><button className="v2-button secondary" onClick={() => navigate("progress")}>{t("Gelişimi incele","View progress")}</button></div></div>
          </div></details>
          {coach ? <details className={styles.coachAccordion}><summary><strong>{t("Öğrenci listesi","Athlete list")}</strong><span>{t("Son eklenenleri göster","Show recently added")}</span></summary><div className={styles.coachAccordionBody}><section className="v2-card"><div className="v2-section-heading"><h2>{t("Sporcularına bir bakış","Your athletes at a glance")}</h2><button className="v2-button secondary" onClick={() => navigate("athletes")}>{t("Tüm sporcular","All athletes")}</button></div>{contacts.length ? <div className={styles.quickList}>{contacts.slice(0, 5).map(person => <button key={person.id} onClick={() => { setSelectedAthlete(person.id); navigate("progress"); }}><span className={styles.avatar}>{displayName(person).slice(0, 2).toLocaleUpperCase("tr-TR")}</span><span><strong>{displayName(person)}</strong><small>{person.goal || person.email}</small></span><span className={styles.pill}>{training.filter(p => p.athlete_id === person.id && p.is_active).length}{t(" program"," programs")}</span></button>)}</div> : <Empty title={t("İlk sporcunu ekle","Add your first athlete")} text={t("Güvenli davet bağlantını paylaş; öğrenci kendi hesabından onaylasın.","Share your secure invite link; your athlete confirms from their own account.")} action={t("Sporcu ekle","Add athlete")} onClick={() => navigate("athletes")}/>}</section></div></details> : null }
        </section>
        {!nativeMobile && !coach && visited.includes("coaching") && <section hidden={tab !== "coaching"}><AthleteOnlineCoaching athleteId={profile.id} isLinked={contacts.length > 0}/></section>}
        {!nativeMobile && coach && visited.includes("pricing") && <section hidden={tab !== "pricing"} aria-label={t("Fiyat yönetimi","Price management")}><CoachPackagePrices/></section>}
        {coach && visited.includes("athletes") && <section hidden={tab !== "athletes"}>
          <div className={styles.toolbar}><label className={styles.search}><Icon name="search"/><input placeholder={t("İsim veya e-posta ile ara","Search by name or email")} aria-label={t("Sporcu ara","Search athletes")} value={search} onChange={e => setSearch(e.target.value)}/></label><span className={styles.pill}>{t("Öğrenci onaylı davet","Athlete-confirmed invitation")}</span></div>
          <CoachInvite/>
          <OwnerCoachInvites/>
          <DailyMotivation/>
          {!nativeMobile && <StudentCoachingAdmin/>}
          <ManualCoachingAccess coachId={profile.id} athletes={contacts}/>
          <AthleteActivity athletes={contacts} plans={nutrition}/>

          <div className={styles.athleteGrid}>{contacts.filter(p => `${p.full_name ?? ""} ${p.email ?? ""}`.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))).map(person => <article className={styles.athleteCard} key={person.id}><div className={styles.personHeader}><div className={styles.avatar}>{displayName(person).slice(0, 2).toLocaleUpperCase("tr-TR")}</div><span className={styles.pill}>{person.status === "inactive" ? t("Duraklatıldı","Paused") : t("Aktif","Active")}</span></div><h2>{displayName(person)}</h2><p>{person.email}</p><div className={styles.personGoal}>{person.goal || t("Hedef henüz eklenmedi","No goal added yet")}</div><div className={styles.personStats}><span><b>{training.filter(p => p.athlete_id === person.id && p.is_active).length}</b>{t(" Antrenman"," Workouts")}</span><span><b>{nutrition.filter(p => p.athlete_id === person.id && p.is_active).length}</b>{t(" Beslenme"," Nutrition")}</span></div><div className={styles.cardActions}><button className="v2-button" onClick={() => { setSelectedAthlete(person.id); navigate("training"); }}>{t("Program yaz","Create program")}</button><button className="v2-button secondary" onClick={() => { setSelectedAthlete(person.id); navigate("progress"); }}>{t("Profili aç","Open profile")}</button></div></article>)}</div>
          {!contacts.length && <div className="v2-empty">{t("Henüz sporcu eklenmedi.","No athletes added yet.")}</div>}
          {!!contacts.length && !contacts.some(p => `${p.full_name ?? ""} ${p.email ?? ""}`.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))) && <div className="v2-empty">{t("Aramana uygun sporcu bulunamadı.","No athletes match your search.")}</div>}
        </section>}
        {coach && (visited.includes("training") || visited.includes("nutrition")) && <section hidden={tab !== "training" && tab !== "nutrition"}><CoachPrograms coachId={profile.id} athletes={contacts} initialAthleteId={selectedAthlete} initialKind={tab === "nutrition" ? "nutrition" : "training"} onChange={refresh}/></section>}
        {!coach && visited.includes("training") && <section hidden={tab !== "training"}>{availableTraining.length > 1 && <label className="v2-field">{t("Program seç","Select program")}<select className="v2-input" value={currentPlan?.id ?? ""} onChange={e => setSelectedPlan(e.target.value)}>{availableTraining.map(p => <option key={p.id} value={p.id}>{p.title}{p.is_active ? "" : t(" · devam eden seans"," · session in progress")}</option>)}</select></label>}{currentPlan ? <WorkoutPanel athleteId={profile.id} plan={currentPlan} onChange={refresh}/> : <div className="v2-empty"><h3>{t("Programın hazırlanıyor","Your program is being prepared")}</h3><p>{t("Koçun program atadığında burada görüntülenecek. Bu sırada profilini ve başlangıç ölçümlerini tamamlayabilirsin.","Your program will appear here when your coach assigns it. Meanwhile, complete your profile and initial measurements.")}</p><button type="button" className="v2-button secondary" onClick={() => navigate("progress")}>{t("Ölçümlerime git","Go to my measurements")}</button></div>}</section>}
        {!coach && visited.includes("nutrition") && <section hidden={tab !== "nutrition"}>{nutrition.some(p => p.is_active) ? <AthleteNutrition athleteId={profile.id} plans={nutrition.filter(p => p.is_active)} onChange={refresh}/> : <div className="v2-empty"><h3>{t("Beslenme programın hazırlanıyor","Your nutrition program is being prepared")}</h3><p>{t("Koçun planını atadığında öğünlerini burada tek dokunuşla takip edebileceksin.","Once your coach assigns a plan, you can track your meals here with one tap.")}</p><button type="button" className="v2-button secondary" onClick={() => navigate("messages")}>{t("Koçuma mesaj gönder","Message my coach")}</button></div>}</section>}
        {(visited.includes("progress") || visited.includes("formcheck")) && <section hidden={tab !== "progress" && tab !== "formcheck"}>{coach && <label className="v2-field">{t("Sporcu seç","Select athlete")}<select className="v2-input" value={selectedAthlete} onChange={e => setSelectedAthlete(e.target.value)}>{contacts.map(p => <option key={p.id} value={p.id}>{displayName(p)}</option>)}</select></label>}{coach && !athlete ? <div className="v2-empty">{t("Gelişimini incelemek için önce bir sporcu ekle.","Add an athlete to view their progress.")}</div> : <><ProgressPanel key={`${coach ? selectedAthlete : profile.id}:${tab === "formcheck" ? "checkins" : "measurements"}`} athleteId={coach ? selectedAthlete : profile.id} viewerId={profile.id} coachId={coach ? profile.id : contacts[0]?.id} initialTab={tab === "formcheck" ? "checkins" : "measurements"} focusCheckinId={tab === "formcheck" ? focusedCheckinId : null}/>{tab !== "formcheck" && <PersonalRecords key={`records-${coach ? selectedAthlete : profile.id}`} athleteId={coach ? selectedAthlete : profile.id} coachId={coach ? profile.id : undefined}/>} {tab !== "formcheck" && <WorkoutHistory key={`history-${coach ? selectedAthlete : profile.id}`} athleteId={coach ? selectedAthlete : profile.id}/>}{coach && athlete && <ProfilePanel key={athlete.id} profile={athlete} viewerId={profile.id} canManage onChange={changedProfile}/>}</>}</section>}
        {visited.includes("game") && <section hidden={tab !== "game"}><GamePanel key={coach ? `coach-${profile.id}` : profile.id} athleteId={profile.id} coach={coach} athletes={contacts} active={tab==="game"} focusSection={gameDestination}/></section>}
        {tab === "library3d" && <section><Exercise3DLibrary/></section>}
        {!nativeMobile && visited.includes("shop") && <section hidden={tab !== "shop"}><SupplementStore/></section>}
        {visited.includes("appointments") && <section hidden={tab !== "appointments"}><PTAppointments userId={profile.id} coach={coach} contacts={contacts} active={tab === "appointments"}/></section>}
        {visited.includes("messages") && <section hidden={tab !== "messages"}><MessagesPanel active={tab === "messages"} userId={profile.id} contacts={contacts} onUnreadChange={setUnread}/></section>}
        <section hidden={tab !== "notifications"}><NotificationsCenter userId={profile.id} isCoach={coach} onNavigate={navigate} onUnreadChange={setUnreadAlerts}/></section>
        {visited.includes("profile") && <section hidden={tab !== "profile"}><ProfilePanel profile={profile} viewerId={profile.id} onChange={changedProfile}/><div className="v2-card" style={{display:"grid",gap:10}}><a className="v2-button secondary" href="/privacy">{t("Gizlilik ve kişisel veriler","Privacy and personal data")}</a><a className="v2-button secondary" href="/account-deletion">{t("Hesap silme talebi","Account deletion request")}</a></div><button className="v2-button secondary" onClick={signOut} disabled={busy}><Icon name="logout"/>{t("Çıkış yap","Sign out")}</button></section>}
      </>}
      <footer className={styles.footer}>UNDEFINED ATHLETICS <span>{t("ANTRENMAN · BESLENME · GELİŞİM","TRAINING · NUTRITION · PROGRESS")}</span></footer>
    </main>
    <CommandCore coach={coach} unreadCount={stats.unread + unreadAlerts} onSelect={commandNavigate}/>
    <nav className={styles.bottomNav} aria-label={t("Mobil hızlı menü","Mobile quick menu")}>
      {(coach ? ["overview","athletes","training","messages"] as Tab[] : ["overview","training","nutrition","formcheck"] as Tab[]).map((id,index)=>
        <button key={id} type="button" onClick={()=>navigate(id)}
          aria-current={tab===id?"page":undefined}
          className={[tab===id?styles.active:"",index===2?styles.afterCore:""].filter(Boolean).join(" ")}>
          <Icon name={icons[id]} width={21} height={21}/>
          <span>{id==="overview"?t("Bugün","Today"):id==="athletes"?t("Sporcular","Athletes"):id==="training"?(coach?t("Programlar","Programs"):t("Antrenman","Workouts")):id==="nutrition"?t("Öğünler","Meals"):id==="formcheck"?"Form Check":t("Mesajlar","Messages")}</span>
          {id==="messages"&&stats.unread>0&&<b className={styles.mobileUnread}>{stats.unread>99?"99+":stats.unread}</b>}
        </button>
      )}
    </nav>
  </div>;
}

function Stat({ icon, label, value, detail }: { icon: IconName; label: string; value: string | number; detail: string }) {
  return <div className={styles.statCard}><div><span>{label}</span><Icon name={icon}/></div><strong>{value}</strong><small>{detail}</small></div>;
}
function Empty({ title, text, action, onClick }: { title: string; text: string; action: string; onClick: () => void }) {
  return <div className="v2-empty"><h3>{title}</h3><p>{text}</p><button className="v2-button" onClick={onClick}>{action}</button></div>;
}

