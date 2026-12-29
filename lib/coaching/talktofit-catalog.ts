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
  "rdl": "barbell-romanian-deadlift"
};
export const resolveProgramExercise3D = (name: string) => findExercise3D(name) ?? byId.get(legacyProgramAliases[normalize(name)] ?? "");

/** Playback-only reference aliases. Do not use these for personal records, set history, or exercise identity. */
const programPlaybackReferences: Readonly<Record<string,{id:string;note:string}>> = {
  "assisted standing chin up": {
    "id": "chin-ups",
    "note": "Ters tutuş çekişinin referansı; programdaki ayak desteğini koru, desteksiz barfikse geçme."
  },
  "band bench press": {
    "id": "dumbbell-bench-press",
    "note": "Yatay göğüs itişinin hareket yolu gösterilir; dambıl yerine programındaki sabitlenmiş direnç bandını kullan."
  },
  "lever shoulder press": {
    "id": "selectorized-overhead-press-machine",
    "note": "Makine omuz pressi için kütüphanedeki örnek makine varyantı."
  },
  "machine shoulder press": {
    "id": "selectorized-overhead-press-machine",
    "note": "Makine omuz pressi için kütüphanedeki örnek makine varyantı."
  },
  "cable one arm tricep pushdown": {
    "id": "cable-single-arm-rope-pushdown",
    "note": "Tek kol kablo itişi; programda tutacak farklıysa aynı hareket tekniğini koru."
  },
  "single arm cable pushdown": {
    "id": "cable-single-arm-rope-pushdown",
    "note": "Tek kol kablo itişi; programda tutacak farklıysa aynı hareket tekniğini koru."
  },
  "t bar row": {
    "id": "landmine-t-bar-rows",
    "note": "Landmine T-bar örneği; programdaki T-bar ekipmanına göre uygula."
  },
  "close grip lat pulldown": {
    "id": "narrow-pulldown",
    "note": "Dar tutuş lat pulldown örneği."
  },
  "single arm cable row": {
    "id": "cable-seated-single-arm-row",
    "note": "Tek kol kablo row için oturarak yapılan örnek varyant."
  },
  "chest supported row": {
    "id": "chest-supported-t-bar-row",
    "note": "Göğüs destekli T-bar row örneği; programında farklı göğüs destekli ekipman varsa onu kullan."
  },
  "cable triceps pushdown": {
    "id": "cable-bar-pushdown",
    "note": "Kablo triceps itişi için düz bar örneği."
  },
  "straight arm pulldown": {
    "id": "straight-arm-lat-pulldown",
    "note": "Düz kol lat pulldown."
  },
  "incline dumbbell curl": {
    "id": "dumbbell-incline-curl",
    "note": "Eğimli sehpada dambıl curl."
  },
  "cable overhead extension": {
    "id": "cable-rope-overhead-tricep-extension",
    "note": "Baş üstü kablo triceps açışı için ip tutacak örneği."
  },
  "kelso shrug": {
    "id": "seated-shoulder-rolls-scapular-retraction",
    "note": "Örnek kürek kemiği retraksiyonu; orijinal harekette göğüs eğimli sehpada, kollar düz kalır."
  },
  "calf raise": {
    "id": "standing-calf-raise-machine",
    "note": "Topuk kaldırma tekniği aynı; programda belirtilen ekipmanla uygula, ağırlık ekleme zorunlu değil."
  },
  "standing calf raise": {
    "id": "standing-calf-raise-machine",
    "note": "Ayakta çift bacak topuk kaldırma örneği; ev hareketinde makine/ağırlık kullanma zorunlu değil."
  },
  "chair squat": {
    "id": "bodyweight-box-squat",
    "note": "Kutu yerine sağlam sandalye kullan; kontrollü dokun ve kalk."
  },
  "wall push up": {
    "id": "incline-push-up",
    "note": "Animasyon eğimli destek gösterir; programdaki daha kolay duvar varyasyonunu uygula."
  },
  "standing knee raise": {
    "id": "walking-knee-hugs",
    "note": "Dizi sırayla kaldırma örneği; yerinde dur, dizi elle çekme."
  },
  "step jack": {
    "id": "jumping-jack",
    "note": "Kol açma-kapama örneği; animasyondaki sıçramayı yapma. Tek ayağını sırayla yana adımla."
  },
  "march in place": {
    "id": "walking-knee-hugs",
    "note": "Diz kaldırma örneği; ileri yürüme veya dizi tutma yok, yerinde rahat tempoda yürü."
  },
  "standing alternating knee to elbow": {
    "id": "bicycle-crunches",
    "note": "Çapraz diz-dirsek koordinasyonu örneği; orijinal hareketi ayakta, destekle ve kontrollü uygula."
  },
  "standing side step": {
    "id": "bodyweight-alternating-lateral-lunge",
    "note": "Yana ağırlık aktarımı örneği; programdaki hafif diz büküşlü yan adımı uygula, derin lunge yapma."
  }
};
export function resolveProgramExercisePlayback(name:string): {exercise:TalktofitExercise; referenceNote?:string}|undefined {
  const exact=resolveProgramExercise3D(name);
  if(exact)return {exercise:exact};
  const reference=programPlaybackReferences[normalize(name)];
  const exercise=reference&&findExercise3DById(reference.id);
  return exercise?{exercise,referenceNote:reference.note}:undefined;
}
