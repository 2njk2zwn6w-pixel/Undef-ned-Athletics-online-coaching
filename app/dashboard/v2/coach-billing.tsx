"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Tier = "starter" | "pro" | "elite";
type Subscription = { plan_code: string; student_limit: number; ends_at: string | null };
type Payment = { id: string; plan_code: Tier; amount_try: number; whatsapp_phone: string; status: string; created_at: string };
type QueueItem = Payment & { coach_id: string; full_name: string | null; email: string | null; current_plan: string | null; current_ends_at: string | null };
const packages: { code: Tier; name: string; price: number; seats: number }[] = [
  { code: "starter", name: "STARTER", price: 249, seats: 3 },
  { code: "pro", name: "PRO", price: 499, seats: 10 },
  { code: "elite", name: "ELITE", price: 899, seats: 25 },
];
const formatDate = (value: string) => new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeZone: "Europe/Istanbul" }).format(new Date(value));
const currency = (n: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);
function errorMessage(e: unknown) { return e instanceof Error ? e.message : (e as { message?: string })?.message || "İşlem başarısız oldu."; }

export function TrialEnrollment({ userId, onActivated }: { userId: string; onActivated: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function activate() {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const { error } = await createClient().rpc("ua_start_coach_trial");
      if (error) throw error;
      setMessage("Koç hesabın açıldı. Çalışma alanın yenileniyor…");
      onActivated();
    } catch (e) { setMessage(errorMessage(e)); }
    finally { setBusy(false); }
  }
  return <section className="v2-card" aria-label="Antrenörler için üç günlük deneme">
    <p style={{ color: "#d4b77c", fontWeight: 700, letterSpacing: ".12em", fontSize: 12 }}>UNDEFINED · FOR COACHES</p>
    <h2>Sen de koç olarak kullan.</h2>
    <p className="v2-muted">3 günlük ücretsiz deneme. İki öğrenci ekle; antrenman, beslenme, check-in, mesaj ve Arena özelliklerini dene. Kredi kartı gerekmez.</p>
    <button type="button" className="v2-button" onClick={activate} disabled={busy} aria-describedby="trial-details">{busy ? "Etkinleştiriliyor…" : "3 günlük koç denemesini başlat"}</button>
    <p id="trial-details" className="v2-muted">Deneme hesabı yalnızca bir kez açılır. Mevcut bir koça bağlıysan bu hesapla koç denemesi başlatamazsın. {userId ? "" : ""}</p>
    {message && <p role="status" className="v2-muted">{message}</p>}
  </section>;
}

export function CoachBilling({ userId, studentCount, onSeatsChange }: { userId: string; studentCount: number; onSeatsChange?: () => void }) {
  const [sub, setSub] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [admin, setAdmin] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const db = createClient();
    const [s, p, a] = await Promise.all([
      db.from("ua_coach_subscriptions").select("plan_code,student_limit,ends_at").eq("coach_id", userId).maybeSingle(),
      db.from("ua_coach_payment_requests").select("id,plan_code,amount_try,whatsapp_phone,status,created_at").eq("coach_id", userId).order("created_at", { ascending: false }).limit(20),
      db.rpc("ua_is_platform_admin"),
    ]);
    if (s.error || p.error || a.error) throw new Error("Abonelik bilgileri yüklenemedi.");
    setSub(s.data as Subscription | null);
    setPayments((p.data ?? []) as Payment[]);
    const isAdmin = a.data === true;
    setAdmin(isAdmin);
    if (isAdmin) {
      const items = await db.rpc("ua_admin_payment_queue");
      if (items.error) throw items.error;
      setQueue((items.data ?? []) as QueueItem[]);
    }
    onSeatsChange?.();
  }, [userId, onSeatsChange]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    reload().catch(e => { if (alive) setMessage(errorMessage(e)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [reload]);

  async function requestPlan(plan: Tier) {
    if (busy) return;
    if (!/^\+?[0-9 ()-]{10,22}$/.test(phone.trim())) { setMessage("WhatsApp numaranı ülke koduyla birlikte yaz (ör. 905xxxxxxxxx)."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await createClient().rpc("ua_request_coach_plan", { p_plan: plan, p_phone: phone.trim() });
      if (error) throw error;
      setMessage("Paket talebin alındı! Yönetici WhatsApp üzerinden IBAN paylaşacak. Ödeme hesabına geçmeden paket açılmaz.");
      await reload();
    } catch (e) { setMessage(errorMessage(e)); }
    finally { setBusy(false); }
  }

  async function review(item: QueueItem, approve: boolean) {
    if (busy) return;
    const prompt = approve ? `${item.full_name || item.email || "Antrenör"} için ${item.plan_code.toUpperCase()} paketini etkinleştiriyor musun? Ödemenin banka hesabına geçtiğini doğrulamalısın.` : "Bu ödeme talebini reddetmek istiyor musun?";
    if (!window.confirm(prompt)) return;
    setBusy(true); setSelected(item.id); setMessage("");
    try {
      const { error } = await createClient().rpc("ua_admin_review_payment", { p_request: item.id, p_approve: approve });
      if (error) throw error;
      setMessage(approve ? "Paket onaylandı ve koçun aboneliği aktifleşti." : "Talep reddedildi.");
      await reload();
    } catch (e) { setMessage(errorMessage(e)); }
    finally { setBusy(false); setSelected(null); }
  }

  const pending = payments.find(p => p.status === "pending");
  const active = !!sub && (sub.plan_code === "founder" || (sub.ends_at != null && new Date(sub.ends_at).getTime() > Date.now()));
  const days = sub?.ends_at ? Math.max(0, Math.ceil((new Date(sub.ends_at).getTime() - Date.now()) / 86400000)) : null;

  return <div style={{ display: "grid", gap: 20 }}>
    <section className="v2-card" aria-label="Koçluk aboneliğim">
      <p style={{ color: "#d4b77c", fontWeight: 700, letterSpacing: ".12em", fontSize: 12 }}>UNDEFINED · COACH LICENSE</p>
      <h2>Aboneliğim</h2>
      {loading ? <p className="v2-muted">Abonelik yükleniyor…</p> : !sub ? <p className="v2-muted">Henüz bir koçluk paketin bulunmuyor.</p> : <>
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
          <div><strong style={{ fontSize: 23 }}>{sub.plan_code === "founder" ? "KURUCU · YÖNETİCİ" : sub.plan_code.toUpperCase()}</strong><p className="v2-muted">{active ? "Aktif" : "Süresi doldu"} · {sub.plan_code === "founder" ? "Sınırsız" : `${studentCount} / ${sub.student_limit}`} öğrenci</p></div>
          <div><strong style={{ fontSize: 22 }}>{days === null ? "Süresiz" : `${days} gün kaldı`}</strong><p className="v2-muted">{sub.ends_at ? `Bitiş: ${formatDate(sub.ends_at)}` : "Kurucu hesabı"}</p></div>
        </div>
        {!active && <p role="status" style={{ color: "#e9be7b" }}>Paketin doldu. Mevcut kayıtların korunur; yeni öğrenci ve program değişiklikleri için yenileme gerekli.</p>}
      </>}
    </section>
    <section className="v2-card" aria-label="Antrenör paketleri">
      <h2>Koçluk paketleri</h2>
      <p className="v2-muted">Paket talebi bırak, ödeme için WhatsApp üzerinden görüşelim. Kart veya otomatik tahsilat yok. Öğrencilerinin koçluk ücretini kendi hesabına alırsın.</p>
      <label className="v2-field">WhatsApp telefonun (ülke koduyla)
        <input className="v2-input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="905xxxxxxxxx" maxLength={22}/>
      </label>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12, marginTop: 16 }}>
        {packages.map(tier => <div key={tier.code} style={{ border: tier.code === "pro" ? "1px solid #d4b77c88" : "1px solid #ffffff1b", borderRadius: 16, padding: 18, background: "linear-gradient(135deg,#1c1b1a,#111319)" }}>
          <strong style={{ color: "#d4b77c" }}>{tier.name}</strong><h3 style={{ fontSize: 27, margin: "8px 0" }}>{currency(tier.price)} <small style={{ fontSize: 13, color: "#9da5b0" }}>/ ay</small></h3>
          <p className="v2-muted">{tier.seats} aktif öğrenci · Tüm özellikler</p>
          <button type="button" className="v2-button" disabled={busy || tier.seats < studentCount || (sub?.plan_code === "founder")} onClick={() => requestPlan(tier.code)} style={{ width: "100%" }}>{tier.seats < studentCount ? "Öğrenci limitin fazla" : "Paket talebi bırak"}</button>
        </div>)}
      </div>
      {pending && <p className="v2-muted" role="status">Bekleyen talebin: {pending.plan_code.toUpperCase()} · {currency(pending.amount_try)}. Talebini yeniden düzenleyebilirsin.</p>}
      <p className="v2-muted">Banka dekontunu WhatsApp üzerinden yöneticiye gönder. Para gerçekten hesaba geçmeden abonelik aktif olmaz.</p>
      {message && <p role="status" className="v2-muted">{message}</p>}
    </section>
    {admin && <section className="v2-card" aria-label="Platform ödeme yönetimi">
      <p style={{ color: "#d4b77c", fontWeight: 700, letterSpacing: ".12em", fontSize: 12 }}>UNDEFINED · OWNER CONTROL</p>
      <h2>Ödeme talepleri · Yönetici</h2>
      <p className="v2-muted">IBAN'ı WhatsApp'tan gönder, banka hesabını kontrol et, yalnızca ödemenin ulaştığından emin olduğunda onayla.</p>
      {queue.filter(q => q.status === "pending").length === 0 && <p className="v2-muted">Bekleyen ödeme talebi yok.</p>}
      {queue.filter(q => q.status === "pending").map(item => <article key={item.id} style={{ borderTop: "1px solid #ffffff20", padding: "18px 0" }}>
        <strong>{item.full_name || item.email || "Antrenör"}</strong>
        <p className="v2-muted">{item.email} · {item.plan_code.toUpperCase()} · {currency(item.amount_try)}</p>
        <p className="v2-muted">WhatsApp: {item.whatsapp_phone} · {formatDate(item.created_at)}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <a className="v2-button secondary" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${item.whatsapp_phone}?text=${encodeURIComponent(`Merhaba, Undefined Athletics ${item.plan_code.toUpperCase()} paketi için ödeme bilgilerini paylaşacağım.`)}`}>WhatsApp'tan yaz</a>
          <button className="v2-button" type="button" disabled={busy} onClick={() => review(item, true)}>{selected === item.id ? "İşleniyor…" : "Ödemeyi onayla"}</button>
          <button className="v2-button secondary" type="button" disabled={busy} onClick={() => review(item, false)}>Reddet</button>
        </div>
      </article>)}
    </section>}
  </div>;
}
