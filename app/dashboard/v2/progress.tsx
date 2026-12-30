"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { canSubmitWeeklyCheckin, isIstanbulSunday } from "@/lib/coaching/checkin-window";
import { formatDate, localDate } from "@/lib/coaching/types";
import { measurementLabels, measurementLimits, photoAngles, trendValues, validPastDate, validateMeasurements, validateProgressPhoto, validateWeeklyCheckin, adherenceScoreForForm } from "@/lib/coaching/progress";
import type { MeasurementFields, MeasurementKey, PhotoAngle, ProgressPoint } from "@/lib/coaching/progress";
import { Icon } from "./icons";
import styles from "./care.module.css";

type Measurement = MeasurementFields & { id: string; measured_on: string; created_at: string; coach_evaluation_note: string | null };
type Checkin = {
  id: string; coach_id: string; athlete_id: string; check_in_date: string;
  body_weight: number | null; waist_cm: number | null; chest_cm: number | null; arm_cm: number | null; leg_cm: number | null;
  nutrition_adherence: number; training_adherence: number; adherence_scale: number; sleep_hours_avg: number;
  photo_ids: string[]; notes: string | null; status: "pending" | "reviewed"; coach_feedback: string; reviewed_at: string | null; coach_viewed_at: string | null; created_at: string;
};
type LegacyCheckin = { id: string; log_date: string; payload: { weight?: number; waist?: number; notes?: string } };
type Photo = { id: string; taken_on: string; angle: PhotoAngle; storage_path: string; note: string | null; created_at: string };
type Notice = { text: string; error?: boolean } | null;
type ProgressProps = { athleteId: string; viewerId: string; coachId?: string; initialTab?: "measurements" | "checkins" | "photos"; focusCheckinId?: string | null };
const measurementKeys = Object.keys(measurementLabels) as MeasurementKey[];
const numberFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const checkinColumns = "id,coach_id,athlete_id,check_in_date,body_weight,waist_cm,chest_cm,arm_cm,leg_cm,nutrition_adherence,training_adherence,adherence_scale,sleep_hours_avg,photo_ids,notes,status,coach_feedback,reviewed_at,coach_viewed_at,created_at";

function NoticeText({ notice }: { notice: Notice }) {
  return notice ? <div className={notice.error ? styles.noticeError : styles.success} role={notice.error ? "alert" : "status"}>{!notice.error && <Icon name="check" width={19} height={19} />}<span>{notice.text}</span></div> : null;
}

function MeasurementInputs({ defaults, compact = false }: { defaults?: Partial<MeasurementFields>; compact?: boolean }) {
  const field = (key: MeasurementKey) => <label className={styles.measurementField} key={key}>
    <span className={styles.inputLabel}>{measurementLabels[key]}<small>{key === "body_weight_kg" ? "Zorunlu" : "İsteğe bağlı"}</small></span>
    <span className={styles.inputWithUnit}><input className="v2-input" aria-label={`${measurementLabels[key]} (${key === "body_weight_kg" ? "kg" : "cm"})`} name={key} type="number" inputMode="decimal" min="0.1" step="0.1" max={measurementLimits[key]} required={key === "body_weight_kg"} defaultValue={defaults?.[key] ?? ""} placeholder={key === "body_weight_kg" ? "Kilonu gir" : "—"} /><span aria-hidden="true">{key === "body_weight_kg" ? "kg" : "cm"}</span></span>
  </label>;
  if (!compact) return <div className={styles.measurementInputs}>{measurementKeys.map(field)}</div>;
  return <>
    <div className={styles.measurementInputs}>{field("body_weight_kg")}</div>
    <details className={styles.details}><summary>İsteğe bağlı çevre ölçümleri · Aç / Kapat</summary>
      <div className={styles.measurementInputs} style={{marginTop:12}}>{measurementKeys.filter(key => key !== "body_weight_kg").map(field)}</div>
    </details>
  </>;
}

function AdherenceScale({ name, label, description, defaultValue }: { name: "training_adherence" | "nutrition_adherence"; label: string; description: string; defaultValue?: number }) {
  const [value, setValue] = useState(defaultValue);
  const id = useId();
  return <fieldset className={styles.adherenceScale}>
    <legend><span>{label}</span><span className={value ? styles.scaleSelected : styles.scaleUnselected}>{value ? `${value} / 5` : "Puanını seç"}</span></legend>
    <p id={`${id}-help`} className={styles.fieldHelp}>{description}</p>
    <div className={styles.scaleOptions}>
      {Array.from({ length: 5 }, (_, i) => i + 1).map(score => <label className={styles.scaleOption} key={score}>
        <input type="radio" name={name} value={score} required checked={value === score} onChange={() => setValue(score)} aria-label={`${label}: ${score} / 5`} aria-describedby={`${id}-help`} />
        <span>{score}</span>
      </label>)}
    </div>
    <div className={styles.scaleEnds}><span>1 · Çok düşük uyum</span><span>5 · Tam uyum</span></div>
  </fieldset>;
}

type WeeklySummary = { weight: string; training: string; nutrition: string; sleep: string; notes: boolean };

function checkinSummary(item?: Checkin): WeeklySummary {
  return { weight: item?.body_weight == null ? "" : String(item.body_weight), training: item ? String(adherenceScoreForForm(item.training_adherence, item.adherence_scale)) : "", nutrition: item ? String(adherenceScoreForForm(item.nutrition_adherence, item.adherence_scale)) : "", sleep: item ? String(item.sleep_hours_avg) : "", notes: Boolean(item?.notes?.trim()) };
}

function displayControlDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(new Date(`${value}T12:00:00`).getTime()) ? formatDate(value) : "Tarih seç";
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
        {coordinates.length > 1 && <polyline points={coordinates.map(item => `${item.x},${item.y}`).join(" ")} fill="none" stroke="var(--v2-gold, #d4b77c)" strokeWidth="2.5" strokeLinejoin="round" />}
        {coordinates.map(item => <circle key={item.date} cx={item.x} cy={item.y} r="3.5" fill="var(--v2-gold, #d4b77c)"><title>{formatDate(item.date)}: {numberFormat.format(item.value)} {unit}</title></circle>)}
        <text x="30" y="12" fill="currentColor" fontSize="10">{numberFormat.format(max)} {unit}</text>
        {max !== min && <text x="30" y="139" fill="currentColor" fontSize="10">{numberFormat.format(min)} {unit}</text>}
      </svg>
      <div className={styles.chartDates}><span>{formatDate(first.date)}</span><span>{formatDate(last.date)}</span></div>
      <p className="v2-muted">Son {values.length} ölçüm günü · Aynı gün birden fazla ölçüm varsa son ölçüm gösterilir.</p>
    </>}
  </section>;
}

export function ProgressPanel(props: ProgressProps) {
  return <ProgressContent key={`${props.athleteId}:${props.viewerId}:${props.initialTab ?? "measurements"}`} {...props} />;
}

function ProgressContent({ athleteId, viewerId, coachId, initialTab = "measurements", focusCheckinId = null }: ProgressProps) {
  const self = athleteId === viewerId;
  const [tab, setTab] = useState<"measurements" | "checkins" | "photos">(initialTab);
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
    {initialTab === "checkins" ? tab === "photos" ? <button type="button" className="v2-button secondary" onClick={() => setTab("checkins")}>← Form Check’e dön</button> : null : <div className={styles.tabBar} role="group" aria-label="Gelişim bölümleri">
      {([["measurements", "Ölçümler"], ["checkins", "Haftalık kontrol"], ["photos", "Fotoğraflar"]] as const).map(([key, label]) => <button key={key} type="button" className={`${styles.tab} ${tab === key ? styles.activeTab : ""}`} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}
    </div>}
    {loading && <p className="v2-muted" role="status">Gelişim kayıtları yükleniyor…</p>}
    {error && <div className={styles.errorRow}><p className="v2-error" role="alert">{error}</p><button className="v2-button" type="button" onClick={() => void load()}>Tekrar dene</button></div>}

    <div hidden={tab !== "measurements"} className={styles.stack}>
      <TrendChart points={points} />
      {self && <section className={`v2-card ${styles.formSection}`}><div className={styles.sectionHeading}><span className={styles.sectionIcon}><Icon name="profile" /></span><div><h3>Yeni ölçüm ekle</h3><p>Kilonu ve çevre ölçümlerini aynı yerde takip et.</p></div></div>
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
      {self && <WeeklyForm athleteId={athleteId} coachId={coachId} checks={checks} photos={photos} loading={loading} onSaved={load} onOpenPhotos={() => setTab("photos")} />}
      <section className="v2-card"><div className="v2-section-heading"><div><span className={styles.eyebrow}>KONTROL GEÇMİŞİ</span><h3>{self ? "Gönderimlerin ve koç geri bildirimin" : "Kontroller ve geri bildirim"}</h3></div></div>
        {!loading && !checks.length && <div className="v2-empty">Henüz haftalık kontrol gönderilmedi.</div>}
        <div className={styles.checkinList}>{checks.map(item => <CheckinCard key={item.id} item={item} photos={photos.filter(photo => (Array.isArray(item.photo_ids) && item.photo_ids.includes(photo.id)) || photo.taken_on === item.check_in_date)} visible={tab === "checkins"} focused={focusCheckinId === item.id} canReview={!self && item.coach_id === viewerId} viewerId={viewerId} onSaved={load} />)}</div>
        {legacy.length > 0 && <details className={styles.details}><summary>Önceki sürümden kayıtlar ({legacy.length})</summary><div className={styles.checkinList}>{legacy.map(item => <article className={styles.legacyCard} key={item.id}><strong>{formatDate(item.log_date)}</strong><p>{item.payload?.weight != null ? `${numberFormat.format(Number(item.payload.weight))} kg` : "Kilo girilmedi"}{item.payload?.waist != null ? ` · Bel ${numberFormat.format(Number(item.payload.waist))} cm` : ""}</p>{typeof item.payload?.notes === "string" && <p className={styles.notes}>{item.payload.notes}</p>}</article>)}</div></details>}
      </section>
      {!self && initialTab === "checkins" && <PhotoPanel athleteId={athleteId} coachId={coachId} self={false} photos={photos} loading={loading} visible={tab === "checkins"} onSaved={load} />}
    </div>

    <div hidden={tab !== "photos"}><PhotoPanel athleteId={athleteId} coachId={coachId} self={self} photos={photos} loading={loading} visible={tab === "photos"} onSaved={load} /></div>
  </div>;
}

function WeeklyForm({ athleteId, coachId, checks, photos, loading, onSaved, onOpenPhotos }: { athleteId: string; coachId?: string; checks: Checkin[]; photos: Photo[]; loading: boolean; onSaved: () => Promise<void>; onOpenPhotos: () => void }) {
  const [date, setDate] = useState(localDate());
  const [isSunday, setIsSunday] = useState(() => isIstanbulSunday());
  useEffect(()=>{
    const refresh=()=>{setIsSunday(isIstanbulSunday());setDate(current=>current===localDate()?current:localDate());};
    const timer=window.setInterval(refresh,60000);
    window.addEventListener("focus",refresh);
    return()=>{window.clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [dirty, setDirty] = useState(false);
  const pending = useRef(false);
  const formId = useId();
  const existing = checks.find(item => item.coach_id === coachId && item.check_in_date === date);
  const reviewed = existing?.status === "reviewed";
  const [summary, setSummary] = useState<WeeklySummary>(() => checkinSummary(existing));
  const matchedPhotos = photos.filter(photo => photo.taken_on === date);
  const previousCheck = checks.find(item => item.coach_id === coachId);
  const formKey = `${date}:${existing?.id ?? "new"}:${existing?.status ?? "draft"}`;
  const initializedKey = useRef(formKey);

  useEffect(() => {
    if (initializedKey.current === formKey) return;
    initializedKey.current = formKey;
    setSummary(checkinSummary(existing));
    setDirty(false);
  }, [formKey, existing]);

  function readSummary(event: FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget);
    setSummary({ weight: String(form.get("body_weight_kg") ?? ""), training: String(form.get("training_adherence") ?? ""), nutrition: String(form.get("nutrition_adherence") ?? ""), sleep: String(form.get("sleep_hours_avg") ?? ""), notes: Boolean(String(form.get("notes") ?? "").trim()) });
    setDirty(true);
    setNotice(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!coachId || reviewed || pending.current) return;
    if (!isSunday || !canSubmitWeeklyCheckin(date)) {setNotice({text:"Form Check yalnızca Pazar günü, bugünün tarihi için gönderilebilir. Eski kayıtlarını görüntüleyebilirsin.",error:true});return;}
    const form = new FormData(event.currentTarget);
    pending.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const values = validateWeeklyCheckin(form);
      const check_in_date = validPastDate(date, localDate());
      const payload = { ...values, adherence_scale: 5, photo_ids: photos.filter(photo => photo.taken_on === check_in_date).map(photo => photo.id) };
      const supabase = createClient();
      const change = existing
        ? supabase.from("check_ins").update(payload).eq("id", existing.id).eq("athlete_id", athleteId).eq("coach_id", coachId).eq("status", "pending")
        : supabase.from("check_ins").insert({ ...payload, athlete_id: athleteId, coach_id: coachId, check_in_date, status: "pending", coach_feedback: "", reviewed_at: null });
      const { data, error } = await change.select("id").single();
      if (error || !data) {
        if (error?.code === "23505") { await onSaved(); throw new Error("Bu tarih için bir kontrol zaten var. Kaydını yükledik; yeniden kontrol et."); }
        throw new Error("Haftalık kontrol kaydedilemedi. Koçun bu kaydı değerlendirmiş olabilir; yenileyip tekrar dene.");
      }
      setNotice({ text: existing ? "Haftalık kontrolün güncellendi. Koçun güncel bilgilerini görebilir." : "Haftalık kontrolün gönderildi. Koçunun değerlendirmesi burada görünecek." });
      setDirty(false);
      await onSaved();
    } catch (cause) {
      setNotice({ text: cause instanceof Error ? cause.message : "Haftalık kontrol kaydedilemedi.", error: true });
    } finally { setBusy(false); pending.current = false; }
  }

  const validWeight = summary.weight.trim() !== "" && Number(summary.weight) > 0 && Number(summary.weight) <= measurementLimits.body_weight_kg;
  const validTraining = Number(summary.training) >= 1 && Number(summary.training) <= 5;
  const validNutrition = Number(summary.nutrition) >= 1 && Number(summary.nutrition) <= 5;
  const validSleep = summary.sleep.trim() !== "" && Number(summary.sleep) >= 0 && Number(summary.sleep) <= 24;
  const requiredCount = [validWeight, validTraining, validNutrition, validSleep].filter(Boolean).length;
  const status = loading ? "Kontrol yükleniyor" : reviewed ? "Değerlendirildi" : dirty ? "Gönderilmemiş değişiklikler" : existing?.coach_viewed_at ? "Koç formu görüntüledi" : existing ? "Koç değerlendirmesi bekliyor" : "Henüz gönderilmedi";

  return <section className={styles.weeklyWorkspace} aria-label="Haftalık kontrol formu">
    <header className={styles.checkinHero}>
      <div className={styles.checkinHeroCopy}><span className={styles.eyebrow}>HER PAZAR · FORM CHECK</span><h2>Haftalık formunu gönder.</h2><p>1. Kilonu gir · 2. Antrenman ve beslenme uyumunu seç · 3. Uykunu yaz · 4. Gönder. Fotoğraf ve çevre ölçümleri isteğe bağlıdır.</p><span className={`${styles.formStatus} ${reviewed ? styles.statusReviewed : ""}`}><Icon name={reviewed ? "check" : "progress"} width={16} height={16} />{status}</span></div>
       <div className={styles.checkinDate}><span>Bu haftanın kontrol tarihi</span><strong>{formatDate(date)}</strong></div>
    </header>
    <div className={styles.weekOverview}>
      <div><span>Son gönderim</span><strong>{loading ? "Yükleniyor…" : previousCheck ? formatDate(previousCheck.check_in_date) : "Henüz yok"}</strong></div>
      <div><span>Seçili kontrol</span><strong>{loading ? "Yükleniyor…" : reviewed ? "Değerlendirildi" : existing ? "Gönderildi" : "Yeni kontrol"}</strong></div>
      <div><span>Bu tarihe ait fotoğraflar</span><strong>{matchedPhotos.length ? `${matchedPhotos.length} fotoğraf` : "Henüz eklenmedi"}</strong></div>
    </div>
    <NoticeText notice={notice} />
    {!isSunday && <div className={styles.reviewedBanner}><Icon name="calendar"/><div><strong>Form Check gönderimi yalnızca Pazar günleri açık.</strong><p>Bugün form gönderemezsin. Önceki kontrollerini ve koç geri bildirimlerini inceleyebilirsin.</p></div></div>}
    {!coachId ? <div className={`v2-card ${styles.disconnectedState}`}><Icon name="people" width={28} height={28} /><div><h3>Koç bağlantını bekliyoruz.</h3><p>Haftalık kontrol göndermek için hesabının bir koça bağlanması gerekiyor. Ölçümlerini ve fotoğraflarını kaydetmeye devam edebilirsin.</p></div></div> : <>
      {reviewed && <div className={styles.reviewedBanner}><Icon name="check" /><div><strong>Koçun bu kontrolü değerlendirdi.</strong><p>Geri bildirimini aşağıdaki kontrol geçmişinden okuyabilirsin. Bir sonraki kontrolü gelecek Pazar günü gönderebilirsin.</p></div></div>}
      <div className={styles.weeklyLayout}>
        <form id={formId} key={formKey} className={styles.weeklyForm} onSubmit={submit} onChange={readSummary}>
          <fieldset className={styles.fieldset} disabled={busy || loading || reviewed || !isSunday || date !== localDate()}>
            <section className={`v2-card ${styles.formSection}`}>
              <div className={styles.sectionHeading}><span className={styles.sectionIcon}><Icon name="profile" /></span><div><h3>Ölçümlerin</h3><p>Güncel kilonu gir. Diğer ölçümleri istersen ekleyebilirsin.</p></div></div>
              <MeasurementInputs compact defaults={existing ? { ...existing, body_weight_kg: existing.body_weight ?? undefined } : undefined} />
            </section>
            <section className={`v2-card ${styles.formSection}`}>
              <div className={styles.sectionHeading}><span className={styles.sectionIcon}><Icon name="training" /></span><div><h3>Program uyumun</h3><p>Bu hafta planına ne kadar uyabildiğini değerlendir.</p></div></div>
              <AdherenceScale name="training_adherence" label="Antrenman uyumu" description="Planlanan antrenmanlarını tamamlama düzeyin." defaultValue={existing ? adherenceScoreForForm(existing.training_adherence, existing.adherence_scale) : undefined} />
              <AdherenceScale name="nutrition_adherence" label="Beslenme uyumu" description="Beslenme planını uygulama düzeyin." defaultValue={existing ? adherenceScoreForForm(existing.nutrition_adherence, existing.adherence_scale) : undefined} />
            </section>
            <section className={`v2-card ${styles.formSection}`}>
              <div className={styles.sectionHeading}><span className={styles.sectionIcon}><Icon name="moon" /></span><div><h3>Uyku ve haftanın notu</h3><p>Koçunun bilmesini istediğin detayları burada paylaş.</p></div></div>
              <label className={`v2-field ${styles.sleepField}`}>Ortalama uyku<span className={styles.inputWithUnit}><input className="v2-input" name="sleep_hours_avg" aria-label="Ortalama uyku (saat)" type="number" inputMode="decimal" min="0" max="24" step="0.1" required defaultValue={existing?.sleep_hours_avg ?? ""} placeholder="Gecelik ortalama" /><span aria-hidden="true">saat</span></span><span className={styles.fieldHelp}>Bu haftaki gecelik ortalama uyku süren.</span></label>
              <label className="v2-field">Koçuna not <span className={styles.optionalLabel}>İsteğe bağlı</span><textarea className="v2-input" name="notes" rows={5} maxLength={3000} defaultValue={existing?.notes ?? ""} placeholder="Enerjin, zorlandığın hareketler, beslenme ve bu haftayla ilgili paylaşmak istediklerin…" /></label>
            </section>
          </fieldset>
        </form>
        <aside className={styles.submitSummary} aria-label="Kontrol gönderim özeti">
          <div className={`v2-card ${styles.summaryCard}`}>
            <span className={styles.eyebrow}>{reviewed ? "GÖNDERİLEN KONTROL" : "GÖNDERMEDEN ÖNCE"}</span><h3>Haftanın özeti</h3><p className={styles.summaryDate}>{displayControlDate(date)}</p>
            <dl className={styles.summaryValues}>
              <div><dt>Kilo</dt><dd>{validWeight ? `${numberFormat.format(Number(summary.weight))} kg` : "Bekleniyor"}</dd></div>
              <div><dt>Antrenman uyumu</dt><dd>{validTraining ? `${summary.training} / 5` : "Seçilmedi"}</dd></div>
              <div><dt>Beslenme uyumu</dt><dd>{validNutrition ? `${summary.nutrition} / 5` : "Seçilmedi"}</dd></div>
              <div><dt>Ortalama uyku</dt><dd>{validSleep ? `${numberFormat.format(Number(summary.sleep))} saat` : "Bekleniyor"}</dd></div>
              <div><dt>Koçuna not</dt><dd>{summary.notes ? "Eklendi" : "Eklenmedi"}</dd></div>
            </dl>
            {!reviewed && <div className={styles.completionHint}><span>{requiredCount}/4 temel bilgi tamamlandı</span><progress value={requiredCount} max={4} aria-label="Tamamlanan zorunlu kontrol bilgileri" /></div>}
            <div className={styles.summaryPhotos}><Icon name="camera" width={18} height={18} /><p>{matchedPhotos.length ? `${matchedPhotos.length} fotoğraf bu kontrolle ilişkilendirilecek.` : "Bu tarih için fotoğraf yok. Fotoğraflar bölümünden ekleyebilirsin."}</p></div>
            <button type="button" className="v2-button secondary" onClick={onOpenPhotos}><Icon name="camera" width={17} height={17}/>Fotoğraf {matchedPhotos.length ? "ekle veya görüntüle" : "ekle"}</button>
             <button className="v2-button" type="submit" form={formId} disabled={busy || loading || reviewed || !isSunday || date !== localDate()}>{busy ? "Gönderiliyor…" : reviewed ? "Kontrol değerlendirildi" : existing ? "Kontrolü güncelle" : "Kontrolü gönder"}{!busy && !reviewed && <Icon name="check" width={18} height={18} />}</button>
            <p className={styles.submitHelp}>{reviewed ? "Değerlendirilen kontrolün kayıtlı olarak saklanır." : existing ? "Koçun değerlendirmeden önce bilgilerini güncelleyebilirsin." : "Form kontrolü her Pazar yapılır. Gönderdiğinde koçun değerlendirmeye alır."}</p>
            {dirty && !reviewed && <p className={styles.unsentNote}>Değişikliklerin henüz gönderilmedi.</p>}
          </div>
        </aside>
      </div>
    </>}
  </section>;
}

function CheckinCard({ item, photos, visible, focused, canReview, viewerId, onSaved }: { item: Checkin; photos: Photo[]; visible: boolean; focused: boolean; canReview: boolean; viewerId: string; onSaved: () => Promise<void> }) {
  const [feedback, setFeedback] = useState(item.coach_feedback ?? "");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const pending = useRef(false);
  const [viewedAt, setViewedAt] = useState<string | null>(item.coach_viewed_at);
  const marking = useRef(false);
  const detailRef = useRef<HTMLDetailsElement>(null);
  const [expanded, setExpanded] = useState(focused || item.status === "pending");
  useEffect(() => { if (focused) { detailRef.current?.scrollIntoView({behavior:"smooth",block:"center"}); } }, [focused]);
  useEffect(() => { setFeedback(item.coach_feedback ?? ""); }, [item.coach_feedback]);
  useEffect(() => { setViewedAt(item.coach_viewed_at); }, [item.coach_viewed_at]);
  async function markViewed() {
    if (!canReview || viewedAt || marking.current) return;
    marking.current = true;
    const {data,error} = await createClient().rpc("mark_checkin_viewed",{p_checkin_id:item.id});
    marking.current = false;
    if (error) { setNotice({text:"Form görüntülenme bilgisi kaydedilemedi.",error:true}); return; }
    if (data) {setViewedAt(String(data)); void onSaved();}
  }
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
  return <details ref={detailRef} className={styles.checkinCard} open={focused || item.status === "pending"} onToggle={event => {setExpanded(event.currentTarget.open); if(event.currentTarget.open && canReview) void markViewed();}}>
    <summary><strong>{formatDate(item.check_in_date)}</strong><span className={item.status === "reviewed" ? styles.reviewed : styles.pending}>{item.status === "reviewed" ? "Değerlendirildi" : viewedAt ? "Koç formu görüntüledi" : "Koç değerlendirmesi bekliyor"}</span></summary>
    <div className={styles.checkinBody}>
      {viewedAt && <p className="v2-muted" role="status">✓ Koç formu görüntüledi · {new Date(viewedAt).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})}</p>}
      {canReview && !viewedAt && <button type="button" className="v2-button secondary" onClick={() => void markViewed()} disabled={marking.current}>✓ Forma baktım · Görüntülendi olarak işaretle</button>}
      {canReview && <p className="v2-muted">Formu açtığında görüntülendi bilgisi otomatik kaydedilir. İstersen yukarıdaki düğmeyle de işaretleyebilirsin. Değerlendirme ayrı kaydedilir.</p>}
      <div className={styles.checkinMetrics}><span><small>Kilo</small><strong>{item.body_weight == null ? "—" : `${numberFormat.format(Number(item.body_weight))} kg`}</strong></span><span><small>Antrenman</small><strong>{item.training_adherence}/{item.adherence_scale}</strong></span><span><small>Beslenme</small><strong>{item.nutrition_adherence}/{item.adherence_scale}</strong></span><span><small>Uyku</small><strong>{numberFormat.format(Number(item.sleep_hours_avg))} sa</strong></span></div>
      <p className="v2-muted">{(["waist_cm", "chest_cm", "arm_cm", "leg_cm"] as const).filter(key => item[key] != null).map(key => `${measurementLabels[key]} ${numberFormat.format(Number(item[key]))} cm`).join(" · ") || "Çevre ölçümü eklenmedi."}</p>
      {item.notes && <div className={styles.notes}><small className="v2-muted">Sporcu notu</small><p>{item.notes}</p></div>}
      <CheckinPhotos photos={photos} visible={visible && (expanded || focused)} />
      {item.coach_feedback && <div className={styles.feedback}><span className={styles.eyebrow}>KOÇ GERİ BİLDİRİMİ</span><p>{item.coach_feedback}</p>{item.reviewed_at && <small className="v2-muted">{formatDate(item.reviewed_at)}</small>}</div>}
      {canReview && <form onSubmit={review}><label className="v2-field">{item.status === "reviewed" ? "Geri bildirimini düzenle" : "Geri bildirim yaz"}<textarea className="v2-input" value={feedback} onChange={event => setFeedback(event.target.value)} disabled={busy} required maxLength={3000} rows={3} placeholder="Bu haftanın değerlendirmesi ve gelecek haftanın odağı…" /></label><div className={styles.formFooter}><button className="v2-button" type="submit" disabled={busy || !feedback.trim()}>{busy ? "Kaydediliyor…" : "Değerlendirmeyi kaydet"}</button></div><NoticeText notice={notice} /></form>}
    </div>
  </details>;
}

function CheckinPhotos({ photos, visible }: { photos: Photo[]; visible: boolean }) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  const key = JSON.stringify(photos.map(photo => photo.storage_path));
  useEffect(() => {
    if (!visible) return;
    const paths: string[] = JSON.parse(key);
    if (!paths.length) return;
    let active = true;
    let generation = 0;
    const refresh = async () => {
      const seq = ++generation;
      setLoading(true); setFailed(false);
      const storage = createClient().storage.from("progress-photos");
      const results = await Promise.allSettled(paths.map(async path => {
        const { data, error } = await storage.createSignedUrl(path, 600);
        if (error || !data?.signedUrl) throw new Error("Fotoğraf açılamadı");
        return [path, data.signedUrl] as const;
      }));
      if (!active || seq !== generation) return;
      const next: Record<string, string> = {};
      for (const result of results) if (result.status === "fulfilled") next[result.value[0]] = result.value[1];
      setUrls(next); setFailed(Object.keys(next).length !== paths.length); setLoading(false);
    };
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 8 * 60 * 1000);
    window.addEventListener("focus", refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [key, visible, retry]);
  return <div>
    <h4>Form kontrol fotoğrafları · {photos.length}</h4>
    {!photos.length && <p className="v2-muted">Bu form için fotoğraf kaydı bulunamadı.</p>}
    {failed && <div role="alert"><p className="v2-error">Bazı fotoğraflar açılamadı.</p><button type="button" className="v2-button secondary" onClick={() => setRetry(value => value + 1)}>Fotoğrafları yenile</button></div>}
    <div className={styles.photoGrid}>{photos.map(photo => <figure key={photo.id} className={styles.photoFigure}>
      {urls[photo.storage_path] ? <a href={urls[photo.storage_path]} target="_blank" rel="noopener noreferrer"><img src={urls[photo.storage_path]} loading="lazy" alt={`${photoAngles[photo.angle]} form fotoğrafı`} onError={() => setFailed(true)} /></a> : <div className={styles.photoPlaceholder}>{loading ? "Fotoğraf yükleniyor" : "Fotoğraf açılamadı"}</div>}
      <figcaption><span>{photoAngles[photo.angle]} görünüm</span><strong>{formatDate(photo.taken_on)}</strong></figcaption>
    </figure>)}</div>
  </div>;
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
    <section className="v2-card"><div className={styles.photoHeader}><div><span className={styles.eyebrow}>GÖRSEL GELİŞİM</span><h3>Değişimini yan yana gör.</h3></div><div className={styles.angleSwitch} role="group" aria-label="Karşılaştırılacak fotoğraf açısı">{(Object.keys(photoAngles) as PhotoAngle[]).map(key => <button key={key} type="button" aria-pressed={angle === key} onClick={() => { setAngle(key); setBeforeId(""); setAfterId(""); }}>{photoAngles[key]}</button>)}</div></div>
      <p className={styles.privacyNote}><svg width="16" height="18" viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="9" width="14" height="11" rx="2" /><path d="M6 9V6a4 4 0 0 1 8 0v3M10 13v3" /></svg>Fotoğraflarını yalnızca sen ve hesabına bağlı koçların görebilir.</p>
      {urlError && <div className={styles.errorRow}><p className="v2-error" role="alert">{urlError}</p><button className="v2-button" type="button" onClick={() => void refreshUrls()}>Fotoğrafları yenile</button></div>}
      {!loading && anglePhotos.length < 2 ? <div className={styles.photoEmpty}><Icon name="camera" /><h4>{anglePhotos.length === 1 ? "İlk fotoğrafın hazır." : "Her fotoğraf, gelişiminden bir iz."}</h4><p>Karşılaştırma için aynı açıdan iki farklı fotoğraf gerekli.{anglePhotos.length === 1 ? " Yeni bir fotoğraf eklediğinde değişimini burada görebilirsin." : " Ön, yan ve arka görünümlerini ayrı ayrı kaydedebilirsin."}</p></div> : before && after && <>
        <div className={styles.compareSelectors}>{[["İlk fotoğraf", before.id, setBeforeId], ["İkinci fotoğraf", after.id, setAfterId]].map(([label, selected, setSelected]) => <label className="v2-field" key={String(label)}>{String(label)}<select className="v2-input" value={String(selected)} onChange={event => (setSelected as (value: string) => void)(event.target.value)}>{anglePhotos.map((photo, index) => <option key={photo.id} value={photo.id}>{formatDate(photo.taken_on)}{photo.note ? ` · ${photo.note.slice(0, 30)}` : ` · Fotoğraf ${anglePhotos.length - index}`}</option>)}</select></label>)}</div>
        {before.id === after.id && <p className="v2-muted">Değişimi karşılaştırmak için iki farklı fotoğraf seç.</p>}
        <div className={styles.photoComparison}>{photoImage(before, "İlk fotoğraf")}{photoImage(after, "İkinci fotoğraf")}</div>
      </>}
    </section>

    {self && <section className={`v2-card ${styles.formSection}`}><div className={styles.sectionHeading}><span className={styles.sectionIcon}><Icon name="camera" /></span><div><h3>Gelişim fotoğrafı ekle</h3><p>Çekim tarihini ve görünümü seçerek fotoğrafını kaydet.</p></div></div><form onSubmit={upload}><fieldset className={styles.fieldset} disabled={busy || !!deleting || loading}>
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
