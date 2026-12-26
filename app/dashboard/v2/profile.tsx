"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { localDate, displayName, type Profile } from "@/lib/coaching/types";
import styles from "./workspace.module.css";

export function ProfilePanel({ profile, viewerId, canManage = false, onChange }: { profile: Profile; viewerId: string; canManage?: boolean; onChange?: (profile: Profile) => void }) {
 const ui=useUiLanguage();

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const pending = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.reset(); setMessage(""); setError(""); }, [profile.id]);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (pending.current) return;
    const fields = new FormData(e.currentTarget);
    const number = (key: string) => { const s = String(fields.get(key) ?? "").trim().replace(",", "."); return s ? Number(s) : null; };
    const fullName = String(fields.get("full_name") ?? "").trim();
    const values: Record<string, unknown> = { full_name: fullName, height_cm: number("height_cm"), weight_kg: number("weight_kg"), age: number("age"), goal: String(fields.get("goal") ?? "").trim() };
    if (!fullName || fullName.length > 120) { setError("Ad soyadını 1–120 karakter olarak gir."); return; }
    const bounds: [string, number, number][] = [["height_cm", 80, 250], ["weight_kg", 20, 500], ["age", 13, 120]];
    if (canManage) {
      values.start_date = fields.get("start_date") || profile.start_date;
      values.daily_step_target = number("daily_step_target") ?? profile.daily_step_target; values.daily_cardio_target_min = number("daily_cardio_target_min") ?? profile.daily_cardio_target_min; values.daily_water_target_l = number("daily_water_target_l") ?? profile.daily_water_target_l;
      bounds.push(["daily_step_target", 0, 100000], ["daily_cardio_target_min", 0, 600], ["daily_water_target_l", 0, 15]);
    }
    if (bounds.some(([key, min, max]) => values[key] !== null && (!Number.isFinite(values[key]) || Number(values[key]) < min || Number(values[key]) > max))) { setError("Sayısal alanları belirtilen aralıkta doldur."); return; }
    pending.current = true; setBusy(true); setMessage(""); setError("");
    try {
      const db = createClient();
      const { data: { user }, error: authError } = await db.auth.getUser();
      if (authError || user?.id !== viewerId) throw new Error("Oturumunu yenileyip tekrar dene.");
      const { data, error } = await db.from("profiles").update(values).eq("id", profile.id).select("*").single();
      if (error || !data) throw new Error("Profil kaydedilemedi. Bilgilerin korunuyor; tekrar dene.");
      onChange?.(data as Profile); setMessage("Profil bilgileri kaydedildi.");
    } catch (e) { setError(e instanceof Error ? e.message : "Profil kaydedilemedi."); }
    finally { pending.current = false; setBusy(false); }
  }
  return <section className="v2-card"><div className="v2-section-heading"><div><p className={styles.eyebrow}>{canManage ? ui("SPORCU PROFİLİ") : ui("KİŞİSEL BİLGİLER")}</p><h2>{displayName(profile)}</h2></div><span className={styles.pill}>{profile.role === "coach" ? ui("Koç") : ui("Sporcu")}</span></div><form ref={form} onSubmit={save} className={styles.profileForm}>
    <label className="v2-field">{""+ui("Ad soyad")+""}<input className="v2-input" name="full_name" defaultValue={profile.full_name ?? ""} autoComplete="name" required maxLength={120}/></label>
    <label className="v2-field">{""+ui("E-posta")+""}<input className="v2-input" value={profile.email ?? ""} readOnly/><small className="v2-muted">{""+ui("Hesabına bağlı e-posta adresin.")+""}</small></label>
    <label className="v2-field">{""+ui("Boy (cm)")+""}<input className="v2-input" type="number" name="height_cm" min="80" max="250" step="0.1" defaultValue={profile.height_cm ?? ""}/></label>
    <label className="v2-field">{""+ui("Başlangıç kilosu (kg)")+""}<input className="v2-input" type="number" name="weight_kg" min="20" max="500" step="0.1" defaultValue={profile.weight_kg ?? ""}/></label>
    <label className="v2-field">{""+ui("Yaş")+""}<input className="v2-input" type="number" name="age" min="13" max="120" step="1" defaultValue={profile.age ?? ""}/></label>
    <label className="v2-field">{""+ui("Hedef")+""}<input className="v2-input" name="goal" maxLength={240} placeholder={ui("Hedefini birkaç kelimeyle anlat")} defaultValue={profile.goal ?? ""}/></label>
    {canManage && <><label className="v2-field">{""+ui("Başlangıç tarihi")+""}<input className="v2-input" type="date" name="start_date" required defaultValue={profile.start_date ?? ""}/></label><label className="v2-field">{""+ui("Günlük adım hedefi")+""}<input className="v2-input" type="number" name="daily_step_target" required min="0" max="100000" step="1" defaultValue={profile.daily_step_target ?? ""}/></label><label className="v2-field">{""+ui("Kardiyo hedefi (dk)")+""}<input className="v2-input" type="number" name="daily_cardio_target_min" required min="0" max="600" step="1" defaultValue={profile.daily_cardio_target_min ?? ""}/></label><label className="v2-field">{""+ui("Su hedefi (litre)")+""}<input className="v2-input" type="number" name="daily_water_target_l" required min="0" max="15" step="0.1" defaultValue={profile.daily_water_target_l ?? ""}/></label></>}
    <div className={styles.formFooter}><button className="v2-button" disabled={busy}>{busy ? ui("Kaydediliyor…") : ui("Bilgileri kaydet")}</button>{error && <p className="v2-error" role="alert">{ui(error)}</p>}{message && <p className="v2-success" role="status">{ui(message)}</p>}</div>
  </form></section>;
}

type Daily = { water_liters: string; steps: string; cardio_minutes: string; sleep_hours: string; notes: string };
const blankDaily: Daily = { water_liters: "", steps: "", cardio_minutes: "", sleep_hours: "", notes: "" };
export function DailyPanel({ athleteId, profile }: { athleteId: string; profile: Profile }) {
 const ui=useUiLanguage();

  const [date, setDate] = useState(localDate);
  const [draft, setDraft] = useState<Daily>(blankDaily);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const pending = useRef(false);
  const version = useRef(0);
  useEffect(() => {
    const token = ++version.current; setLoading(true); setLoaded(false); setError(""); setMessage(""); setDraft(blankDaily);
    const load = async () => {
      try {
        const { data, error } = await createClient().from("daily_logs").select("water_liters,steps,cardio_minutes,sleep_hours,notes").eq("athlete_id", athleteId).eq("log_date", date).maybeSingle();
        if (error) throw error;
        if (token !== version.current) return;
        setDraft(data ? Object.fromEntries(Object.keys(blankDaily).map(k => [k, String(data[k as keyof typeof data] ?? "")])) as Daily : blankDaily);
        setLoaded(true);
      } catch { if (token === version.current) setError("Günlük kayıt yüklenemedi. Tekrar dene."); }
      finally { if (token === version.current) setLoading(false); }
    };
    void load(); return () => { version.current++; };
  }, [athleteId, date, retry]);
  async function save(e: FormEvent) {
    e.preventDefault(); if (pending.current || loading || !loaded) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > localDate() || Number.isNaN(Date.parse(date + "T12:00:00")) || localDate(new Date(date + "T12:00:00")) !== date) { setError("Geçerli bir geçmiş gün veya bugün seç."); return; }
    const numbers = { water_liters: Number(draft.water_liters.replace(",", ".") || 0), steps: Number(draft.steps || 0), cardio_minutes: Number(draft.cardio_minutes || 0), sleep_hours: Number(draft.sleep_hours.replace(",", ".") || 0) };
    if (!Object.values(numbers).every(Number.isFinite) || numbers.water_liters < 0 || numbers.water_liters > 15 || numbers.steps < 0 || numbers.steps > 100000 || !Number.isInteger(numbers.steps) || numbers.cardio_minutes < 0 || numbers.cardio_minutes > 1440 || !Number.isInteger(numbers.cardio_minutes) || numbers.sleep_hours < 0 || numbers.sleep_hours > 24) { setError("Günlük değerleri belirtilen aralıklarda gir."); return; }
    const token = version.current; pending.current = true; setBusy(true); setError(""); setMessage("");
    try {
      const { data, error } = await createClient().from("daily_logs").upsert({ athlete_id: athleteId, log_date: date, ...numbers, notes: draft.notes.trim(), updated_at: new Date().toISOString() }, { onConflict: "athlete_id,log_date" }).select("id").single();
      if (error || !data) throw new Error();
      if (token === version.current) setMessage("Günlük takibin kaydedildi.");
    } catch { if (token === version.current) setError("Kaydedilemedi. Girdiğin değerler burada; tekrar deneyebilirsin."); }
    finally { pending.current = false; setBusy(false); }
  }
  const update = (key: keyof Daily, value: string) => { setDraft(old => ({ ...old, [key]: value })); setMessage(""); };
  return <section className="v2-card"><div className="v2-section-heading"><div><p className={styles.eyebrow}>{""+ui("KÜÇÜK ADIMLAR. BÜYÜK GELİŞİM.")+""}</p><h2>{""+ui("Günlük takibin")+""}</h2></div><label className="v2-field">{""+ui("Kayıt tarihi")+""}<input className="v2-input" type="date" max={localDate()} value={date} disabled={busy} onChange={e => { if (e.target.value) setDate(e.target.value); }}/></label></div>
    <form onSubmit={save} className={styles.dailyGrid}>
      <label className="v2-field">{""+ui("Su (litre)")+""}<input className="v2-input" type="number" min="0" max="15" step="0.1" disabled={busy || loading || !loaded} value={draft.water_liters} onChange={e => update("water_liters", e.target.value)} placeholder="0"/><small>{""+ui("Hedef:")+" "}{profile.daily_water_target_l ?? "—"} L</small></label>
      <label className="v2-field">{""+ui("Adım")+""}<input className="v2-input" type="number" min="0" max="100000" step="1" disabled={busy || loading || !loaded} value={draft.steps} onChange={e => update("steps", e.target.value)} placeholder="0"/><small>{""+ui("Hedef:")+" "}{profile.daily_step_target ?? "—"}</small></label>
      <label className="v2-field">{""+ui("Kardiyo (dk)")+""}<input className="v2-input" type="number" min="0" max="1440" step="1" disabled={busy || loading || !loaded} value={draft.cardio_minutes} onChange={e => update("cardio_minutes", e.target.value)} placeholder="0"/><small>{""+ui("Hedef:")+" "}{profile.daily_cardio_target_min ?? "—"}{" "+ui("dk")+""}</small></label>
      <label className="v2-field">{""+ui("Uyku (saat)")+""}<input className="v2-input" type="number" min="0" max="24" step="0.1" disabled={busy || loading || !loaded} value={draft.sleep_hours} onChange={e => update("sleep_hours", e.target.value)} placeholder="0"/></label>
      <label className={`v2-field ${styles.formFooter}`}>{""+ui("Günün notu")+""}<textarea className="v2-input" rows={2} maxLength={2000} disabled={busy || loading || !loaded} value={draft.notes} onChange={e => update("notes", e.target.value)} placeholder={ui("Bugün nasıl hissettin?")}/></label>
      <div className={styles.formFooter}><button className="v2-button" disabled={busy || loading || !loaded}>{loading ? ui("Yükleniyor…") : busy ? ui("Kaydediliyor…") : ui("Günü kaydet")}</button>{error && <p className="v2-error" role="alert">{ui(error)} <button className="v2-button secondary" type="button" onClick={() => setRetry(v => v + 1)}>{""+ui("Tekrar yükle")+""}</button></p>}{message && <p role="status" className="v2-success">{ui(message)}</p>}</div>
    </form></section>;
}

