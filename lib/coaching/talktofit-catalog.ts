import catalog from "@/public/exercises/talktofit-v2/catalog.json";

export type TalktofitExercise = {
  id: string; name: string; muscles: {name: string; share: number}[];
  mistakes: {id: string; label: string; region: string}[];
  frames: number; fps: number; set: string;
};
export const TALKT0FIT_DATA = "/exercises/talktofit-v2";
export const EXERCISES_3D: readonly TalktofitExercise[] = catalog;
const normalize = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[-–—_]/g, " ").replace(/\s+/g, " ").trim();
const byName = new Map(EXERCISES_3D.map(e => [normalize(e.name), e]));
const byId = new Map(EXERCISES_3D.map(e => [e.id, e]));
export const findExercise3D = (name: string) => byName.get(normalize(name));
export const findExercise3DById = (id: string) => byId.get(id);

/** Explicit reviewed legacy aliases; no fuzzy substitutions. Existing names and stored IDs remain unchanged. */
const legacyProgramAliases: Readonly<Record<string,string>> = {
  "abductor machine": "machine-hip-abduction",
  "adductor machine": "machine-hip-adduction",
  "assisted pull up": "machine-assisted-pull-up",
  "bench press": "barbell-bench-press",
  "biceps curl": "dumbbell-curl",
  "cable biceps curl": "cable-bar-curl",
  "cable crunch": "kneeling-cable-crunch",
  "cable curl": "cable-bar-curl",
  "cable fly": "cable-pec-fly",
  "cable lateral raise": "cable-low-single-arm-lateral-raise",
  "cable pushdown (with rope attachment)": "cable-rope-pushdown",
  "cable rear delt fly": "cable-crossover-rear-delt-fly",
  "cat cow": "cat-camel",
  "crunch floor": "crunches",
  "hack squat": "machine-hack-squat",
  "hammer curl": "dumbbell-hammer-curl",
  "hip thrust": "barbell-hip-thrust",
  "incline dumbbell press": "dumbbell-incline-bench-press",
  "incline machine press": "incline-machine-chest-press",
  "lateral raise": "dumbbell-lateral-raise",
  "lean away cable lateral raise": "leaning-cable-lateral-raise",
  "leg curl": "lying-leg-curl",
  "leg extension": "machine-leg-extension",
  "leg press": "machine-leg-press",
  "lever chest press": "machine-chest-press",
  "lever high row": "hammer-strength-high-row",
  "lever incline chest press": "incline-machine-chest-press",
  "lever lateral raise": "machine-lateral-raise",
  "lever leg extension": "machine-leg-extension",
  "lever lying leg curl": "lying-leg-curl",
  "lever seated calf raise": "machine-seated-calf-raise",
  "lever seated fly": "machine-pec-fly",
  "lever seated leg curl": "seated-leg-curl",
  "lever seated reverse fly": "reverse-pec-deck",
  "lever standing calf raise": "standing-calf-raise-machine",
  "machine high row": "hammer-strength-high-row",
  "pec deck fly": "machine-pec-fly",
  "preacher curl": "ez-bar-preacher-curl",
  "pull up": "pull-ups",
  "rear delt fly": "dumbbell-rear-delt-fly",
  "romanian deadlift": "barbell-romanian-deadlift",
  "rope pushdown": "cable-rope-pushdown",
  "rope triceps pushdown": "cable-rope-pushdown",
  "seated cable row": "machine-seated-cable-row",
  "sled hack squat": "machine-hack-squat",
  "smith incline bench press": "smith-machine-incline-bench-press",
  "standing machine calf raise": "standing-calf-raise-machine",
  "incline chest press machine": "incline-machine-chest-press",
  "pec deck": "machine-pec-fly",
  "smith machine incline press": "smith-machine-incline-bench-press",
  "crunch": "crunches",
  "barbell back squat": "barbell-squat",
  "lat pull down": "lat-pulldown",
  "seated row": "machine-seated-cable-row",
  "cable row": "machine-seated-cable-row",
  "flat bench press": "barbell-bench-press",
  "rdl": "barbell-romanian-deadlift",
  "lever shoulder press": "selectorized-overhead-press-machine",
  "machine shoulder press": "selectorized-overhead-press-machine",
  "cable one arm tricep pushdown": "cable-single-arm-rope-pushdown",
  "single arm cable pushdown": "cable-single-arm-rope-pushdown",
  "t bar row": "landmine-t-bar-rows",
  "close grip lat pulldown": "narrow-pulldown",
  "single arm cable row": "cable-seated-single-arm-row",
  "chest supported row": "chest-supported-t-bar-row",
  "cable triceps pushdown": "cable-bar-pushdown",
  "straight arm pulldown": "straight-arm-lat-pulldown",
  "incline dumbbell curl": "dumbbell-incline-curl",
  "cable overhead extension": "cable-rope-overhead-tricep-extension"
};
export const resolveProgramExercise3D = (name: string) => findExercise3D(name) ?? byId.get(legacyProgramAliases[normalize(name)] ?? "");
