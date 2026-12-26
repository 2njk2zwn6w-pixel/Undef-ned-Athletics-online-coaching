"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { packageExpiryReminder } from "@/lib/coaching/package-reminder";

type Tier = "month1" | "month3" | "month6" | "month12";
type Level = "standard" | "advanced";
type Application = { id: string; plan_code: Tier; coaching_level: Level; amount_try: number; status: "pending" | "approved" | "rejected"; created_at: string };
type Enrollment = { plan_code: Tier; coaching_level: Level; started_at: string; ends_at: string };
type Catalog = { coach_id: string; coach_name: string; prices: { plan_code: Tier; coaching_level: Level; amount_try: number }[] };
type QueueItem = Application & { athlete_id: string; coach_id: string; applicant_name: string; whatsapp_phone: string; duration_months: number; training_experience: string; goal: string; email: string | null; current_plan: string | null; current_ends_at: string | null };
const packages: { code: Tier; title: string; months: number; standardPrice: number; advancedPrice: number; note: string }[] = [
  { code: "month1", title: "1 AY", months: 1, standardPrice: 3000, advancedPrice: 4500, note: "İlk adımı at, hedefini ve ritmini belirle." },
  { code: "month3", title: "3 AY", months: 3, standardPrice: 8500, advancedPrice: 12000, note: "Disiplinli dönüşüm için en çok önerilen dönem." },
  { code: "month6", title: "6 AY", months: 6, standardPrice: 15000, advancedPrice: 22000, note: "Kalıcı gelişim için kapsamlı takip." },
  { code: "month12", title: "12 AY", months: 12, standardPrice: 25000, advancedPrice: 38000, note: "Uzun vadeli büyük dönüşüm yolculuğu." },
];
const priceFor = (catalog: Catalog | null, code: Tier, level: Level): number =>
  catalog?.prices.find(p => p.plan_code === code && p.coaching_level === level)?.amount_try ?? 0;
const normalFeatures = [
  "Kişiye özel antrenman ve beslenme planı",
  "Günlük kardiyo ve aktivite hedefleri",
  "Haftalık check-in ve gelişim takibi",
  "Kilo, ölçüm ve gelişim fotoğrafı kontrolü",
  "Uygulama içinden birebir mesajlaşma",
  "Egzersiz kütüphanesi ve Undefined Arena",
];
const advancedFeatures = [
  "Normal Koçluğun tüm özellikleri",
  "Öncelikli koç geri dönüşleri",
  "Haftalık antrenman ve beslenme revizyonu",
  "Detaylı form ve teknik video analizi",
  "Yarışma ve ileri düzey hedeflere özel takip",
];
const money = (amount: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(amount);
const day = (input: string) => new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" }).format(new Date(input));
const err = (x: unknown) => (x as { message?: string })?.message || (x instanceof Error ? x.message : "Bir hata oluştu.");

export function AthleteOnlineCoaching({ athleteId, isLinked }: { athleteId: string; isLinked: boolean }) {
 const ui=useUiLanguage();

  const [selected, setSelected] = useState<Tier>("month3");
  const [level, setLevel] = useState<Level>("standard");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [goal, setGoal] = useState("");
  const [experience, setExperience] = useState("beginner");
  const [requests, setRequests] = useState<Application[]>([]);
  const [indefinite, setIndefinite] = useState<Level | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const db = createClient();
    const [r, e, owner, p, manual] = await Promise.all([
      db.from("ua_student_coaching_requests").select("id,plan_code,coaching_level,amount_try,status,created_at").eq("athlete_id", athleteId).order("created_at", { ascending: false }).limit(10),
      db.from("ua_student_coaching_enrollments").select("plan_code,coaching_level,started_at,ends_at").eq("athlete_id", athleteId).maybeSingle(),
      db.rpc("ua_coach_price_catalog"),
      db.from("profiles").select("full_name,goal").eq("id", athleteId).maybeSingle(),
      db.from("ua_student_manual_coaching_access").select("coaching_level").eq("athlete_id", athleteId).eq("is_active", true).limit(2),
    ]);
    if (r.error || e.error || owner.error || p.error) throw new Error("Koçluk bilgilerin yüklenemedi.");
    setRequests((r.data ?? []) as Application[]);
    setEnrollment(e.data as Enrollment | null);
    const manualLevel = manual.error || manual.data?.length !== 1 ? null : manual.data[0].coaching_level;
    setIndefinite(manualLevel === "advanced" || manualLevel === "standard" ? manualLevel : null);
    const fresh = owner.data as Catalog;
    if (!fresh || !Array.isArray(fresh.prices) || fresh.prices.length !== 8) throw new Error("Koçun paket fiyatları alınamadı.");
    setCatalog(fresh);
    setName(old => old || p.data?.full_name || "");
    setGoal(old => old || p.data?.goal || "");
  }, [athleteId]);

  useEffect(() => {
    let mounted = true;
    load().catch(error => { if (mounted) setMessage(err(error)); }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || !catalog) return;
    setSending(true); setMessage("");
    try {
      const { error } = await createClient().rpc("ua_request_student_coaching_level", {
        p_plan: selected, p_level: level, p_name: name.trim(), p_phone: phone.trim(),
        p_experience: experience, p_goal: goal.trim(), p_coach: catalog.coach_id
      });
      if (error) throw error;
      await load();
      setMessage("Başvurun alındı! Koçumuz WhatsApp üzerinden IBAN ve ödeme bilgilerini paylaşacak. Para onaylanana kadar paket açılmaz.");
    } catch (error) { setMessage(err(error)); }
    finally { setSending(false); }
  }

  const pending = requests.find(r => r.status === "pending");
  const active = enrollment && new Date(enrollment.ends_at).getTime() > Date.now();
  const plan = packages.find(p => p.code === enrollment?.plan_code);
  const renewalReminder = enrollment && !indefinite ? packageExpiryReminder(enrollment.ends_at) : null;
  return <div style={{ display: "grid", gap: 20 }}>
    <section className="v2-card">
      <p style={{ color: "#d4b77c", letterSpacing: ".15em", fontWeight: 700, fontSize: 12 }}>UNDEFINED · ONLINE COACHING</p>
      <h2>{""+ui("Gerçek değişim, doğru planla başlar.")+""}</h2>
      <p className="v2-muted">{""+ui("Koçun:")+" "}<strong>{catalog?.coach_name ?? "Koç bilgisi yükleniyor…"}</strong>{""+ui(". Hedefine özel antrenman, beslenme ve birebir takip. Paketini seç, başvurunu bırak. Ödeme WhatsApp üzerinden IBAN ile gerçekleşir.")+""}</p>
      {indefinite && <p role="status"><strong>{""+ui("AKTİF")+" "}{indefinite === "advanced" ? ui("İLERİ SEVİYE") : ui("NORMAL")}{" "+ui("KOÇLUK · SÜRESİZ")+""}</strong><br/>{""+ui("Koçun ücretsiz tanımladı. Bitiş tarihi yok.")+""}</p>}
      {!indefinite && active && <div style={{ padding: 16, borderRadius: 14, background: "#d4b77c13", border: "1px solid #d4b77c40" }}>
        <strong style={{ color: "#e6d0a0" }}>{""+ui("AKTİF")+" "}{enrollment.coaching_level === "advanced" ? ui("İLERİ SEVİYE") : ui("NORMAL")}{" "+ui("KOÇLUK ·")+" "}{ui(plan?.title??"")}</strong><p className="v2-muted" style={{ marginBottom: 0 }}>{""+ui("Paket bitişi:")+" "}{day(enrollment.ends_at)}{""+ui(". Dilersen yeni paket alarak süreni uzatabilirsin.")+""}</p>
      </div>}
      {!indefinite && !active && enrollment && <p className="v2-muted">{""+ui("Eski koçluk paketin sona erdi. Kayıtların korunuyor; yeni paket talebi gönderebilirsin.")+""}</p>}
      {renewalReminder && <p role="status" className="v2-muted" style={{borderLeft:"3px solid #d4b77c",padding:"10px 12px",marginTop:12}}>{renewalReminder}{" "+ui("Ödeme yalnız koç onayından sonra geçerli olur.")+""}</p>}
      {pending && <p role="status" style={{ color: "#e6d0a0" }}>{""+ui("Ödeme bekleyen")+" "}{pending.coaching_level === "advanced" ? ui("İleri Seviye") : ui("Normal")} · {ui(packages.find(p => p.code === pending.plan_code)?.title??"")}{" "+ui("başvurun bulunuyor. Talebini aşağıdan güncelleyebilirsin.")+""}</p>}
      {!indefinite && isLinked && !enrollment && <p className="v2-muted">{""+ui("Mevcut öğrenci hesabın etkilenmez; bu bölüm yalnızca yeni uzaktan eğitim paketi başvuruları içindir.")+""}</p>}
    </section>
    <section className="v2-card" aria-label={ui("Uzaktan eğitim paketleri")}>
      <p style={{ color: "#d4b77c", fontSize: 12, fontWeight: 700, letterSpacing: ".12em" }}>UNDEFINED ATHLETICS · CHOOSE YOUR PATH</p>
      <h2>{""+ui("Koçluk seviyeni seç")+""}</h2>
      <p className="v2-muted">{""+ui("Her seviyede birebir planlama var. İleri Seviye, daha yoğun takip ve öncelikli iletişim isteyenler için.")+""}</p>
      <div role="group" aria-label={ui("Koçluk seviyesi")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(205px,1fr))", gap: 12, marginTop: 16 }}>
        {(["standard", "advanced"] as Level[]).map(value => <button
          key={value} type="button" onClick={() => setLevel(value)} aria-pressed={level === value}
          style={{ display: "grid", textAlign: "left", gap: 8, padding: 18, borderRadius: 16, color: "#f4f1e9",
            background: level === value ? "linear-gradient(130deg,#30271c,#1a1b20)" : "#15171b",
            border: level === value ? "2px solid #d4b77c" : "1px solid #ffffff2a" }}>
          <strong style={{ color: "#e3c48b", fontSize: 17 }}>{value === "advanced" ? ui("İLERİ SEVİYE") : ui("NORMAL")}</strong>
          <small style={{ color: "#b6bbc4", lineHeight: 1.5 }}>{value === "advanced" ? ui("Öncelikli iletişim, haftalık revizyon ve kapsamlı analiz.") : ui("Kişisel program, haftalık kontrol ve düzenli gelişim takibi.")}</small>
          <small style={{ color: "#e3c48b", fontWeight: 700 }}>{catalog ? `${money(priceFor(catalog,"month1",value))}${ui(" başlangıç")}` : ui("Fiyatlar yükleniyor…")}</small>
        </button>)}
      </div>
      <h2 style={{ marginTop: 24 }}>{""+ui("Süreni seç")+""}</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(205px,1fr))", gap: 12 }}>
        {packages.map(p => <button key={p.code} type="button" onClick={() => setSelected(p.code)} aria-pressed={selected === p.code}
          style={{ display: "flex", flexDirection: "column", textAlign: "left", borderRadius: 17,
            border: selected === p.code ? "2px solid #d4b77c" : "1px solid #ffffff22",
            background: selected === p.code ? "#d4b77c17" : "#15171b",
            padding: 18, color: "#f4f1e9", gap: 9 }}>
          <span style={{ color: "#d4b77c", fontSize: 12, fontWeight: 700, letterSpacing: ".08em" }}>{ui(p.title)}</span>
          <strong style={{ fontSize: 25 }}>{money(priceFor(catalog,p.code, level))}</strong>
          <small style={{ opacity: .75 }}>{money(Math.round(priceFor(catalog,p.code, level) / p.months))}{" "+ui("/ ay")+""}</small>
          <span style={{ fontSize: 13, opacity: .8 }}>{ui(p.note)}</span>
          {p.code === "month3" && <span style={{ color: "#d4b77c", fontSize: 12, fontWeight: 700 }}>{""+ui("EN ÇOK ÖNERİLEN")+""}</span>}
        </button>)}
      </div>
      <h3 style={{ marginTop: 24 }}>{level === "advanced" ? ui("İleri Seviye koçluğa dahil") : ui("Normal koçluğa dahil")}</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 9 }}>
        {(level === "advanced" ? advancedFeatures : normalFeatures).map(item => <div key={item}
          style={{ display: "flex", gap: 9, fontSize: 14, color: "#c9ccd3" }}>
          <span style={{ color: "#d4b77c" }} aria-hidden="true">✓</span>{item}
        </div>)}
      </div>
    </section>
    <section className="v2-card" aria-label={ui("Online koçluk başvurusu")}>
      <h2>{""+ui("Başvurunu tamamla")+""}</h2>
      <p className="v2-muted">{""+ui("Seçtiğin paket:")+" "}<strong>{level === "advanced" ? ui("İleri Seviye") : ui("Normal")} · {ui(packages.find(p => p.code === selected)?.title??"")} · {money(priceFor(catalog,selected, level))}</strong></p>
      <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
        <label className="v2-field">{""+ui("Ad soyad")+""}<input className="v2-input" required minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></label>
        <label className="v2-field">{""+ui("WhatsApp numaran (ülke koduyla)")+""}<input className="v2-input" type="tel" required placeholder="905xxxxxxxxx" autoComplete="tel" maxLength={22} value={phone} onChange={e => setPhone(e.target.value)} /></label>
        <label className="v2-field">{""+ui("Antrenman deneyimin")+""}<select className="v2-input" value={experience} onChange={e => setExperience(e.target.value)}>
          <option value="beginner">{""+ui("Yeni başlıyorum")+""}</option><option value="intermediate">{""+ui("Orta seviye")+""}</option><option value="advanced">{""+ui("İleri seviye")+""}</option>
        </select></label>
        <label className="v2-field">{""+ui("Hedefin")+""}<textarea className="v2-input" rows={3} required minLength={5} maxLength={500} placeholder={ui("Örn. kas kazanımı, yağ kaybı, yarışma hazırlığı…")} value={goal} onChange={e => setGoal(e.target.value)}/></label>
        <p className="v2-muted" style={{ fontSize: 13 }}>{""+ui("Başvuru bilgilerin, paket ve ödeme görüşmesi amacıyla koçun tarafından incelenir. Bu form ödeme almaz; üyelik ancak banka transferi koçun tarafından doğrulandıktan sonra açılır.")+""}</p>
        <button className="v2-button" type="submit" disabled={loading || sending || !catalog}>{sending ? ui("Gönderiliyor…") : pending ? ui("Başvurumu güncelle") : ui("Koçluk başvurusu gönder")}</button>
      </form>
      {message && <p role="status" style={{ marginTop: 12, color: "#e6d0a0" }}>{ui(message)}</p>}
    </section>
    {!!requests.length && <section className="v2-card"><h2>{""+ui("Başvuru geçmişim")+""}</h2>{requests.slice(0, 5).map(r => <div key={r.id} style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", borderTop: "1px solid #ffffff18", padding: "12px 0", gap: 8 }}><span>{r.coaching_level === "advanced" ? ui("İleri Seviye") : ui("Normal")} · {packages.find(p => p.code === r.plan_code)?.title} · {money(r.amount_try)}</span><span className="v2-muted">{r.status === "pending" ? ui("Ödeme bekleniyor") : r.status === "approved" ? ui("Onaylandı") : ui("Reddedildi")} · {day(r.created_at)}</span></div>)}</section>}
  </div>;
}

export function StudentCoachingAdmin() {
 const ui=useUiLanguage();

  const [coachAccess, setCoachAccess] = useState<boolean | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const reload = useCallback(async () => {
    const response = await createClient().rpc("ua_admin_student_coaching_queue");
    if (response.error) throw response.error;
    setQueue((response.data || []) as QueueItem[]);
  }, []);
  useEffect(() => {
    let mounted = true;
    async function checkOwnerAndLoad() {
      const { data: { user } } = await createClient().auth.getUser();
      const access = user ? await createClient().from("profiles").select("role,status").eq("id",user.id).maybeSingle() : { data: null, error: null };
      if (access.error) throw access.error;
      if (!mounted) return;
      const isCoach = access.data?.role === "coach" && access.data?.status === "active";
      setCoachAccess(isCoach);
      if (isCoach) await reload();
    }
    checkOwnerAndLoad()
      .catch(error => { if (mounted) setMessage(err(error)); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [reload]);
  async function review(item: QueueItem, approve: boolean) {
    if (busy) return;
    const prompt = approve
      ? `${item.applicant_name} için ${item.coaching_level === "advanced" ? "İleri Seviye" : "Normal"} ${item.duration_months} aylık ${money(item.amount_try)} ödemeyi BANKA HESABINDA doğruladın mı? Onaylamak öğrenciyi koçluk ekibine ekler.`
      : `${item.applicant_name} başvurusunu reddediyor musun?`;
    if (!window.confirm(prompt)) return;
    setBusy(item.id); setMessage("");
    try {
      const result = await createClient().rpc("ua_admin_review_student_coaching", { p_request: item.id, p_approve: approve });
      if (result.error) throw result.error;
      await reload();
      setMessage(approve ? "Ödeme onaylandı. Koçluk süresi ve öğrenci bağlantısı açıldı." : "Başvuru reddedildi.");
    } catch (error) { setMessage(err(error)); }
    finally { setBusy(null); }
  }
  if (coachAccess === false) return null;
  return <section className="v2-card" aria-label={ui("Uzaktan eğitim başvuru yönetimi")}>
    <p style={{ color: "#d4b77c", fontWeight: 700, letterSpacing: ".12em", fontSize: 12 }}>UNDEFINED · PERSONAL COACHING</p>
    <h2>{""+ui("Uzaktan eğitim başvuruları")+""}</h2>
    <p className="v2-muted">{""+ui("Yalnızca kendi koçluk paketlerine yapılan başvurular burada görünür. Ödeme banka hesabında doğrulandıktan sonra üyeliği onaylayabilirsin.")+""}</p>
    {loading ? <p className="v2-muted">{""+ui("Başvurular yükleniyor…")+""}</p> : !queue.some(x => x.status === "pending") && <p className="v2-muted">{""+ui("Şu anda bekleyen başvuru yok.")+""}</p>}
    {queue.filter(x => x.status === "pending").map(item => <article key={item.id} style={{ borderTop: "1px solid #ffffff22", padding: "18px 0", display: "grid", gap: 8 }}>
      <strong style={{ fontSize: 19 }}>{item.applicant_name}</strong>
      <p className="v2-muted">{item.email} · {item.coaching_level === "advanced" ? ui("İLERİ SEVİYE") : ui("NORMAL")} · {item.duration_months}{" "+ui("AY ·")+" "}{money(item.amount_try)}</p>
      <p className="v2-muted">{item.goal}{" "+ui("· Seviye:")+" "}{item.training_experience === "beginner" ? ui("Başlangıç") : item.training_experience === "intermediate" ? ui("Orta") : ui("İleri")}</p>
      <p className="v2-muted">{""+ui("Başvuru:")+" "}{day(item.created_at)} · WhatsApp: {item.whatsapp_phone}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <a className="v2-button secondary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${item.whatsapp_phone}?text=${encodeURIComponent(`Merhaba ${item.applicant_name}, Undefined Athletics ${item.coaching_level === "advanced" ? "İleri Seviye" : "Normal"} ${item.duration_months} aylık online koçluk başvurun için ödeme bilgilerini paylaşmak istiyorum.`)}`}>{""+ui("WhatsApp'tan yaz")+""}</a>
        <button className="v2-button" type="button" disabled={!!busy} onClick={() => review(item,true)}>{busy === item.id ? ui("İşleniyor…") : ui("Ödemeyi onayla")}</button>
        <button className="v2-button secondary" type="button" disabled={!!busy} onClick={() => review(item,false)}>{""+ui("Reddet")+""}</button>
      </div>
    </article>)}
    {message && <p role="status" style={{ color: "#e6d0a0" }}>{ui(message)}</p>}
  </section>;
}

