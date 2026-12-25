import type { TrainingDay, TrainingExercise } from "./types";
import { findExerciseGuide } from "./exercise-guides";
import { resolveProgramExercise3D } from "./talktofit-catalog";
import { VERIFIED_ANIMATION_ALIASES } from "./verified-animation-aliases";

export type WorkoutSession = {
  id: string;
  athlete_id: string;
  plan_id: string;
  day_id: string;
  day_name: string;
  program_title: string;
  day_snapshot: unknown;
  log_date: string;
  started_at: string;
  completed_at: string | null;
  completed_sets: number;
  planned_sets: number;
  total_volume: number;
  notes: string;
};

export type WorkoutSet = {
  id: string;
  session_id: string;
  athlete_id: string;
  exercise_id: string;
  exercise_name: string;
  set_index: number;
  weight_kg: number;
  reps: number;
  completed: boolean;
  updated_at: string;
};

export type LegacyWorkoutSet = {
  entry_key: string;
  log_date: string;
  payload: unknown;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function numeric(value: unknown, fallback: number, min: number, max: number): number {
  if (value === "" || value === null || value === undefined) return fallback;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
}

export function safeVideoUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

/** Coach media uses explicit HTTPS links without embedded credentials. */
export function safeExerciseImageUrl(value: unknown): string | undefined {
  return safeVideoUrl(value);
}

/** Legacy rows receive deterministic identities; save these IDs when editing/reordering. */
export function normalizeTraining(data: unknown, planId: string): TrainingDay[] {
  const source = Array.isArray(data) ? data : record(data) && Array.isArray(data.days) ? data.days : [];
  const dayIds = new Set<string>();
  const exerciseIds = new Set<string>();
  return source.flatMap((item, dayIndex) => {
    if (!record(item) || !Array.isArray(item.exercises)) return [];
    let dayId = text(item.id).trim() || `legacy-day-${planId}-${dayIndex}`;
    if (dayIds.has(dayId)) dayId = `${dayId}-${dayIndex}`;
    dayIds.add(dayId);
    const exercises: TrainingExercise[] = item.exercises.flatMap((row, exerciseIndex) => {
      if (!record(row)) return [];
      let exerciseId = text(row.id).trim() || `legacy-exercise-${planId}-${dayIndex}-${exerciseIndex}`;
      if (exerciseIds.has(exerciseId)) exerciseId = `${exerciseId}-${dayIndex}-${exerciseIndex}`;
      exerciseIds.add(exerciseId);
      const name = text(row.name, "Egzersiz");
      const legacyEntry = text(row.legacy_entry) || (!text(row.id).trim() ? JSON.stringify([planId, dayIndex, exerciseIndex, name]) : undefined);
      const imageUrl = safeExerciseImageUrl(row.imageUrl);
      return [{
        id: exerciseId,
        name,
        sets: Math.floor(numeric(row.sets, 1, 1, 30)),
        reps: typeof row.reps === "number" ? String(row.reps) : text(row.reps),
        rir: row.rir === null || row.rir === undefined || row.rir === "" ? null : numeric(row.rir, 0, 0, 10),
        rest_seconds: Math.round(numeric(row.rest_seconds ?? row.restSeconds, 90, 0, 900)),
        notes: text(row.notes),
        ...(safeVideoUrl(row.video_url) ? { video_url: safeVideoUrl(row.video_url) } : {}),
        ...(imageUrl ? { imageUrl } : {}),
        ...(legacyEntry ? { legacy_entry: legacyEntry } : {}),
      }];
    });
    return [{ id: dayId, day: text(item.day, text(item.name, `Gün ${dayIndex + 1}`)), exercises, notes: text(item.notes) }];
  });
}

export function parseSetValues(weight: string, repetitions: string): { weight: number; reps: number } | null {
  const normalized = weight.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized) || !/^\d+$/.test(repetitions.trim())) return null;
  const kg = Number(normalized);
  const reps = Number(repetitions.trim());
  if (!Number.isFinite(kg) || kg < 0 || kg > 2000 || !Number.isInteger(reps) || reps < 1 || reps > 1000) return null;
  return { weight: kg, reps };
}

export function aggregateSets(sets: Pick<WorkoutSet, "completed" | "weight_kg" | "reps">[]): { completedSets: number; totalVolume: number } {
  const valid = sets.filter(set => set.completed && Number.isFinite(Number(set.weight_kg)) && Number(set.weight_kg) >= 0 && Number.isInteger(Number(set.reps)) && Number(set.reps) > 0);
  return { completedSets: valid.length, totalVolume: Math.round(valid.reduce((sum, set) => sum + Number(set.weight_kg) * Number(set.reps), 0) * 100) / 100 };
}

export function decodeLegacySet(log: LegacyWorkoutSet): { planId: string; name: string; index: number; weight: number; reps: number; date: string; entry: string } | null {
  const separator = log.entry_key.lastIndexOf(":");
  if (separator < 0 || !record(log.payload) || log.payload.done !== true) return null;
  const entry = log.entry_key.slice(0, separator);
  const index = Number(log.entry_key.slice(separator + 1));
  if (!Number.isInteger(index) || index < 0) return null;
  try {
    const key: unknown = JSON.parse(entry);
    if (!Array.isArray(key) || key.length !== 4 || typeof key[0] !== "string" || typeof key[3] !== "string") return null;
    const values = parseSetValues(String(log.payload.kg ?? ""), String(log.payload.reps ?? ""));
    if (!values) return null;
    return { planId: key[0], name: key[3], index, weight: values.weight, reps: values.reps, date: log.log_date, entry };
  } catch { return null; }
}

export function elapsedSeconds(start: string, end: string | number): number {
  const started = new Date(start).getTime();
  const finished = typeof end === "number" ? end : new Date(end).getTime();
  return Number.isFinite(started) && Number.isFinite(finished) ? Math.max(0, Math.floor((finished - started) / 1000)) : 0;
}

export function durationLabel(seconds: number): string {
  const minutes = Math.floor(Math.max(0, seconds) / 60);
  const remainder = Math.floor(Math.max(0, seconds) % 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)} sa ${minutes % 60} dk` : `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export function exerciseNameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");
}

export function sameMovement(savedName: string, currentName: string): boolean {
  const savedGuide = findExerciseGuide(savedName);
  const currentGuide = findExerciseGuide(currentName);
  if (savedGuide && currentGuide && savedGuide.id === currentGuide.id) return true;
  const canonical = (name: string) => exerciseNameKey(VERIFIED_ANIMATION_ALIASES[name] ?? name);
  if (canonical(savedName) === canonical(currentName)) return true;
  const saved3D = resolveProgramExercise3D(savedName), current3D = resolveProgramExercise3D(currentName);
  return !!saved3D && !!current3D && saved3D.id === current3D.id;
}

/** Program slots can change movements; their IDs or legacy keys alone cannot identify past performance. */
export function selectMovementHistory(
  exercise: Pick<TrainingExercise, "id" | "name" | "legacy_entry">,
  history: readonly WorkoutSet[],
  legacy: readonly NonNullable<ReturnType<typeof decodeLegacySet>>[],
  activeSessionId?: string,
) {
  return {
    prior: history.filter(row => row.session_id !== activeSessionId && sameMovement(row.exercise_name, exercise.name)),
    legacy: legacy.filter(row => sameMovement(row.name, exercise.name)),
  };
}
