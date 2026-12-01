"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { formatDate, localDate } from "@/lib/coaching/types";
import { measurementLabels, measurementLimits, photoAngles, trendValues, validPastDate, validateMeasurements, validateProgressPhoto, validateWeeklyCheckin } from "@/lib/coaching/progress";
import type { MeasurementFields, MeasurementKey, PhotoAngle, ProgressPoint } from "@/lib/coaching/progress";
import styles from "./care.module.css";

type Measurement = MeasurementFields & { id: string; measured_on: string; created_at: string; coach_evaluation_note: string | null };
type Checkin = {
  id: string; coach_id: string; athlete_id: string; check_in_date: string;
  body_weight: number | null; waist_cm: number | null; chest_cm: number | null; arm_cm: number | null; leg_cm: number | null;
  nutrition_adherence: number; training_adherence: number; sleep_hours_avg: number;
  notes: string | null; status: "pending" | "reviewed"; coach_feedback: string; reviewed_at: string | null; created_at: string;
};
type LegacyCheckin = { id: string; log_date: string; payload: { weight?: number; waist?: number; notes?: string } };
type Photo = { id: string; taken_on: string; angle: PhotoAngle; storage_path: string; note: string | null; created_at: string };
type Notice = { text: string; error?: boolean } | null;
type ProgressProps = { athleteId: string; viewerId: string; coachId?: string };
const measurementKeys = Object.keys(measurementLabels) as MeasurementKey[];
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const checkinColumns = "id,coach_id,athlete_id,check_in_date,body_weight,waist_cm,chest_cm,arm_cm,leg_cm,nutrition_adherence,training_adherence,sleep_hours_avg,notes,status,coach_feedback,reviewed_at,created_at";

function NoticeText({ notice }: { notice: Notice }) {
  return notice ? <p className={notice.error ? "v2-error" : styles.success} role={notice.error ? "alert" : "status"}>{notice.text}</p> : null;
}

function MeasurementInputs({ defaults }: { defaults?: Partial<MeasurementFields> }) {
  return <div className={styles.measurementInputs}>
    {measurementKeys.map(key => <label className="v2-field" key={key}>
      {measurementLabels[key]} ({key === "body_weight_kg" ? "kg" : "cm"}){key !== "body_weight_kg" && <span className="v2-muted"> · isteğe bağlı</span>}
      <input className="v2-input" name={key} type="number" inputMode="decimal" min="0.1" step="0.1" max={measurementLimits[key]} required={key === "body_weight_kg"} defaultValue={defaults?.[key] ?? ""} placeholder={key === "body_weight_kg" ? "Kilonu gir" : "—"} />
    </label>)}
  </div>;
}

function TrendChart({ points }: { points: ProgressPoint[] }) {
  const [metric, setMetric] = useState<MeasurementKey>("body_weight_kg");
  const values = useMemo(() => trendValues(points, metric).slice(-30), [points, metric]);
  const unit = metric === "body_weight_kg" ? "kg" : "cm";
  const first = values[0];
  const last = values[values.length - 1];
  const change = first && last ? Math.round((last.value - first.value) * 100) / 100 : 0;
  const min = values.length ? Math.min(...values.map(item => item.value)) : 0;
  const max = values.length ? Math.max(...values.map(item => item.value)) : 0;
  const firstTime = first ? new Date(`${first.date}T12:00:00Z`).getTime() : 0;
  const timeRange = last ? Math.max(1, new Date(`${last.date}T12:00:00Z`).getTime() - firstTime) : 1;
  const coordinates = values.map(item => ({
    ...item,
    x: values.length === 1 ? 170 : 30 + ((new Date(`${item.date}T12:00:00Z`).getTime() - firstTime) / timeRange) * 280,
    y: max === min ? 72 : 116 - ((item.value - min) / (max - min)) * 88,
  }));

  return <section className="v2-card" aria-label="Ölçüm grafiği">
    <div className="v2-section-heading"><div><span className={styles.eyebrow}>GELİŞİM ÇİZGİN</span><h3>Adım adım ilerle.</h3></div>
      <label className="v2-field"><span className={styles.srOnly}>Grafikte gösterilecek ölçüm</span><select className="v2-input" value={metric} onChange={event => setMetric(event.target.value as MeasurementKey)}>{measurementKeys.map(key => <option key={key} value={key}>{measurementLabels[key]}</option>)}</select></label>
    </div>
    {!values.length ? <div className="v2-empty">İlk {measurementLabels[metric].toLocaleLowerCase("tr-TR")} kaydınla gelişim grafiğin burada oluşacak.</div> : <>
      <div className={styles.trendHeadline}><strong>{numberFormat.format(last.value)} <small>{unit}</small></strong><span className="v2-muted">{values.length > 1 ? `${change > 0 ? "+" : ""}${numberFormat.format(change)} ${unit} değişim` : "İlk kayıt"}</span></div>
      <svg className={styles.chart} viewBox="0 0 340 145" role="img" aria-label={`${measurementLabels[metric]}: ${formatDate(first.date)} tarihinde ${first.value} ${unit}, ${formatDate(last.date)} tarihinde ${last.value} ${unit}.`}>
        {[28, 72, 116].map(y => <line key={y} x1="30" y1={y} x2="310" y2={y} stroke="currentColor" opacity=".12" strokeDasharray="3 5" />)}
        {coordinates.length > 1 && <polyline points={coordinates.map(item => `${item.x},${item.y}`).join(" ")} fill="none" stroke="var(--gold, #c8a45d)" strokeWidth="2.5" strokeLinejoin="round" />}
        {coordinates.map(item => <circle key={item.date} cx={item.x} cy={item.y} r="3.5" fill="var(--gold, #c8a45d)"><title>{formatDate(item.date)}: {numberFormat.format(item.value)} {unit}</title></circle>)}
        <text x="30" y="12" fill="currentColor" fontSize="10">{numberFormat.format(max)} {unit}</text>
        {max !== min && <text x="30" y="139" fill="currentColor" fontSize="10">{numberFormat.format(min)} {unit}</text>}
      </svg>
      <div className={styles.chartDates}><span>{formatDate(first.date)}</span><span>{formatDate(last.date)}</span></div>
      <p className="v2-muted">Son {values.length} ölçüm günü · Aynı gün birden fazla ölçüm varsa son ölçüm gösterilir.</p>
    </>}
  </section>;
}

export function ProgressPanel(props: ProgressProps) {
  return <ProgressContent key={`${props.athleteId}:${props.viewerId}`} {...props} />;
}

function ProgressContent({ athleteId, viewerId, coachId }: ProgressProps) {
  const self = athleteId === viewerId;
  const [tab, setTab] = useState<"measurements" | "checkins" | "photos">("measurements");
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [checks, setChecks] = useState<Checkin[]>([]);
  const [legacy, setLegacy] = useState<LegacyCheckin[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [measureNotice, setMeasureNotice] = useState<Notice>(null);
  const [savingMeasure, setSavingMeasure] = useState(false);
  const [historyCount, setHistoryCount] = useState(10);
  const loadVersion = useRef(0);
  const measurementPending = useRef(false);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    setError("");
    try {
      const supabase = createClient();
      let checkQuery = supabase.from("check_ins").select(checkinColumns).eq("athlete_id", athleteId);
      if (!self) checkQuery = checkQuery.eq("coach_id", viewerId);
      const [measureResult, checkResult, legacyResult, photoResult] = await Promise.all([
        supabase.from("body_measurements").select("id,measured_on,body_weight_kg,waist_cm,chest_cm,arm_cm,leg_cm,coach_evaluation_note,created_at").eq("athlete_id", athleteId).order("measured_on", { ascending: false }).order("created_at", { ascending: false }).limit(200),
        checkQuery.order("check_in_date", { ascending: false }).order("created_at", { ascending: false }).limit(200),
        supabase.from("ua_v2_logs").select("id,log_date,payload").eq("athlete_id", athleteId).eq("kind", "checkin").order("log_date", { ascending: false }).limit(200),
        supabase.from("progress_photos").select("id,taken_on,angle,storage_path,note,created_at").eq("athlete_id", athleteId).order("taken_on", { ascending: false }).order("created_at", { ascending: false }).limit(100),
      ]);
      if (version !== loadVersion.current) return;
      const failures: string[] = [];
      if (measureResult.error) failures.push("ölçümler"); else setMeasurements((measureResult.data ?? []) as Measurement[]);
      if (checkResult.error) failures.push("haftalık kontroller"); else setChecks((checkResult.data ?? []) as Checkin[]);
      if (legacyResult.error) failures.push("önceki kayıtlar"); else setLegacy((legacyResult.data ?? []) as LegacyCheckin[]);
      if (photoResult.error) failures.push("fotoğraflar"); else setPhotos((photoResult.data ?? []) as Photo[]);
      if (failures.length) setError(`${failures.join(", ")} yüklenemedi. Bağlantını kontrol edip tekrar dene.`);
    } catch {
      if (version === loadVersion.current) setError("Gelişim kayıtları yüklenemedi. Tekrar dene.");
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, [athleteId, viewerId, self]);

  useEffect(() => {
    void load();
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    window.addEventListener("focus", refresh);
    return () => { loadVersion.current++; window.removeEventListener("focus", refresh); };
  }, [load]);

  const points = useMemo<ProgressPoint[]>(() => [
    ...measurements.map(item => ({ ...item, date: item.measured_on, source: "measurement" as const })),
    ...checks.map(item => ({ ...item, date: item.check_in_date, body_weight_kg: item.body_weight, source: "checkin" as const })),
    ...legacy.map(item => ({ id: item.id, date: item.log_date, body_weight_kg: typeof item.payload?.weight === "number" ? item.payload.weight : null, waist_cm: typeof item.payload?.waist === "number" ? item.payload.waist : null, chest_cm: null, arm_cm: null, leg_cm: null, source: "legacy" as const })),
  ], [measurements, checks, legacy]);
  const history = useMemo(() => [...points].sort((a, b) => b.date.localeCompare(a.date)), [points]);

  async function saveMeasurement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!self || measurementPending.current) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    measurementPending.current = true;
    setSavingMeasure(true);
    setMeasureNotice(null);
    try {
      const values = validateMeasurements(form);
      const measured_on = validPastDate(form.get("measured_on"), localDate());
      const { data, error: saveError } = await createClient().from("body_measurements").insert({ ...values, measured_on, athlete_id: athleteId, recorded_by: viewerId, coach_evaluation_note: null }).select("id").single();
      if (saveError || !data) throw new Error("Ölçüm kaydedilemedi. Alanları ve bağlantını kontrol edip tekrar dene.");
      formElement.reset();
      setMeasureNotice({ text: "Ölçümün kaydedildi." });
      await load();
    } catch (cause) {
      setMeasureNotice({ text: cause instanceof Error ? cause.message : "Ölçüm kaydedilemedi.", error: true });
    } finally {
      setSavingMeasure(false);
      measurementPending.current = false;
    }
  }

  return <div className={styles.stack}>
    <div className={styles.tabBar} role="group" aria-label="Gelişim bölümleri">
      {([["measurements", "Ölçümler"], ["checkins", "Haftalık kontrol"], ["photos", "Fotoğraflar"]] as const).map(([key, label]) => <button key={key} type="button" className={`${styles.tab} ${tab === key ? styles.activeTab : ""}`} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
    </div>
    {loading && <p className="v2-muted" role="status">Gelişim kayıtları yükleniyor…</p>}
    {error && <div className={styles.errorRow}><p className="v2-error" role="alert">{error}</p><button className="v2-button" type="button" onClick={() => void load()}>Tekrar dene</button></div>}

    <div hidden={tab !== "measurements"} className={styles.stack}>
      <TrendChart points={points} />
      {self && <section className="v2-card"><div className="v2-section-heading"><div><span className={styles.eyebrow}>YENİ KAYIT</span><h3>Ölçüm ekle</h3></div></div>
        <form onSubmit={saveMeasurement}><fieldset className={styles.fieldset} disabled={savingMeasure || loading}>
          <label className={`v2-field ${styles.dateField}`}>Ölçüm tarihi<input className="v2-input" type="date" name="measured_on" required defaultValue={localDate()} max={localDate()} min="1900-01-01" /></label>
          <MeasurementInputs />
          <div className={styles.formFooter}><p className="v2-muted">Çevre ölçümlerini santimetre olarak gir.</p><button className="v2-button" type="submit">{savingMeasure ? "Kaydediliyor…" : "Ölçümü kaydet"}</button></div>
        </fieldset></form><NoticeText notice={measureNotice} />
      </section>}
      <section className="v2-card"><div className="v2-section-heading"><h3>Ölçüm geçmişi</h3><span className="v2-muted">{history.length} kayıt</span></div>
        {!loading && !history.length ? <div className="v2-empty">Henüz ölçüm kaydı yok.</div> : <div className={styles.tableScroll}><table className={styles.measurementTable}><thead><tr><th>Tarih</th>{measurementKeys.map(key => <th key={key}>{measurementLabels[key]}<small>{key === "body_weight_kg" ? "kg" : "cm"}</small></th>)}</tr></thead><tbody>{history.slice(0, historyCount).map(item => <tr key={`${item.source}:${item.id}`}><td>{formatDate(item.date)}<small>{item.source === "checkin" ? "Haftalık kontrol" : item.source === "legacy" ? "Önceki kayıt" : "Ölçüm"}</small></td>{measurementKeys.map(key => <td key={key}>{item[key] == null ? "—" : numberFormat.format(Number(item[key]))}</td>)}</tr>)}</tbody></table></div>}
        {history.length > historyCount && <button className="v2-button" type="button" onClick={() => setHistoryCount(count => count + 20)}>Daha fazla kayıt göster</button>}
      </section>
    </div>

    <div hidden={tab !== "checkins"} className={styles.stack}>
      {self && <WeeklyForm athleteId={athleteId} coachId={coachId} checks={checks} photos={photos} loading={loading} onSaved={load} />}
      <section className="v2-card"><div className="v2-section-heading"><div><span className={styles.eyebrow}>HAFTALIK KONTROL</span><h3>{self ? "Koçunla gelişimini takip et" : "Kontroller ve geri bildirim"}</h3></div></div>
        {!loading && !checks.length && <div className="v2-empty">Henüz haftalık kontrol gönderilmedi.</div>}
        <div className={styles.checkinList}>{checks.map(item => <CheckinCard key={item.id} item={item} canReview={!self && item.coach_id === viewerId} viewerId={viewerId} onSaved={load} />)}</div>
        {legacy.length > 0 && <details className={styles.details}><summary>Önceki sürümden kayıtlar ({legacy.length})</summary><div className={styles.checkinList}>{legacy.map(item => <article className={styles.legacyCard} key={item.id}><strong>{formatDate(item.log_date)}</strong><p>{item.payload?.weight != null ? `${numberFormat.format(Number(item.payload.weight))} kg` : "Kilo girilmedi"}{item.payload?.waist != null ? ` · Bel ${numberFormat.format(Number(item.payload.waist))} cm` : ""}</p>{typeof item.payload?.notes === "string" && <p className={styles.notes}>{item.payload.notes}</p>}</article>)}</div></details>}
      </section>
    </div>

    <div hidden={tab !== "photos"}><PhotoPanel athleteId={athleteId} coachId={coachId} self={self} photos={photos} loading={loading} visible={tab === "photos"} onSaved={load} /></div>
  </div>;
}

function WeeklyForm({ athleteId, coachId, checks, photos, loading, onSaved }: { athleteId: string; coachId?: string; checks: Checkin[]; photos: Photo[]; loading: boolean; onSaved: () => Promise<void> }) {
  const [date, setDate] = useState(localDate());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const pending = useRef(false);
  const existing = checks.find(item => item.coach_id === coachId && item.check_in_date === date);
  const reviewed = existing?.status === "reviewed";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!coachId || reviewed || pending.current) return;
    const form = new FormData(event.currentTarget);
    pending.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const values = validateWeeklyCheckin(form);
      const check_in_date = validPastDate(date, localDate());
      const payload = { ...values, photo_ids: photos.filter(photo => photo.taken_on === check_in_date).map(photo => photo.id) };
      const supabase = createClient();
      const change = existing
        ? supabase.from("check_ins").update(payload).eq("id", existing.id).eq("athlete_id", athleteId).eq("coach_id", coachId).eq("status", "pending")
        : supabase.from("check_ins").insert({ ...payload, athlete_id: athleteId, coach_id: coachId, check_in_date, status: "pending", coach_feedback: "", reviewed_at: null });
      const { data, error } = await change.select("id").single();
      if (error || !data) {
        if (error?.code === "23505") { await onSaved(); throw new Error("Bu tarih için bir kontrol zaten var. Kaydını yükledik; yeniden kontrol et."); }
        throw new Error("Haftalık kontrol kaydedilemedi. Koçun bu kaydı değerlendirmiş olabilir; yenileyip tekrar dene.");
      }
      setNotice({ text: existing ? "Haftalık kontrolün güncellendi." : "Haftalık kontrolün koçuna iletildi." });
      await onSaved();
    } catch (cause) {
      setNotice({ text: cause instanceof Error ? cause.message : "Haftalık kontrol kaydedilemedi.", error: true });
    } finally { setBusy(false); pending.current = false; }
  }
  return <section className="v2-card"><div className="v2-section-heading"><div><span className={styles.eyebrow}>HAFTAN NASIL GEÇTİ?</span><h3>Haftalık kontrolünü doldur</h3></div></div>
    {!coachId ? <div className="v2-empty">Haftalık kontrol göndermek için hesabının bir koça bağlanması gerekiyor. Ölçümlerini ve fotoğraflarını kaydetmeye devam edebilirsin.</div> : <>
      <label className={`v2-field ${styles.dateField}`}>Kontrol tarihi<input className="v2-input" type="date" value={date} onChange={event => { setDate(event.target.value); setNotice(null); }} max={localDate()} min="1900-01-01" disabled={busy} /></label>
      {reviewed && <p className="v2-muted">Bu kontrol değerlendirildi. Koçunun geri bildirimini aşağıda görebilirsin. Yeni bir kontrol için başka bir tarih seç.</p>}
      <form key={`${date}:${existing?.id ?? "new"}`} onSubmit={submit}><fieldset className={styles.fieldset} disabled={busy || loading || reviewed}>
        <MeasurementInputs defaults={existing ? { ...existing, body_weight_kg: existing.body_weight ?? undefined } : undefined} />
        <div className={styles.weeklyInputs}>
          <label className="v2-field">Antrenman uyumu<select className="v2-input" name="training_adherence" required defaultValue={existing?.training_adherence ?? ""}><option value="" disabled>1–10 arasında seç</option>{Array.from({ length: 10 }, (_, i) => i + 1).map(value => <option key={value} value={value}>{value} / 10{value === 1 ? " · Çok düşük" : value === 10 ? " · Tam uyum" : ""}</option>)}</select></label>
          <label className="v2-field">Beslenme uyumu<select className="v2-input" name="nutrition_adherence" required defaultValue={existing?.nutrition_adherence ?? ""}><option value="" disabled>1–10 arasında seç</option>{Array.from({ length: 10 }, (_, i) => i + 1).map(value => <option key={value} value={value}>{value} / 10{value === 1 ? " · Çok düşük" : value === 10 ? " · Tam uyum" : ""}</option>)}</select></label>
          <label className="v2-field">Ortalama uyku (saat)<input className="v2-input" name="sleep_hours_avg" type="number" inputMode="decimal" min="0" max="24" step="0.1" required defaultValue={existing?.sleep_hours_avg ?? ""} placeholder="Gecelik ortalama" /></label>
        </div>
        <label className="v2-field">Koçuna not<textarea className="v2-input" name="notes" rows={4} maxLength={3000} defaultValue={existing?.notes ?? ""} placeholder="Enerjin, zorlandığın hareketler, beslenme ve bu haftayla ilgili paylaşmak istediklerin…" /></label>
        <div className={styles.formFooter}><p className="v2-muted">Aynı tarihe ait fotoğrafların bu kontrolle ilişkilendirilir.</p><button className="v2-button" type="submit">{busy ? "Kaydediliyor…" : existing ? "Kontrolü güncelle" : "Kontrolü gönder"}</button></div>
      </fieldset></form>
    </>}
    <NoticeText notice={notice} />
  </section>;
}

function CheckinCard({ item, canReview, viewerId, onSaved }: { item: Checkin; canReview: boolean; viewerId: string; onSaved: () => Promise<void> }) {
  const [feedback, setFeedback] = useState(item.coach_feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const pending = useRef(false);
  useEffect(() => { setFeedback(item.coach_feedback ?? ""); }, [item.coach_feedback]);
  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canReview || pending.current) return;
    if (!feedback.trim()) { setNotice({ text: "Sporcuna bir geri bildirim yaz.", error: true }); return; }
    pending.current = true; setBusy(true); setNotice(null);
    try {
      const { data, error } = await createClient().from("check_ins").update({ coach_feedback: feedback.trim(), status: "reviewed", reviewed_at: new Date().toISOString() }).eq("id", item.id).eq("coach_id", viewerId).eq("athlete_id", item.athlete_id).select("id").single();
      if (error || !data) throw new Error("Geri bildirim kaydedilemedi. Tekrar dene.");
      setNotice({ text: "Geri bildirimin kaydedildi." });
      await onSaved();
    } catch (cause) { setNotice({ text: cause instanceof Error ? cause.message : "Geri bildirim kaydedilemedi.", error: true }); }
    finally { setBusy(false); pending.current = false; }
  }
  return <details className={styles.checkinCard} open={item.status === "pending"}>
    <summary><strong>{formatDate(item.check_in_date)}</strong><span className={item.status === "reviewed" ? styles.reviewed : styles.pending}>{item.status === "reviewed" ? "Değerlendirildi" : "Koç değerlendirmesi bekliyor"}</span></summary>
    <div className={styles.checkinBody}>
      <div className={styles.checkinMetrics}><span><small>Kilo</small><strong>{item.body_weight == null ? "—" : `${numberFormat.format(Number(item.body_weight))} kg`}</strong></span><span><small>Antrenman</small><strong>{item.training_adherence}/10</strong></span><span><small>Beslenme</small><strong>{item.nutrition_adherence}/10</strong></span><span><small>Uyku</small><strong>{numberFormat.format(Number(item.sleep_hours_avg))} sa</strong></span></div>
      <p className="v2-muted">{(["waist_cm", "chest_cm", "arm_cm", "leg_cm"] as const).filter(key => item[key] != null).map(key => `${measurementLabels[key]} ${numberFormat.format(Number(item[key]))} cm`).join(" · ") || "Çevre ölçümü eklenmedi."}</p>
      {item.notes && <div className={styles.notes}><small className="v2-muted">Sporcu notu</small><p>{item.notes}</p></div>}
      {item.coach_feedback && <div className={styles.feedback}><span className={styles.eyebrow}>KOÇ GERİ BİLDİRİMİ</span><p>{item.coach_feedback}</p>{item.reviewed_at && <small className="v2-muted">{formatDate(item.reviewed_at)}</small>}</div>}
      {canReview && <form onSubmit={review}><label className="v2-field">{item.status === "reviewed" ? "Geri bildirimini düzenle" : "Geri bildirim yaz"}<textarea className="v2-input" value={feedback} onChange={event => setFeedback(event.target.value)} disabled={busy} required maxLength={3000} rows={3} placeholder="Bu haftanın değerlendirmesi ve gelecek haftanın odağı…" /></label><div className={styles.formFooter}><button className="v2-button" type="submit" disabled={busy || !feedback.trim()}>{busy ? "Kaydediliyor…" : "Değerlendirmeyi kaydet"}</button></div><NoticeText notice={notice} /></form>}
    </div>
  </details>;
}

function PhotoPanel({ athleteId, coachId, self, photos, loading, visible, onSaved }: { athleteId: string; coachId?: string; self: boolean; photos: Photo[]; loading: boolean; visible: boolean; onSaved: () => Promise<void> }) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [urlError, setUrlError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [angle, setAngle] = useState<PhotoAngle>("front");
  const [beforeId, setBeforeId] = useState("");
  const [afterId, setAfterId] = useState("");
  const [showCount, setShowCount] = useState(6);
  const operation = useRef(false);
  const urlVersion = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);

  const refreshUrls = useCallback(async () => {
    const version = ++urlVersion.current;
    if (!photos.length || !visible) { if (!photos.length) setUrls({}); return; }
    setUrlError("");
    try {
      const { data, error } = await createClient().storage.from("progress-photos").createSignedUrls(photos.map(photo => photo.storage_path), 600);
      if (version !== urlVersion.current) return;
      if (error || !data) throw new Error();
      const next: Record<string, string> = {};
      for (const item of data) if (item.path && item.signedUrl && !item.error) next[item.path] = item.signedUrl;
      setUrls(next);
      if (Object.keys(next).length < photos.length) setUrlError("Bazı fotoğraflar açılmadı. Fotoğrafları yenilemeyi dene.");
    } catch { if (version === urlVersion.current) setUrlError("Fotoğraflar açılmadı. Tekrar dene."); }
  }, [photos, visible]);

  useEffect(() => {
    void refreshUrls();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refreshUrls(); }, 8 * 60 * 1000);
    return () => { urlVersion.current++; window.clearInterval(timer); };
  }, [refreshUrls]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!self || operation.current) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const file = fileInput.current?.files?.[0];
    if (!file) { setNotice({ text: "Yüklemek için bir fotoğraf seç.", error: true }); return; }
    operation.current = true; setBusy(true); setNotice(null);
    let uploadedPath: string | null = null;
    try {
      const extension = validateProgressPhoto(file);
      const taken_on = validPastDate(form.get("taken_on"), localDate());
      const selectedAngle = String(form.get("angle"));
      if (!(selectedAngle in photoAngles)) throw new Error("Fotoğraf açısını seç.");
      const note = String(form.get("note") ?? "").trim();
      if (note.length > 500) throw new Error("Fotoğraf notu en fazla 500 karakter olabilir.");
      const path = `${athleteId}/${crypto.randomUUID()}.${extension}`;
      const supabase = createClient();
      const result = await supabase.storage.from("progress-photos").upload(path, file, { contentType: file.type, cacheControl: "0", upsert: false });
      if (result.error || !result.data) throw new Error("Fotoğraf yüklenemedi. Dosya biçimini, boyutunu ve bağlantını kontrol et.");
      uploadedPath = result.data.path;
      const { data, error } = await supabase.from("progress_photos").insert({ athlete_id: athleteId, coach_id: coachId ?? null, taken_on, angle: selectedAngle, storage_path: path, file_name: file.name.slice(0, 255), mime_type: file.type, file_size_bytes: file.size, note: note || null }).select("id").single();
      if (error || !data) throw new Error("Fotoğraf kaydı tamamlanamadı. Tekrar dene.");
      uploadedPath = null;
      formElement.reset();
      setNotice({ text: "Gelişim fotoğrafın kaydedildi." });
      await onSaved();
    } catch (cause) {
      if (uploadedPath) await createClient().storage.from("progress-photos").remove([uploadedPath]).catch(() => undefined);
      setNotice({ text: cause instanceof Error ? cause.message : "Fotoğraf kaydedilemedi.", error: true });
    } finally { operation.current = false; setBusy(false); }
  }

  async function remove(photo: Photo) {
    if (!self || operation.current) return;
    operation.current = true; setDeleting(photo.id); setNotice(null);
    try {
      const supabase = createClient();
      const storage = await supabase.storage.from("progress-photos").remove([photo.storage_path]);
      if (storage.error) throw new Error("Fotoğraf silinemedi. Tekrar dene.");
      const { data, error } = await supabase.from("progress_photos").delete().eq("id", photo.id).eq("athlete_id", athleteId).select("id").single();
      if (error || !data) throw new Error("Fotoğraf dosyası silindi ancak kayıt kaldırılamadı. Silmeyi yeniden dene.");
      setConfirmId(null); setNotice({ text: "Fotoğraf silindi." }); await onSaved();
    } catch (cause) { setNotice({ text: cause instanceof Error ? cause.message : "Fotoğraf silinemedi.", error: true }); }
    finally { operation.current = false; setDeleting(null); }
  }

  const anglePhotos = photos.filter(photo => photo.angle === angle);
  const before = anglePhotos.find(photo => photo.id === beforeId) ?? anglePhotos[anglePhotos.length - 1];
  const after = anglePhotos.find(photo => photo.id === afterId) ?? anglePhotos[0];

  const photoImage = (photo: Photo, caption: string) => <figure className={styles.photoFigure}>{urls[photo.storage_path] ? <img src={urls[photo.storage_path]} alt={`${formatDate(photo.taken_on)} tarihli ${photoAngles[photo.angle].toLocaleLowerCase("tr-TR")} gelişim fotoğrafı`} loading="lazy" onError={() => setUrlError("Fotoğraf bağlantısı yenilenmeli. Fotoğrafları yenile düğmesine dokun.")} /> : <div className={styles.photoPlaceholder}>Fotoğraf yükleniyor</div>}<figcaption><span>{caption}</span><strong>{formatDate(photo.taken_on)}</strong></figcaption></figure>;

  return <div className={styles.stack}>
    <section className="v2-card"><div className="v2-section-heading"><div><span className={styles.eyebrow}>GÖRSEL GELİŞİM</span><h3>Değişimini karşılaştır</h3></div><select className="v2-input" aria-label="Karşılaştırılacak fotoğraf açısı" value={angle} onChange={event => { setAngle(event.target.value as PhotoAngle); setBeforeId(""); setAfterId(""); }}>{(Object.keys(photoAngles) as PhotoAngle[]).map(key => <option key={key} value={key}>{photoAngles[key]} görünüm</option>)}</select></div>
      <p className="v2-muted">Fotoğraflarını yalnızca sen ve hesabına bağlı koçların görebilir.</p>
      {urlError && <div className={styles.errorRow}><p className="v2-error" role="alert">{urlError}</p><button className="v2-button" type="button" onClick={() => void refreshUrls()}>Fotoğrafları yenile</button></div>}
      {!loading && anglePhotos.length < 2 ? <div className="v2-empty">Karşılaştırma için aynı açıdan iki farklı fotoğraf gerekli.{anglePhotos.length === 1 && " İlk fotoğrafın aşağıda kayıtlı."}</div> : before && after && <>
        <div className={styles.compareSelectors}>{[["İlk fotoğraf", before.id, setBeforeId], ["İkinci fotoğraf", after.id, setAfterId]].map(([label, selected, setSelected]) => <label className="v2-field" key={String(label)}>{String(label)}<select className="v2-input" value={String(selected)} onChange={event => (setSelected as (value: string) => void)(event.target.value)}>{anglePhotos.map((photo, index) => <option key={photo.id} value={photo.id}>{formatDate(photo.taken_on)}{photo.note ? ` · ${photo.note.slice(0, 30)}` : ` · Fotoğraf ${anglePhotos.length - index}`}</option>)}</select></label>)}</div>
        {before.id === after.id && <p className="v2-muted">Değişimi karşılaştırmak için iki farklı fotoğraf seç.</p>}
        <div className={styles.photoComparison}>{photoImage(before, "İlk fotoğraf")}{photoImage(after, "İkinci fotoğraf")}</div>
      </>}
    </section>

    {self && <section className="v2-card"><div className="v2-section-heading"><h3>Gelişim fotoğrafı ekle</h3></div><form onSubmit={upload}><fieldset className={styles.fieldset} disabled={busy || !!deleting || loading}>
      <div className={styles.weeklyInputs}><label className="v2-field">Çekim tarihi<input className="v2-input" type="date" name="taken_on" defaultValue={localDate()} max={localDate()} min="1900-01-01" required /></label><label className="v2-field">Görünüm<select className="v2-input" name="angle" defaultValue="front">{(Object.keys(photoAngles) as PhotoAngle[]).map(key => <option key={key} value={key}>{photoAngles[key]}</option>)}</select></label></div>
      <label className={`v2-field ${styles.uploadField}`}>Fotoğraf seç<input ref={fileInput} type="file" name="photo" accept="image/jpeg,image/png,image/webp" required /><span className="v2-muted">JPG, PNG veya WebP · En fazla 5 MB</span></label>
      <label className="v2-field">Not <span className="v2-muted">· isteğe bağlı</span><input className="v2-input" name="note" maxLength={500} placeholder="Bu fotoğrafla ilgili kısa bir not" /></label>
      <div className={styles.formFooter}><button className="v2-button" type="submit">{busy ? "Fotoğraf yükleniyor…" : "Fotoğrafı kaydet"}</button></div>
    </fieldset></form></section>}
    <NoticeText notice={notice} />

    <section className="v2-card"><div className="v2-section-heading"><h3>Fotoğraf geçmişi</h3><span className="v2-muted">{photos.length} fotoğraf</span></div>{!loading && !photos.length && <div className="v2-empty">Henüz gelişim fotoğrafı eklenmedi.</div>}
      <div className={styles.photoGrid}>{photos.slice(0, showCount).map(photo => <article className={styles.photoItem} key={photo.id}>{photoImage(photo, `${photoAngles[photo.angle]} görünüm`)}{photo.note && <p className={styles.notes}>{photo.note}</p>}{self && <div className={styles.photoActions}>{confirmId === photo.id ? <><span>Bu fotoğraf silinsin mi?</span><button className={styles.dangerButton} type="button" disabled={busy || !!deleting} onClick={() => void remove(photo)}>{deleting === photo.id ? "Siliniyor…" : "Fotoğrafı sil"}</button><button className="v2-button" type="button" disabled={!!deleting} onClick={() => setConfirmId(null)}>Vazgeç</button></> : <button className={styles.textButton} type="button" disabled={busy || !!deleting} onClick={() => setConfirmId(photo.id)}>Sil</button>}</div>}</article>)}</div>
      {photos.length > showCount && <button className="v2-button" type="button" onClick={() => setShowCount(count => count + 6)}>Daha fazla fotoğraf göster</button>}
    </section>
  </div>;
}
