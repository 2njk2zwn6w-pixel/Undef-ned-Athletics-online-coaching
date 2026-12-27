"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import PushOptIn from "./push-opt-in";

type Alert = {
  id: string;
  type: string;
  actor_id: string | null;
  check_in_id: string | null;
  title: string;
  body: string;
  link_tab: string | null;
  created_at: string;
  read_at: string | null;
};
type Prefs = {
  user_id: string;
  message_alerts: boolean;
  plan_alerts: boolean;
  feedback_alerts: boolean;
  arena_alerts: boolean;
  training_enabled: boolean;
  training_time: string;
  meals_enabled: boolean;
  breakfast_time: string;
  lunch_time: string;
  dinner_time: string;
  checkin_enabled: boolean;
  checkin_weekday: number;
  checkin_time: string;
};
const defaultPrefs = (id: string): Prefs => ({
  user_id: id, message_alerts: true, plan_alerts: true, feedback_alerts: true, arena_alerts: true, training_enabled: true, training_time: "18:00",
  meals_enabled: true, breakfast_time: "09:00", lunch_time: "13:00", dinner_time: "19:00",
  checkin_enabled: true, checkin_weekday: 7, checkin_time: "09:00"
});
function humanTime(value: string) { return value.slice(0, 5); }

export default function NotificationsCenter({ userId, isCoach, onNavigate, onUnreadChange, onOpenCheckin }: {
  userId: string;
  isCoach: boolean;
  onNavigate: (tab: "messages" | "training" | "nutrition" | "progress" | "game" | "athletes") => void;
  onUnreadChange?: (value: number) => void;
  onOpenCheckin?: (athleteId: string, checkinId: string) => void;
}) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [prefs, setPrefs] = useState<Prefs>(() => defaultPrefs(userId));
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [permission, setPermission] = useState("unsupported");
  const baseline = useRef(false);
  const seen = useRef(new Set<string>());
  const version = useRef(0);
  const lastRefreshStarted = useRef(0);
  const currentPrefs = useRef(prefs);
  currentPrefs.current = prefs;
  const onUnreadRef = useRef(onUnreadChange);
  onUnreadRef.current = onUnreadChange;

  const refresh = useCallback(async (notify: boolean) => {
    lastRefreshStarted.current = Date.now();
    const seq = ++version.current;
    const db = createClient();
    const result = await db.from("notifications")
      .select("id,type,title,body,link_tab,created_at,read_at,actor_id,check_in_id")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(60);
    // Older test environments can still show existing notifications before the migration.
    const fallback = result.error?.code === "42703"
      ? await db.from("notifications").select("id,type,title,body,link_tab,created_at,read_at,actor_id").eq("user_id", userId).order("created_at", { ascending: false }).limit(60)
      : null;
    if (seq !== version.current) return;
    if (fallback ? fallback.error : result.error) { setError("Bildirimler yüklenemedi. Bağlantını kontrol edip tekrar dene."); return; }
    const next = (fallback ? (fallback.data ?? []).map(item => ({ ...item, check_in_id: null })) : (result.data ?? [])) as Alert[];
    // Never alert about historic messages on first load.
    if (baseline.current && notify && typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      for (const item of [...next].reverse()) {
        if (!seen.current.has(item.id) && item.read_at === null && (item.type === "checkin_submitted" || currentPrefs.current.message_alerts)) {
          try { const popup = new Notification(item.title, { body: item.body, tag: item.id }); popup.onclick = () => { window.focus(); if (item.type === "checkin_submitted" && item.actor_id && item.check_in_id) onOpenCheckin?.(item.actor_id, item.check_in_id); else if (item.link_tab === "messages") onNavigate("messages"); popup.close(); }; } catch { /* Browser may disable alerts */ }
        }
      }
    }
    next.forEach(item => seen.current.add(item.id));
    baseline.current = true;
    setAlerts(next);
    onUnreadRef.current?.(next.filter(item => !item.read_at).length);
  }, [userId, onNavigate, onOpenCheckin]);

  useEffect(() => {
    baseline.current = false;
    seen.current = new Set();
    setPermission(typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported");
    void refresh(false);
    const db = createClient();
    const channel = db.channel(`athletics-alerts-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => { void refresh(true); })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => { void refresh(false); })
      .subscribe();
    // Realtime handles inserts and updates; polling is only a fallback.
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(true); }, 60000);
    const focus = () => { if (document.visibilityState === "visible" && Date.now() - lastRefreshStarted.current >= 30000) void refresh(true); };
    window.addEventListener("focus", focus);
    return () => { version.current++; void db.removeChannel(channel); window.clearInterval(timer); window.removeEventListener("focus", focus); };
  }, [userId, refresh]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data, error: fetchError } = await createClient().from("reminder_preferences")
        .select("user_id,message_alerts,plan_alerts,feedback_alerts,arena_alerts,training_enabled,training_time,meals_enabled,breakfast_time,lunch_time,dinner_time,checkin_enabled,checkin_weekday,checkin_time")
        .eq("user_id", userId).maybeSingle();
      if (!active) return;
      if (fetchError) setError("Hatırlatıcı ayarların alınamadı.");
      else if (data) setPrefs({ ...data, checkin_weekday: 7, training_time: humanTime(data.training_time), breakfast_time: humanTime(data.breakfast_time), lunch_time: humanTime(data.lunch_time), dinner_time: humanTime(data.dinner_time), checkin_time: humanTime(data.checkin_time) });
      setPrefsLoaded(true);
    })();
    return () => { active = false; };
  }, [userId]);

  async function savePrefs() {
    if (loading) return;
    setLoading(true); setError(""); setNotice("");
    const row = isCoach ? { ...prefs, checkin_weekday: 7, training_enabled: false, meals_enabled: false, checkin_enabled: false } : { ...prefs, checkin_weekday: 7 };
    const { error: saveError } = await createClient().from("reminder_preferences").upsert(row, { onConflict: "user_id" });
    if (saveError) setError("Ayarlar kaydedilemedi: " + saveError.message);
    else { setPrefs(row); setNotice("Bildirim ve hatırlatıcı tercihlerin kaydedildi."); }
    setLoading(false);
  }

  async function enableBrowserNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      setNotice(result === "granted" ? "Tarayıcı açıkken yeni bildirimler gösterilecek." : "Tarayıcı bildirim izni verilmedi.");
    } catch { setError("Tarayıcı bildirim izni istenemedi."); }
  }

  async function openAlert(alert: Alert) {
    if (!alert.read_at) {
      const { error: updateError } = await createClient().from("notifications")
        .update({ read_at: new Date().toISOString() }).eq("id", alert.id).eq("user_id", userId).is("read_at", null);
      if (updateError) setError("Bildirim okundu olarak işaretlenemedi.");
      else void refresh(false);
    }
    if (isCoach && alert.type === "checkin_submitted" && alert.actor_id && alert.check_in_id && onOpenCheckin) onOpenCheckin(alert.actor_id, alert.check_in_id);
    else if (alert.link_tab === "billing") onNavigate(isCoach ? "athletes" : "progress");
    else if (alert.link_tab === "athletes" && isCoach) onNavigate("athletes");
    else if (alert.link_tab && ["messages", "training", "nutrition", "progress", "game"].includes(alert.link_tab)) onNavigate(alert.link_tab as "messages" | "training" | "nutrition" | "progress" | "game");
  }
  async function markAllRead() {
    if (loading) return;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const { error: updateError } = await createClient().from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", userId)
        .is("read_at", null);
      if (updateError) throw updateError;
      setNotice("Tüm bildirimler okundu olarak işaretlendi.");
      await refresh(false);
    } catch {
      setError("Bildirimler okundu olarak işaretlenemedi. Tekrar dene.");
    } finally {
      setLoading(false);
    }
  }
  const unread = alerts.filter(item => !item.read_at).length;
  return <section className="v2-card" aria-label="Bildirimler ve hatırlatıcılar">
    <div className="v2-section-heading"><div><h2>Bildirim merkezi</h2><p className="v2-muted">{unread ? `${unread} okunmamış bildirim` : "Yeni bildirimin yok."}</p></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{unread > 0 && <button className="v2-button secondary" type="button" disabled={loading} onClick={() => void markAllRead()}>Tümünü okundu işaretle</button>}<button className="v2-button secondary" type="button" onClick={() => setShowSettings(value => !value)}>{showSettings ? "Ayarları kapat" : "Hatırlatıcı ayarları"}</button></div></div>
    {error && <p className="v2-error" role="alert">{error}</p>}
    {notice && <p className="v2-muted" role="status">{notice}</p>}
    {showSettings && <div className="v2-card" style={{ marginTop: 14 }}>
      <h3>Bildirim tercihleri</h3>
      <PushOptIn userId={userId}/>
      <label className="v2-field"><span><input type="checkbox" checked={prefs.message_alerts} onChange={e => setPrefs(old => ({ ...old, message_alerts: e.target.checked }))}/> Yeni mesaj bildirimleri</span></label>
      <label className="v2-field"><span><input type="checkbox" checked={prefs.plan_alerts} onChange={e => setPrefs(old => ({ ...old, plan_alerts: e.target.checked }))}/> Yeni antrenman ve beslenme programları</span></label>
      <label className="v2-field"><span><input type="checkbox" checked={prefs.feedback_alerts} onChange={e => setPrefs(old => ({ ...old, feedback_alerts: e.target.checked }))}/> Koçun check-in geri bildirimi</span></label>
      <label className="v2-field"><span><input type="checkbox" checked={prefs.arena_alerts} onChange={e => setPrefs(old => ({ ...old, arena_alerts: e.target.checked }))}/> Arena boss zaferleri</span></label>
      {permission === "default" && <button type="button" className="v2-button secondary" onClick={() => void enableBrowserNotifications()}>Tarayıcı bildirimlerine izin ver</button>}
      {permission === "denied" && <p className="v2-muted">Tarayıcı bildirimleri engelli. İstersen tarayıcı ayarlarından izin verebilirsin.</p>}
      {permission === "unsupported" && <p className="v2-muted">Bu tarayıcı sistem bildirimlerini desteklemiyor. Uygulama içi bildirimler kullanılabilir.</p>}
      {!isCoach && <>
        <label className="v2-field"><span><input type="checkbox" checked={prefs.training_enabled} onChange={e => setPrefs(old => ({ ...old, training_enabled: e.target.checked }))}/> Otomatik antrenman hatırlatmaları</span></label>
        <p className="v2-muted">13.00 ve 20.00 · Günlük antrenmana başladıysan o gün yeniden hatırlatılmaz.</p>
        <label className="v2-field"><span><input type="checkbox" checked={prefs.meals_enabled} onChange={e => setPrefs(old => ({ ...old, meals_enabled: e.target.checked }))}/> Su ve öğün hatırlatmaları (günde en fazla ikişer kez)</span></label>
        <p className="v2-muted">Su: 10.00 ve 17.00 · Öğün: 11.00 ve 19.00 · Hatırlatmalar ayrı saatlerde gönderilir.</p>
        <p className="v2-muted">Günlük görev hatırlatması her sabah 08.00'de bir kez gönderilir.</p>
        <label className="v2-field"><span><input type="checkbox" checked={prefs.checkin_enabled} onChange={e => setPrefs(old => ({ ...old, checkin_enabled: e.target.checked }))}/> Haftalık check-in hatırlatıcısı</span></label>
        {prefs.checkin_enabled && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 12 }}>
          <p className="v2-muted">Form Check günü: Pazar (sabit)</p>
          <label className="v2-field">Saat<input type="time" className="v2-input" value={prefs.checkin_time} onChange={e => setPrefs(old => ({ ...old, checkin_time: e.target.value }))}/></label>
        </div>}
      </>}
      <p className="v2-muted">Saatler Türkiye saatine göredir. Hatırlatma ayarlarını buradan kapatabilirsin; günlük görev bildirimi sabah 08.00'de bir kez gönderilir. Bildirimlerin telefon ekranına ulaşması için cihazda push izni açık olmalıdır.</p>
      <button type="button" className="v2-button" onClick={() => void savePrefs()} disabled={loading || !prefsLoaded}>{loading ? "Kaydediliyor…" : "Tercihlerimi kaydet"}</button>
    </div>}
    <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
      {alerts.slice(0, 20).map(alert => <button key={alert.id} type="button" onClick={() => void openAlert(alert)} style={{ textAlign: "left", padding: 14, borderRadius: 12, border: "1px solid #ffffff18", background: alert.read_at ? "#ffffff04" : "#d4b77c12", color: "inherit" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}><strong>{alert.title}</strong><small className="v2-muted">{new Date(alert.created_at).toLocaleString("tr-TR")}</small></div>
        <span className="v2-muted">{alert.body}</span>
      </button>)}
      {!alerts.length && <p className="v2-muted">Mesajlar ve plan hatırlatıcıları burada görünecek.</p>}
    </div>
  </section>;
}
