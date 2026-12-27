"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { displayName, localDate, type CoachingPlan, type Profile } from "@/lib/coaching/types";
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
import type { CommandTab, GameDestination } from "./command-core";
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
import SupplementPlan from "./supplement-plan";
import { RecipeLibrary } from "./recipes-web";
import styles from "./workspace.module.css";

type Tab = "library3d" | "overview" | "athletes" | "training" | "nutrition" | "formcheck" | "progress" | "game" | "messages" | "notifications" | "coaching" | "pricing" | "appointments" | "shop" | "supplements" | "recipes" | "profile";
type Stats = { pending: number; sessions: number; weight: number | null; unread: number; activePlan: string | null };
const labels: Record<Tab, string> = { library3d: "Hareket Kütüphanesi", overview: "Genel bakış", athletes: "Sporcularım", training: "Antrenman", nutrition: "Beslenme", formcheck: "Form Check", progress: "Gelişim", game: "Oyun", messages: "Mesajlar", notifications: "Bildirimler", coaching: "Uzaktan Eğitim", pricing: "Fiyat Yönetimi", appointments: "PT Randevuları", shop: "Alışveriş", supplements: "Supplement Planı", recipes: "Tarifler", profile: "Profil" };
const pageTitles: Record<Tab, string> = { library3d: "3D Hareket Kütüphanesi", overview: "Genel bakış", athletes: "Sporcularım", training: "Antrenman stüdyosu", nutrition: "Beslenme stüdyosu", formcheck: "Form Check Gönder", progress: "Form & gelişim", game: "Undefined Arena", messages: "Mesajlar", notifications: "Bildirim merkezi", coaching: "Online Koçluk Paketleri", pricing: "Paket ve Ders Fiyatları", appointments: "Yüz Yüze PT Randevuları", shop: "Supplement Store", supplements: "Supplement Planı", recipes: "Tarif kütüphanesi", profile: "Profilim" };
const icons: Record<Tab, IconName> = { library3d: "training", overview: "home", athletes: "people", training: "training", nutrition: "nutrition", formcheck: "camera", progress: "progress", game: "trophy", messages: "message", notifications: "bell", coaching: "training", pricing: "training", appointments: "calendar", shop: "shopping-bag", supplements: "nutrition", recipes: "nutrition", profile: "profile" };

export default function Workspace({ initialProfile, nativeMobile = false }: { initialProfile: Profile; nativeMobile?: boolean }) {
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
    if ((!coach && (next === "athletes" || next === "pricing")) || (nativeMobile && ["coaching","pricing","shop","supplements","recipes"].includes(next))) next = "overview";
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
      if (nativeMobile && ["coaching","pricing","shop","supplements","recipes"].includes(next)) { window.history.replaceState({}, "", "#overview"); setTab("overview"); return; }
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
    ? ["overview", "athletes", "formcheck", "messages"]
    : ["overview", "training", "nutrition", "progress"];
  const secondaryNav: Tab[] = (coach
    ? ["training", "nutrition", "recipes", "supplements", "library3d", "progress", "appointments", "pricing", "shop", "game", "notifications", "profile"]
    : ["recipes", "supplements", "formcheck", "messages", "library3d", "appointments", "coaching", "shop", "game", "notifications", "profile"] as Tab[]).filter(id => !nativeMobile || !["coaching","pricing","shop","supplements","recipes"].includes(id)) as Tab[];
  const moreActive = secondaryNav.includes(tab);
  useEffect(() => {
    if (!showMoreNavigation) return;
    const handle = (event: KeyboardEvent) => { if (event.key === "Escape") setShowMoreNavigation(false); };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [showMoreNavigation]);
  const primaryLabel = (id: Tab) => id === "overview" ? (coach ? "Ana sayfa" : "Bugün") : id === "athletes" ? "Sporcularım" : id === "formcheck" ? (coach ? "Formlar" : "Form Check") : id === "nutrition" ? "Beslenme" : labels[id];
  const athlete = contacts.find(p => p.id === selectedAthlete);
  const activeTraining = training.filter(p => p.is_active);
  const availableTraining = training.filter(p => p.is_active || p.id === stats.activePlan);
  const currentPlan = availableTraining.find(p => p.id === selectedPlan) || availableTraining[0];
  const todayLabel = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "Europe/Istanbul" }).format(new Date());
  const name = displayName(profile).split(" ")[0];
  const setUnread = useCallback((unread: number) => setStats(s => ({ ...s, unread })), []);
  const changedProfile = (next: Profile) => {
    if (next.id === profile.id) setProfile(next);
    else setContacts(list => list.map(p => p.id === next.id ? next : p));
  };

  return <div className={`${styles.workspace} ${coach ? styles.coach : styles.athlete}`}>
    <a className={styles.skip} href="#workspace-content">İçeriğe geç</a>
    <aside className={styles.sidebar}>
      <div className={styles.brand}>UNDEFINED<span>.</span><small>{coach ? "COACH STUDIO" : "ATHLETE CLUB"}</small></div>
      <div className={styles.navCaption}>{coach ? "ÇALIŞMA ALANIN" : "SENİN ALANIN"}</div>
      <nav className={styles.nav} aria-label="Ana menü">
        {primaryNav.map(id => <button type="button" key={id} className={tab === id ? styles.active : ""} aria-current={tab === id ? "page" : undefined} onClick={() => navigate(id)}><Icon name={icons[id]}/><span>{primaryLabel(id)}</span>{id === "messages" && stats.unread > 0 && <b className={styles.badge}>{stats.unread}</b>}{id === "formcheck" && stats.pending > 0 && <b className={styles.badge}>{stats.pending}</b>}</button>)}
        <div className={styles.navDivider} aria-hidden="true" />
        <button type="button" className={moreActive ? styles.moreActive : ""} aria-expanded={showMoreNavigation} aria-controls="ua-secondary-nav" onClick={() => setShowMoreNavigation(value => !value)}><Icon name="plus"/><span>Diğer özellikler</span><span className={styles.moreChevron} aria-hidden="true">{showMoreNavigation ? "−" : "+"}</span></button>
        {showMoreNavigation && <div id="ua-secondary-nav" className={styles.secondaryNav}>
          {secondaryNav.map(id => <button type="button" key={id} className={tab === id ? styles.active : ""} aria-current={tab === id ? "page" : undefined} onClick={() => navigate(id)}><Icon name={icons[id]}/><span>{labels[id]}</span>{id === "notifications" && unreadAlerts > 0 && <b className={styles.badge}>{unreadAlerts}</b>}</button>)}
        </div>}
      </nav>
      <div className={styles.sidebarFoot}><div className={styles.avatar}>{displayName(profile).slice(0, 2).toLocaleUpperCase("tr-TR")}</div><div><strong>{displayName(profile)}</strong><small>{coach ? "Koç hesabı" : "Sporcu hesabı"}</small></div><button type="button" title="Çıkış yap" aria-label="Çıkış yap" disabled={busy} onClick={signOut}><Icon name="logout"/></button></div>
    </aside>
    <main className={styles.main} id="workspace-content" aria-busy={!ready && syncing} aria-live="off">
      <header className={styles.topbar}><div><span className={styles.mobileBrand}>UNDEFINED<span>.</span></span><span className={styles.breadcrumb}>{coach ? "Koç stüdyosu" : "Sporcu alanı"}<span>/</span><b>{tab === "overview" && !coach ? "Bugün" : labels[tab]}</b></span></div><div className={styles.headerActions}><button type="button" aria-label="Paneli yenile" title="Yenile" onClick={refresh} disabled={syncing}><Icon name="refresh"/></button><button type="button" aria-label={`Bildirimler${unreadAlerts ? `, ${unreadAlerts} okunmamış` : ""}`} onClick={() => navigate("notifications")}><Icon name="bell"/>{unreadAlerts > 0 && <b className={styles.badge}>{unreadAlerts}</b>}</button><button type="button" aria-label={`Mesajlar${stats.unread ? `, ${stats.unread} okunmamış` : ""}`} onClick={() => navigate("messages")}><Icon name="message"/>{stats.unread > 0 && <b className={styles.badge}>{stats.unread}</b>}</button><button type="button" aria-label="Profilimi aç" className={styles.avatar} onClick={() => navigate("profile")}>{name.slice(0, 1).toLocaleUpperCase("tr-TR")}</button></div></header>
      <section className={styles.pageHeading} aria-live="polite" aria-atomic="true"><div><p className={styles.eyebrow}>{coach ? "UNDEFINED · COACHING STUDIO" : "UNDEFINED · ATHLETE CLUB"}</p><h1>{tab === "overview" ? `Merhaba, ${name}` : !coach && tab === "training" ? "Antrenmanım" : !coach && tab === "nutrition" ? "Beslenmem" : coach && tab === "formcheck" ? "Form kontrolleri" : pageTitles[tab]}</h1><p>{tab === "overview" ? coach ? "Bugünün planı, sporcuların ve gelişimlerinin tamamı burada." : "Planına odaklan. Her setini, her adımını kaydet." : tab === "library3d" ? "680 hareketi erkek veya kadın modelle, farklı açılardan incele." : tab === "athletes" ? "Sporcularını tanı, programlarını ve gelişimlerini yönet." : tab === "training" ? coach ? "Her sporcuya özel, net ve takip edilebilir antrenmanlar." : "Hedeflerini gör; kaldırdığın ağırlığı ve tekrarını kendin kaydet." : tab === "nutrition" ? "Öğünlerin, porsiyonların ve günlük beslenme takibin." : tab === "formcheck" ? coach ? "Sporcularının haftalık formlarını değerlendir." : "Haftalık formunu tek ekrandan koçuna gönder." : tab === "progress" ? "Ölçümler, haftalık değerlendirmeler ve değişimin." : tab === "game" ? "Antrenman ve öğün kayıtlarını puana çevir, haftalık hedefini tamamla." : tab === "messages" ? coach ? "Sporcularınla iletişimde kal." : "Koçunla mesajlaş ve sorularını paylaş." : tab === "coaching" ? "Hedefine uygun koçluk paketlerini keşfet." : tab === "pricing" ? "Koçluk paketlerinin ve ders ücretlerinin tamamını buradan yönet." : tab === "appointments" ? "PT seanslarını planla, talepleri yönet ve onayları takip et." : tab === "notifications" ? "Sana özel bildirimleri ve hatırlatıcılarını yönet." : tab === "recipes" ? "Pratik tarifler, porsiyonlar ve tahmini besin değerleri." : tab === "supplements" ? "Kişiye özel supplement planı ve günlük kullanım takibi." : tab === "shop" ? "Supplement ürünlerini ve indirim kodunu keşfet." : "Profil bilgilerini buradan güncelleyebilirsin."}</p></div><span className={styles.date}><Icon name="calendar" width={17} height={17}/>{todayLabel}</span></section>
      {error && <div className="v2-error" role="alert">{error} <button className="v2-button secondary" onClick={refresh}>Tekrar dene</button></div>}
      {!ready && <div className="v2-empty" role="status">{syncing ? "Çalışma alanın yükleniyor…" : "Verileri almak için tekrar dene."}</div>}
      {ready && <>
        <section hidden={tab !== "overview"} aria-label={coach ? "Koç özeti" : "Bugünkü özet"}>

          {!coach && isSunday && <section className={styles.formCheckShortcut} aria-label="Form Check hızlı erişim">
            <div className={styles.formCheckShortcutIcon}><Icon name="camera" width={28} height={28}/></div>
            <div className={styles.formCheckShortcutText}><span className={styles.eyebrow}>HAFTALIK FORM KONTROLÜ</span><h2>Form Check zamanı.</h2><p>Fotoğraflarını, kilonu ve haftalık durumunu koçuna kolayca gönder.</p></div>
            <button type="button" className={styles.formCheckShortcutButton} onClick={() => navigate("formcheck")}>Form Check Gönder <span aria-hidden="true">→</span></button>
          </section>}
          {coach && <nav className={styles.coachPrimaryActions} aria-label="Koç hızlı erişim">
            <button type="button" onClick={() => navigate("athletes")}><Icon name="people" width={21} height={21}/><span>Öğrenciler</span></button>
            <button type="button" onClick={() => navigate("training")}><Icon name="training" width={21} height={21}/><span>Program hazırla</span></button>
            <button type="button" onClick={() => navigate("formcheck")}><Icon name="camera" width={21} height={21}/><span>Form kontrolleri</span>{stats.pending > 0 && <small>{stats.pending} bekliyor</small>}</button>
            <button type="button" onClick={() => navigate("messages")}><Icon name="message" width={21} height={21}/><span>Mesajlar</span>{stats.unread > 0 && <small>{stats.unread} yeni</small>}</button>
          </nav>}
          {!coach && <nav className={styles.athleteQuickNav} aria-label="Bugünkü hızlı işlemler">
            <button type="button" onClick={() => navigate("training")}><Icon name="training" width={19} height={19}/><span>Antrenmanım</span></button>
            <button type="button" onClick={() => navigate("nutrition")}><Icon name="nutrition" width={19} height={19}/><span>Öğünlerim</span></button>
            <button type="button" onClick={() => navigate("progress")}><Icon name="progress" width={19} height={19}/><span>Gelişimim</span></button>
          </nav>}
          {!coach && <DailyMission athleteId={profile.id} profile={profile} onNavigate={navigate}/> }
          {coach && <div className={styles.managementSections} aria-label="Öğrenci takibi"><details className={styles.coachAccordion}><summary><strong>Bekleyen formlar ve koç özeti</strong><span>{stats.pending ? stats.pending+" bekliyor" : "Görüntüle"}</span></summary><div className={styles.coachAccordionBody}><CoachCommandCenter coachId={profile.id} athletes={contacts} nutritionPlans={nutrition} onAthlete={setSelectedAthlete} onTab={navigate} onOpenCheckin={(athleteId, checkinId) => { setSelectedAthlete(athleteId); setFocusedCheckinId(checkinId); navigate("formcheck"); }}/></div></details><CoachTodayTracker athletes={contacts} nutritionPlans={nutrition} onSelect={(id) => { setSelectedAthlete(id); navigate("progress"); }}/></div>}
          {!nativeMobile && <section className="v2-card" aria-label="Supplement planı kısa yol" style={{marginBottom:16}}><div className="v2-section-heading"><div><h2>{coach?"Supplement planları":"Supplementlerim"}</h2><p className="sub">{coach?"Sporcularına özel kullanım planı hazırla.":"Bugünkü planını ve kullanım durumunu gör."}</p></div><button type="button" className="v2-button secondary" onClick={()=>navigate("supplements")}>Planı aç</button></div></section>}
          <details className={styles.coachAccordion}><summary><strong>Duyurular</strong><span>Görüntüle</span></summary><div className={styles.coachAccordionBody}><AnnouncementBoard isCoach={coach}/></div></details>
          <details className={styles.coachAccordion} ><summary><strong>{coach ? "Takım istatistikleri" : "İlerleme ve istatistikler"}</strong><span>Detayları göster</span></summary><div className={styles.coachAccordionBody}>
          <div className={styles.stats}>
            <Stat icon={coach ? "people" : "training"} label={coach ? "Sporcuların" : "Antrenman planın"} value={coach ? contacts.length : activeTraining.length} detail={coach ? "Birlikte gelişiyoruz" : stats.activePlan ? "Antrenmanın devam ediyor" : "Sana özel planlar"}/>
            <Stat icon={coach ? "training" : "nutrition"} label={coach ? "Aktif programlar" : "Beslenme planın"} value={coach ? activeTraining.length : nutrition.filter(p => p.is_active).length} detail={coach ? "Sporcularına atanan" : "Günlük öğün planların"}/>
            <Stat icon="progress" label={coach ? "Bekleyen check-in" : "Son kilo kaydın"} value={coach ? stats.pending : stats.weight === null ? "—" : `${stats.weight} kg`} detail={coach ? "Değerlendirmeni bekliyor" : "Gelişim alanından kaydet"}/>
          </div>
          <div className={styles.overviewGrid}><div className={styles.focusCard}><div className={styles.focusIcon}><Icon name="training" width={40} height={40}/></div><span className={styles.eyebrow}>{coach ? "PROGRAM STÜDYOSU" : stats.activePlan ? "KALDIĞIN YERDEN" : "BUGÜNKÜ ODAĞIN"}</span><h2>{coach ? "Her sporcuya özel." : currentPlan?.title || "Yeni bir başlangıç."}</h2><p>{coach ? "Antrenman ve beslenme programlarını oluştur, sporcularına ata, sonuçlarını birlikte takip et." : currentPlan ? "Koçunun hedefleri yanında. Gerçek ağırlık ve tekrarlarını her setin sonunda kaydet." : "Koçun program atadığında burada göreceksin. Bu sırada profilini ve başlangıç ölçümlerini tamamlayabilirsin."}</p><div className={styles.heroActions}><button className="v2-button" onClick={() => navigate(coach || currentPlan ? "training" : "profile")}><Icon name={coach ? "plus" : "training"}/>{coach ? "Antrenman yaz" : stats.activePlan ? "Antrenmana devam et" : currentPlan ? "Programımı aç" : "Profilimi tamamla"}</button><button className="v2-button secondary" onClick={() => navigate("nutrition")}><Icon name="nutrition"/>{coach ? "Beslenme yaz" : "Öğünlerim"}</button></div></div><div className={styles.weekCard}><span className={styles.eyebrow}>SON 7 GÜN</span><h2>Antrenman ritmi</h2><div className={styles.largeNumber}>{stats.sessions}<span>tamamlanan antrenman</span></div><p>{coach ? "Sporcularının tamamladığı antrenmanları gelişim alanında inceleyebilirsin." : "Her tamamlanan antrenman, gelişim geçmişine kaydedilir."}</p><button className="v2-button secondary" onClick={() => navigate("progress")}>Gelişimi incele</button></div></div>
          </div></details>
          {coach ? <details className={styles.coachAccordion}><summary><strong>Öğrenci listesi</strong><span>Son eklenenleri göster</span></summary><div className={styles.coachAccordionBody}><section className="v2-card"><div className="v2-section-heading"><h2>Sporcularına bir bakış</h2><button className="v2-button secondary" onClick={() => navigate("athletes")}>Tüm sporcular</button></div>{contacts.length ? <div className={styles.quickList}>{contacts.slice(0, 5).map(person => <button key={person.id} onClick={() => { setSelectedAthlete(person.id); navigate("progress"); }}><span className={styles.avatar}>{displayName(person).slice(0, 2).toLocaleUpperCase("tr-TR")}</span><span><strong>{displayName(person)}</strong><small>{person.goal || person.email}</small></span><span className={styles.pill}>{training.filter(p => p.athlete_id === person.id && p.is_active).length} program</span></button>)}</div> : <Empty title="İlk sporcunu ekle" text="Güvenli davet bağlantını paylaş; öğrenci kendi hesabından onaylasın." action="Sporcu ekle" onClick={() => navigate("athletes")}/>}</section></div></details> : null }
        </section>
        {!nativeMobile && !coach && visited.includes("coaching") && <section hidden={tab !== "coaching"}><AthleteOnlineCoaching athleteId={profile.id} isLinked={contacts.length > 0}/></section>}
        {!nativeMobile && coach && visited.includes("pricing") && <section hidden={tab !== "pricing"} aria-label="Fiyat yönetimi"><CoachPackagePrices/></section>}
        {coach && visited.includes("athletes") && <section hidden={tab !== "athletes"}>
          <div className={styles.toolbar}><label className={styles.search}><Icon name="search"/><input placeholder="İsim veya e-posta ile ara" aria-label="Sporcu ara" value={search} onChange={e => setSearch(e.target.value)}/></label><span className={styles.pill}>Öğrenci onaylı davet</span></div>

          <div className={styles.athleteGrid}>{contacts.filter(p => `${p.full_name ?? ""} ${p.email ?? ""}`.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))).map(person => <article className={styles.athleteCard} key={person.id}><div className={styles.personHeader}><div className={styles.avatar}>{displayName(person).slice(0, 2).toLocaleUpperCase("tr-TR")}</div><span className={styles.pill}>{person.status === "inactive" ? "Duraklatıldı" : "Aktif"}</span></div><h2>{displayName(person)}</h2><p>{person.email}</p><div className={styles.personGoal}>{person.goal || "Hedef henüz eklenmedi"}</div><div className={styles.personStats}><span><b>{training.filter(p => p.athlete_id === person.id && p.is_active).length}</b> Antrenman</span><span><b>{nutrition.filter(p => p.athlete_id === person.id && p.is_active).length}</b> Beslenme</span></div><div className={styles.cardActions}><button className="v2-button" onClick={() => { setSelectedAthlete(person.id); navigate("training"); }}>Program yaz</button><button className="v2-button secondary" onClick={() => { setSelectedAthlete(person.id); navigate("progress"); }}>Profili aç</button>{!nativeMobile&&<button className="v2-button secondary" onClick={() => { setSelectedAthlete(person.id); navigate("supplements"); }}>Supplement planı</button>}</div></article>)}</div>
          {!contacts.length && <div className="v2-empty">Henüz sporcu eklenmedi.</div>}
          <div className={styles.managementSections} aria-label="Öğrenci yönetimi">
            <h2>Öğrenci yönetimi</h2>
            <details className={styles.coachAccordion} name="ua-student-management"><summary><strong>Öğrenci daveti</strong><span>Davet oluştur</span></summary><div className={styles.coachAccordionBody}><CoachInvite/></div></details>
            <details className={styles.coachAccordion} name="ua-student-management"><summary><strong>Koç davetleri</strong><span>Yetkiler</span></summary><div className={styles.coachAccordionBody}><OwnerCoachInvites/></div></details>
            {!nativeMobile && <details className={styles.coachAccordion} name="ua-student-management"><summary><strong>Üyelik ve paketler</strong><span>Üyelik yönetimi</span></summary><div className={styles.coachAccordionBody}><StudentCoachingAdmin/></div></details>}
            <details className={styles.coachAccordion} name="ua-student-management"><summary><strong>Süresiz üyelik</strong><span>Öğrenci seç</span></summary><div className={styles.coachAccordionBody}><ManualCoachingAccess coachId={profile.id} athletes={contacts}/></div></details>
            <details className={styles.coachAccordion} name="ua-student-management"><summary><strong>Sporcu aktivitesi</strong><span>Günlük takip</span></summary><div className={styles.coachAccordionBody}><AthleteActivity athletes={contacts} plans={nutrition}/></div></details>
            <details className={styles.coachAccordion} name="ua-student-management"><summary><strong>Günlük motivasyon</strong><span>Mesaj planla</span></summary><div className={styles.coachAccordionBody}><DailyMotivation/></div></details>
          </div>
          {!!contacts.length && !contacts.some(p => `${p.full_name ?? ""} ${p.email ?? ""}`.toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))) && <div className="v2-empty">Aramana uygun sporcu bulunamadı.</div>}
        </section>}
        {coach && (visited.includes("training") || visited.includes("nutrition")) && <section hidden={tab !== "training" && tab !== "nutrition"}><CoachPrograms coachId={profile.id} athletes={contacts} initialAthleteId={selectedAthlete} initialKind={tab === "nutrition" ? "nutrition" : "training"} onChange={refresh}/></section>}
        {!coach && visited.includes("training") && <section hidden={tab !== "training"}>{availableTraining.length > 1 && <label className="v2-field">Program seç<select className="v2-input" value={currentPlan?.id ?? ""} onChange={e => setSelectedPlan(e.target.value)}>{availableTraining.map(p => <option key={p.id} value={p.id}>{p.title}{p.is_active ? "" : " · devam eden seans"}</option>)}</select></label>}{currentPlan ? <WorkoutPanel athleteId={profile.id} plan={currentPlan} onChange={refresh}/> : <div className="v2-empty"><h3>Programın hazırlanıyor</h3><p>Koçun program atadığında burada görüntülenecek. Bu sırada profilini ve başlangıç ölçümlerini tamamlayabilirsin.</p><button type="button" className="v2-button secondary" onClick={() => navigate("progress")}>Ölçümlerime git</button></div>}</section>}
        {!coach && visited.includes("nutrition") && <section hidden={tab !== "nutrition"}>{nutrition.some(p => p.is_active) ? <AthleteNutrition athleteId={profile.id} plans={nutrition.filter(p => p.is_active)} onChange={refresh}/> : <div className="v2-empty"><h3>Beslenme programın hazırlanıyor</h3><p>Koçun planını atadığında öğünlerini burada tek dokunuşla takip edebileceksin.</p><button type="button" className="v2-button secondary" onClick={() => navigate("messages")}>Koçuma mesaj gönder</button></div>}</section>}
        {(visited.includes("progress") || visited.includes("formcheck")) && <section hidden={tab !== "progress" && tab !== "formcheck"}>{coach && <label className="v2-field">Sporcu seç<select className="v2-input" value={selectedAthlete} onChange={e => setSelectedAthlete(e.target.value)}>{contacts.map(p => <option key={p.id} value={p.id}>{displayName(p)}</option>)}</select></label>}{coach && !athlete ? <div className="v2-empty">Gelişimini incelemek için önce bir sporcu ekle.</div> : <><ProgressPanel key={`${coach ? selectedAthlete : profile.id}:${tab === "formcheck" ? "checkins" : "measurements"}`} athleteId={coach ? selectedAthlete : profile.id} viewerId={profile.id} coachId={coach ? profile.id : contacts[0]?.id} initialTab={tab === "formcheck" ? "checkins" : "measurements"} focusCheckinId={tab === "formcheck" ? focusedCheckinId : null}/>{tab !== "formcheck" && <details className={styles.coachAccordion}><summary><strong>Kişisel rekorlar</strong><span>Görüntüle</span></summary><div className={styles.coachAccordionBody}><PersonalRecords key={`records-${coach ? selectedAthlete : profile.id}`} athleteId={coach ? selectedAthlete : profile.id} coachId={coach ? profile.id : undefined}/></div></details>} {tab !== "formcheck" && <details className={styles.coachAccordion}><summary><strong>Antrenman geçmişi</strong><span>Görüntüle</span></summary><div className={styles.coachAccordionBody}><WorkoutHistory key={`history-${coach ? selectedAthlete : profile.id}`} athleteId={coach ? selectedAthlete : profile.id}/></div></details>}{coach && athlete && <details key={`${athlete.id}:${tab}:profile`} className={`${styles.coachAccordion} ${styles.profileFold}`} open={tab !== "formcheck" ? true : undefined}><summary><strong>Sporcu profili</strong><span>Bilgiler ve hedefler</span></summary><div className={styles.coachAccordionBody}><ProfilePanel key={athlete.id} profile={athlete} viewerId={profile.id} canManage onChange={changedProfile}/></div></details>}</>}</section>}
        {visited.includes("game") && <section hidden={tab !== "game"}><GamePanel key={coach ? `coach-${profile.id}` : profile.id} athleteId={profile.id} coach={coach} athletes={contacts} active={tab==="game"} focusSection={gameDestination}/></section>}
        {tab === "library3d" && <section><Exercise3DLibrary/></section>}
        {!nativeMobile && tab === "recipes" && <section><RecipeLibrary userId={profile.id}/></section>}
        {!nativeMobile && visited.includes("supplements") && <section hidden={tab !== "supplements"}><SupplementPlan profile={profile} athletes={contacts} selectedAthlete={selectedAthlete} onSelectAthlete={setSelectedAthlete} active={tab==="supplements"}/></section>}
        {!nativeMobile && visited.includes("shop") && <section hidden={tab !== "shop"}><SupplementStore/></section>}
        {visited.includes("appointments") && <section hidden={tab !== "appointments"}><PTAppointments userId={profile.id} coach={coach} contacts={contacts} active={tab === "appointments"}/></section>}
        {visited.includes("messages") && <section hidden={tab !== "messages"}><MessagesPanel active={tab === "messages"} userId={profile.id} contacts={contacts} onUnreadChange={setUnread}/></section>}
        <section hidden={tab !== "notifications"}><NotificationsCenter userId={profile.id} isCoach={coach} onNavigate={navigate} onUnreadChange={setUnreadAlerts}/></section>
        {visited.includes("profile") && <section hidden={tab !== "profile"}><ProfilePanel profile={profile} viewerId={profile.id} onChange={changedProfile}/><div className="v2-card" style={{display:"grid",gap:10}}><a className="v2-button secondary" href="/privacy">Gizlilik ve kişisel veriler</a><a className="v2-button secondary" href="/account-deletion">Hesap silme talebi</a></div><button className="v2-button secondary" onClick={signOut} disabled={busy}><Icon name="logout"/>Çıkış yap</button></section>}
      </>}
      <footer className={styles.footer}>UNDEFINED ATHLETICS <span>ANTRENMAN · BESLENME · GELİŞİM</span></footer>
    </main>
    {showMoreNavigation && <section className={styles.mobileMorePanel} id="ua-mobile-more" aria-label="Diğer özellikler">
      <div className={styles.mobileMoreHeading}><strong>Diğer özellikler</strong><button type="button" onClick={() => setShowMoreNavigation(false)} aria-label="Menüyü kapat">Kapat</button></div>
      <nav aria-label="Diğer sayfalar" className={styles.mobileMoreGrid}>
        {secondaryNav.map(id => <button type="button" key={id} onClick={() => navigate(id)} aria-current={tab === id ? "page" : undefined}><Icon name={icons[id]} width={20} height={20}/><span>{labels[id]}</span>{id === "messages" && stats.unread > 0 && <small>{stats.unread}</small>}{id === "notifications" && unreadAlerts > 0 && <small>{unreadAlerts}</small>}</button>)}
      </nav>
      <div className={styles.mobileMoreGrid} aria-label="Oyun hızlı erişim">
        {(!coach ? [["Karakter","character"],["Envanter","inventory"],["Başarımlar","achievements"],["Boss Arena","boss"]] : [["Boss Arena","boss"]]).map(([label,destination]) => <button type="button" key={destination} onClick={() => commandNavigate("game",destination as GameDestination)}><Icon name="trophy" width={20} height={20}/><span>{label}</span></button>)}
      </div>
    </section>}
    <nav className={styles.bottomNav} aria-label="Mobil hızlı menü">
      {primaryNav.map(id =>
        <button key={id} type="button" onClick={()=>navigate(id)}
          aria-current={tab===id?"page":undefined}
          className={tab===id?styles.active:""}>
          <Icon name={icons[id]} width={21} height={21}/>
          <span>{primaryLabel(id)}</span>
          {id==="messages"&&stats.unread>0&&<b className={styles.mobileUnread}>{stats.unread>99?"99+":stats.unread}</b>}
          {id==="formcheck"&&stats.pending>0&&<b className={styles.mobileUnread}>{stats.pending>99?"99+":stats.pending}</b>}
        </button>
      )}
      <button type="button" className={showMoreNavigation||moreActive?styles.active:""} aria-expanded={showMoreNavigation} aria-controls="ua-mobile-more" onClick={() => setShowMoreNavigation(v => !v)}>
        <Icon name="plus" width={21} height={21}/><span>Diğer</span>
      </button>
    </nav>
  </div>;
}

function Stat({ icon, label, value, detail }: { icon: IconName; label: string; value: string | number; detail: string }) {
  return <div className={styles.statCard}><div><span>{label}</span><Icon name={icon}/></div><strong>{value}</strong><small>{detail}</small></div>;
}
function Empty({ title, text, action, onClick }: { title: string; text: string; action: string; onClick: () => void }) {
  return <div className="v2-empty"><h3>{title}</h3><p>{text}</p><button className="v2-button" onClick={onClick}>{action}</button></div>;
}
