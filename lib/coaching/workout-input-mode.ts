/** Conservative exact variant allowlist. It cannot infer load from a substring. */
const BODYWEIGHT_REP_NAMES: ReadonlySet<string> = new Set([
  "push up","pushup","sinav",
  "diamond push up","diamond sinav",
  "pull up","pullup","barfiks","overhand pull up","ustten tutus barfiks",
  "neutral grip pull up",
  "chin up","ters tutus barfiks",
  "chest dip","chest dips",
  "triceps dip","triceps dips",
  "bench dip","bench dips",
]);

export type WorkoutRepInputMode = "external-load-reps" | "bodyweight-reps";

function normalizeMovementName(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i")
    .toLowerCase().replace(/[-–—_]/g," ").replace(/\s+/g," ").trim();
}

export function getWorkoutRepInputMode(name: string, savedExternalKg?: number): WorkoutRepInputMode {
  // Preserve any existing non-zero load for an exact name; don't silently erase a custom legacy record.
  if (savedExternalKg !== undefined && savedExternalKg !== 0) return "external-load-reps";
  return BODYWEIGHT_REP_NAMES.has(normalizeMovementName(name)) ? "bodyweight-reps" : "external-load-reps";
}

export function workoutExternalWeightInput(mode: WorkoutRepInputMode, enteredWeight: string) {
  // Bodyweight is never treated as external load or stored in workout sets.
  return mode === "bodyweight-reps" ? "0" : enteredWeight;
}
