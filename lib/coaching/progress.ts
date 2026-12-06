export type MeasurementFields = {
  body_weight_kg: number;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  leg_cm: number | null;
};

export type MeasurementKey = keyof MeasurementFields;

export const measurementLabels: Record<MeasurementKey, string> = {
  body_weight_kg: "Kilo",
  waist_cm: "Bel",
  chest_cm: "Göğüs",
  arm_cm: "Kol",
  leg_cm: "Bacak",
};

export const measurementLimits: Record<MeasurementKey, number> = {
  body_weight_kg: 500,
  waist_cm: 300,
  chest_cm: 300,
  arm_cm: 150,
  leg_cm: 200,
};

export function optionalNumber(value: FormDataEntryValue | null, label: string, max: number, required = false): number | null {
  const text = typeof value === "string" ? value.trim().replace(",", ".") : "";
  if (!text && !required) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) throw new Error(`${label} için geçerli bir sayı gir.`);
  const number = Number(text);
  if (!Number.isFinite(number) || number <= 0 || number > max) throw new Error(`${label} 0'dan büyük ve en fazla ${max} olmalı.`);
  return number;
}

export function validateMeasurements(form: FormData): MeasurementFields {
  return Object.fromEntries((Object.keys(measurementLabels) as MeasurementKey[]).map(key => [
    key, optionalNumber(form.get(key), measurementLabels[key], measurementLimits[key], key === "body_weight_kg"),
  ])) as MeasurementFields;
}

export function validPastDate(value: FormDataEntryValue | null, today: string): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01" || value > today) {
    throw new Error("Bugün veya geçmiş bir tarih seç.");
  }
  const date = new Date(`${value}T12:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error("Geçerli bir tarih seç.");
  return value;
}

/** Old check-ins retain their original /10 values; editing them uses a /5 scale. */
export function adherenceScoreForForm(score: number, scale: number): number {
  return scale === 5 ? Math.max(1, Math.min(5, score)) : Math.max(1, Math.min(5, Math.ceil(score / 2)));
}

export function validateWeeklyCheckin(form: FormData) {
  function score(key: string, label: string) {
    const value = Number(form.get(key));
    if (!Number.isInteger(value) || value < 1 || value > 5) throw new Error(`${label} için 1–5 arası puan seç.`);
    return value;
  }
  const sleepText = String(form.get("sleep_hours_avg") ?? "").trim().replace(",", ".");
  const sleep = Number(sleepText);
  if (!sleepText || !Number.isFinite(sleep) || sleep < 0 || sleep > 24) throw new Error("Uyku süresini 0–24 saat arasında gir.");
  const notes = String(form.get("notes") ?? "").trim();
  if (notes.length > 3000) throw new Error("Notlar en fazla 3000 karakter olabilir.");
  const measures = validateMeasurements(form);
  return {
    body_weight: measures.body_weight_kg,
    waist_cm: measures.waist_cm,
    chest_cm: measures.chest_cm,
    arm_cm: measures.arm_cm,
    leg_cm: measures.leg_cm,
    nutrition_adherence: score("nutrition_adherence", "Beslenme uyumu"),
    training_adherence: score("training_adherence", "Antrenman uyumu"),
    sleep_hours_avg: sleep,
    notes,
  };
}

export type ProgressPoint = {
  id: string;
  date: string;
  source: "measurement" | "checkin" | "legacy";
  body_weight_kg: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  leg_cm: number | null;
};

/** Newer explicit measurements take precedence over check-ins on the same day. */
export function trendValues(points: ProgressPoint[], metric: MeasurementKey) {
  const priority = { measurement: 3, checkin: 2, legacy: 1 };
  const byDate = new Map<string, ProgressPoint>();
  for (const point of points) {
    const value = point[metric];
    if (value === null || !Number.isFinite(Number(value)) || Number(value) <= 0) continue;
    const existing = byDate.get(point.date);
    if (!existing || priority[point.source] > priority[existing.source]) byDate.set(point.date, point);
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date)).map(point => ({
    date: point.date,
    value: Number(point[metric]),
  }));
}

export const photoAngles = { front: "Ön", side: "Yan", back: "Arka" } as const;
export type PhotoAngle = keyof typeof photoAngles;

export function validateProgressPhoto(file: Pick<File, "size" | "type">): string {
  const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const extension = extensions[file.type];
  if (!extension) throw new Error("JPG, PNG veya WebP biçiminde bir fotoğraf seç.");
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) throw new Error("Fotoğraf boyutu en fazla 5 MB olabilir.");
  return extension;
}
