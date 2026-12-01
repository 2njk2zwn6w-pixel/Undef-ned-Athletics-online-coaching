/** Original, schematic movement guides. Source notes: docs/EXERCISE_GUIDES_TR.md. */
export type ExercisePattern = "bench" | "incline" | "fly" | "shoulder" | "lateral" | "pulldown" | "pullup" | "barbell-row" | "cable-row" | "squat" | "leg-press" | "rdl" | "extension" | "curl-leg" | "thrust" | "calf" | "biceps" | "triceps" | "plank";
export type ExerciseGuide = {
  id: string; name: string; category: string; muscles: string; equipment: string; variant: string;
  aliases: readonly string[]; cues: readonly string[]; phases: readonly [string, string];
  pattern: ExercisePattern; durationMs: number; viewLabel: string; sourceUrls: readonly string[];
};

const ACE = "https://www.acefitness.org/resources/everyone/exercise-library/";
const NASM = "https://www.nasm.org/resource-center/exercise-library/";

export const EXERCISE_GUIDES: readonly ExerciseGuide[] = [
  { id: "bench-press", name: "Bench Press", category: "Göğüs", muscles: "Göğüs · triseps · ön omuz", equipment: "Halter + düz sehpa", variant: "Düz sehpada halter press", aliases: ["Barbell Bench Press", "Flat Bench Press", "Halter Bench Press", "Düz Bench Press", "Düz Sehpa Halter Press"], pattern: "bench", durationMs: 4800, viewLabel: "Yan görünüm", phases: ["Kontrollü itiş", "Kontrollü iniş"], cues: ["Ayaklarını yere, sırtının üst kısmını sehpaya sabitle.", "Bileklerini ön kollarınla aynı doğrultuda tut.", "Halteri kontrollü indir; göğüsten sektirmeden yukarı it."], sourceUrls: [NASM + "barbell-bench-press"] },
  { id: "incline-dumbbell-press", name: "Incline Dumbbell Press", category: "Göğüs", muscles: "Üst göğüs · ön omuz · triseps", equipment: "Dambıl + eğimli sehpa", variant: "Eğimli sehpada çift dambıl", aliases: ["Incline DB Press", "Incline Dambıl Press", "Eğimli Dambıl Press", "Eğimli Sehpa Dambıl Press"], pattern: "incline", durationMs: 4800, viewLabel: "Yan görünüm", phases: ["Dambılları yukarı it", "Kontrollü indir"], cues: ["Başını ve sırtını eğimli sehpada destekle.", "İki dambılı dengeli şekilde yukarı it.", "Omuzlarını öne düşürmeden başlangıca dön."], sourceUrls: [ACE + "25/incline-chest-press/"] },
  { id: "cable-fly", name: "Cable Fly", category: "Göğüs", muscles: "Göğüs · ön omuz", equipment: "Çift kablo istasyonu", variant: "Ayakta, göğüs hizasında açış", aliases: ["Cable Chest Fly", "Standing Cable Fly", "Kablo Fly", "Kabloda Göğüs Açış", "Kablo Göğüs Açış"], pattern: "fly", durationMs: 5200, viewLabel: "Ön çapraz görünüm", phases: ["Kolları önde birleştir", "Kontrollü aç"], cues: ["Bir ayağını hafif öne al, gövdeni dengede tut.", "Dirseklerdeki hafif bükülmeyi koru.", "Ellerini göğsünün önünde yaklaştır; gövdeyi sallama."], sourceUrls: ["https://www.youtube.com/watch?v=XNf6TBErGys"] },
  { id: "shoulder-press", name: "Shoulder Press", category: "Omuz", muscles: "Omuz · triseps", equipment: "Dambıl + sırt destekli sehpa", variant: "Oturarak dambıl shoulder press", aliases: ["Dumbbell Shoulder Press", "Seated Dumbbell Shoulder Press", "Dambıl Omuz Press", "Oturarak Dambıl Omuz Press", "Omuz Press"], pattern: "shoulder", durationMs: 4800, viewLabel: "Ön görünüm", phases: ["Yukarı it", "Omuz hizasına dön"], cues: ["Sırtını destekle, ayaklarını yere bas.", "Dambılları başının üzerine kontrollü it.", "Belini aşırı çukurlaştırmadan omuz hizasına dön."], sourceUrls: [ACE + "45/seated-overhead-press/"] },
  { id: "lateral-raise", name: "Lateral Raise", category: "Omuz", muscles: "Yan omuz", equipment: "Çift dambıl", variant: "Ayakta dambıl lateral raise", aliases: ["Dumbbell Lateral Raise", "Side Lateral Raise", "Dambıl Yana Açış", "Yana Açış", "Yan Omuz Açış"], pattern: "lateral", durationMs: 5200, viewLabel: "Ön görünüm", phases: ["Omuz hizasına kaldır", "Yavaşça indir"], cues: ["Dirseklerini hafif bükülü tut.", "Dambılları yaklaşık omuz hizasına kadar kaldır.", "Gövdeni sallamadan ve omuzlarını silkmeden indir."], sourceUrls: [ACE + "26/lateral-raise/"] },
  { id: "lat-pulldown", name: "Lat Pulldown", category: "Sırt", muscles: "Kanat · üst sırt · biseps", equipment: "Üst makaralı makine", variant: "Oturarak öne çekiş", aliases: ["Lat Pull Down", "Lat Pull-down", "Seated Lat Pulldown", "Lat Çekiş", "Öne Lat Çekiş", "Kabloda Kanat Çekiş"], pattern: "pulldown", durationMs: 5000, viewLabel: "Ön görünüm", phases: ["Barı üst göğse çek", "Kontrollü yukarı dön"], cues: ["Uyluk desteğini ayarla ve gövdeni sabit tut.", "Dirseklerini aşağı yönlendirerek barı önüne çek.", "Barı enseye götürmeden kontrollü yukarı bırak."], sourceUrls: [ACE + "158/seated-lat-pulldown/"] },
  { id: "pull-up", name: "Pull Up", category: "Sırt", muscles: "Kanat · üst sırt · biseps", equipment: "Barfiks barı", variant: "Üstten tutuş barfiks", aliases: ["Pull-up", "Pullup", "Barfiks", "Overhand Pull Up", "Üstten Tutuş Barfiks"], pattern: "pullup", durationMs: 5000, viewLabel: "Ön görünüm", phases: ["Gövdeni bara yaklaştır", "Kontrollü alçal"], cues: ["Barı üstten ve sağlam kavra.", "Gövdeni sallamadan dirseklerini aşağı çek.", "Omuz kontrolünü koruyarak başlangıca dön."], sourceUrls: [NASM + "pull-up"] },
  { id: "barbell-row", name: "Barbell Row", category: "Sırt", muscles: "Üst sırt · kanat · biseps", equipment: "Halter", variant: "Eğilerek halter row", aliases: ["Bent Over Barbell Row", "Bent-over Barbell Row", "Barbell Bent Over Row", "Halter Row", "Eğilerek Halter Çekiş"], pattern: "barbell-row", durationMs: 4800, viewLabel: "Yan görünüm", phases: ["Barı gövdene çek", "Kolları kontrollü aç"], cues: ["Kalçadan eğil, dizlerini hafif bük.", "Gövde açısını koruyarak barı beline doğru çek.", "Sırtını yuvarlamadan ve yükü savurmadan indir."], sourceUrls: [ACE + "12/bent-over-row/"] },
  { id: "seated-cable-row", name: "Seated Cable Row", category: "Sırt", muscles: "Üst sırt · kanat · biseps", equipment: "Alt makaralı row istasyonu", variant: "Oturarak dar tutuş kablo row", aliases: ["Seated Row", "Cable Row", "Oturarak Kablo Row", "Oturarak Kablo Çekiş", "Dar Tutuş Kablo Row"], pattern: "cable-row", durationMs: 4800, viewLabel: "Yan görünüm", phases: ["Tutacağı gövdene çek", "Kollarını uzat"], cues: ["Ayaklarını desteğe bas, dizlerini hafif bük.", "Tutacağı gövdene çekerken dirseklerini geriye götür.", "Belden ileri geri sallanmadan kollarını uzat."], sourceUrls: [NASM + "seated-machine-row-close-grip"] },
  { id: "squat", name: "Squat", category: "Bacak", muscles: "Ön bacak · kalça", equipment: "Halter", variant: "Sırtta halter ile squat", aliases: ["Back Squat", "Barbell Back Squat", "Barbell Squat", "Halter Squat", "Çömelme", "Sırtta Halter Squat"], pattern: "squat", durationMs: 5400, viewLabel: "Yan görünüm", phases: ["Kalça ve dizlerden alçal", "Yere basarak yüksel"], cues: ["Ayak tabanlarını zeminde tut ve gövdeni sabitle.", "Dizlerini ayaklarının yönünde ilerlet.", "Kontrol edebildiğin derinlikten dengeli biçimde yüksel."], sourceUrls: [ACE + "11/back-squat/"] },
  { id: "leg-press", name: "Leg Press", category: "Bacak", muscles: "Ön bacak · kalça", equipment: "Eğimli leg press makinesi", variant: "Sırt destekli kızak press", aliases: ["45 Degree Leg Press", "45° Leg Press", "Bacak Press", "Bacak İtiş", "Eğimli Leg Press"], pattern: "leg-press", durationMs: 5200, viewLabel: "Yan görünüm", phases: ["Platformu it", "Dizleri kontrollü bük"], cues: ["Sırtını ve kalçanı desteğe yasla.", "Ayakların platformda sabitken dizlerini aç.", "Dizlerini sertçe kilitlemeden kontrollü geri dön."], sourceUrls: [NASM + "leg-press"] },
  { id: "romanian-deadlift", name: "Romanian Deadlift", category: "Bacak", muscles: "Arka bacak · kalça", equipment: "Halter", variant: "Halter ile kalça menteşesi", aliases: ["RDL", "Barbell Romanian Deadlift", "Romanian Dead Lift", "Romen Deadlift", "Romanya Deadlift", "Halter RDL"], pattern: "rdl", durationMs: 5400, viewLabel: "Yan görünüm", phases: ["Kalçayı geriye gönder", "Kalçadan doğrul"], cues: ["Dizlerinde hafif bir bükülme bırak.", "Halteri bacaklarına yakın tutarak kalçadan eğil.", "Sırtının şeklini koruyabildiğin noktadan doğrul."], sourceUrls: [NASM + "romanian-deadlift-barbell"] },
  { id: "leg-extension", name: "Leg Extension", category: "Bacak", muscles: "Ön bacak", equipment: "Leg extension makinesi", variant: "Oturarak diz açış", aliases: ["Seated Leg Extension", "Bacak Açış", "Diz Açış", "Ön Bacak Makinesi"], pattern: "extension", durationMs: 4800, viewLabel: "Yan görünüm", phases: ["Dizlerini aç", "Kontrollü bük"], cues: ["Dizlerini makinenin dönme eksenine hizala.", "Sırtını destekten ayırmadan alt bacaklarını kaldır.", "Ağırlığı düşürmeden başlangıca dön."], sourceUrls: [ACE + "183/seated-leg-extension/"] },
  { id: "leg-curl", name: "Leg Curl", category: "Bacak", muscles: "Arka bacak", equipment: "Yüzüstü leg curl makinesi", variant: "Yüzüstü yatarak diz büküş", aliases: ["Lying Leg Curl", "Prone Leg Curl", "Yatarak Leg Curl", "Yüzüstü Leg Curl", "Yatarak Arka Bacak"], pattern: "curl-leg", durationMs: 4800, viewLabel: "Yan görünüm", phases: ["Topukları kalçaya yaklaştır", "Kontrollü uzat"], cues: ["Dizlerini makine eksenine, pedi alt bacaklarına ayarla.", "Kalçanı destekten kaldırmadan dizlerini bük.", "Ağırlığı savurmadan bacaklarını yeniden uzat."], sourceUrls: [NASM + "lying-leg-curl"] },
  { id: "hip-thrust", name: "Hip Thrust", category: "Kalça", muscles: "Kalça · arka bacak", equipment: "Sehpa + halter", variant: "Sehpa destekli halter hip thrust", aliases: ["Barbell Hip Thrust", "Halter Hip Thrust", "Kalça İtiş", "Kalça İtişi"], pattern: "thrust", durationMs: 5000, viewLabel: "Yan görünüm", phases: ["Kalçanı yukarı kaldır", "Kontrollü alçal"], cues: ["Sırtının üst bölümünü sağlam bir sehpaya yerleştir.", "Ayakların yerdeyken kalçanı yukarı doğru it.", "Tepede belden geriye yaylanmadan kontrollü alçal."], sourceUrls: ["https://www.acefitness.org/continuing-education/certified/november-2019/7403/understanding-the-barbell-hip-thrust/"] },
  { id: "calf-raise", name: "Calf Raise", category: "Baldır", muscles: "Baldır", equipment: "Vücut ağırlığı", variant: "Ayakta çift bacak calf raise", aliases: ["Standing Calf Raise", "Baldır Kaldırma", "Ayakta Baldır", "Ayakta Calf Raise"], pattern: "calf", durationMs: 4400, viewLabel: "Yan görünüm", phases: ["Topuklarını yükselt", "Kontrollü indir"], cues: ["Ayaklarının ön bölümüyle zemine bas.", "Dizlerini sabit tutarak topuklarını kaldır.", "Sekmeden ve ayak bileğini yana devirmeden alçal."], sourceUrls: [ACE + "73/standing-calf-raises-wall/"] },
  { id: "biceps-curl", name: "Biceps Curl", category: "Kol", muscles: "Biseps", equipment: "Dambıl", variant: "Ayakta dambıl curl", aliases: ["Bicep Curl", "Dumbbell Biceps Curl", "Dumbbell Curl", "Dambıl Curl", "Dambıl Biseps Curl", "Biseps Curl"], pattern: "biceps", durationMs: 4800, viewLabel: "Yan görünüm", phases: ["Dirsekten bük", "Kontrollü uzat"], cues: ["Dirseklerini gövdene yakın tut.", "Üst kollarını savurmadan dambılları kaldır.", "Bileklerini nötr tutarak yavaşça indir."], sourceUrls: ["https://www.acefitness.org/resources/everyone/blog/5241/4-upper-body-movements-for-beginners/?authorScope=31"] },
  { id: "triceps-pushdown", name: "Triceps Pushdown", category: "Kol", muscles: "Triseps", equipment: "Üst makara + kısa bar", variant: "Ayakta kablo pushdown", aliases: ["Tricep Pushdown", "Triceps Push Down", "Cable Triceps Pushdown", "Kabloda Triseps", "Triseps İtiş", "Kablo Triceps Pushdown"], pattern: "triceps", durationMs: 4800, viewLabel: "Yan görünüm", phases: ["Dirseklerini aç", "Kontrollü bük"], cues: ["Üst kollarını gövdene yakın ve sabit tut.", "Dirseklerini açarak tutacağı aşağı doğru it.", "Omuzlarını öne yuvarlamadan başlangıca dön."], sourceUrls: [ACE + "185/triceps-pushdowns/"] },
  { id: "plank", name: "Plank", category: "Merkez", muscles: "Karın · gövde stabilizasyonu", equipment: "Mat", variant: "Ön kol plank · izometrik tutuş", aliases: ["Forearm Plank", "Front Plank", "Dirsek Plank", "Ön Kol Plank"], pattern: "plank", durationMs: 6000, viewLabel: "Yan görünüm", phases: ["Pozisyonu koru · nefes al", "Pozisyonu koru · nefes ver"], cues: ["Dirseklerini omuzlarının altına yerleştir.", "Başından topuklarına kadar dengeli bir hat koru.", "Kalçanı düşürmeden düzenli nefes al; bu harekette eklemler sabit kalır."], sourceUrls: [NASM + "plank"] },
];

/** Exact aliases only: a new variation must never silently get an unrelated demo. */
export function normalizeExerciseAlias(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").toLowerCase().replace(/[’']/g, "").replace(/[-–—_]/g, " ").replace(/\s+/g, " ").trim();
}
const guideByAlias = new Map(EXERCISE_GUIDES.flatMap(guide => [guide.name, ...guide.aliases].map(name => [normalizeExerciseAlias(name), guide] as const)));
export function findExerciseGuide(name: string): ExerciseGuide | undefined { return guideByAlias.get(normalizeExerciseAlias(name)); }

export type GuidePoint = readonly [number, number];
export type GuideLimb = { points: readonly [GuidePoint, GuidePoint, GuidePoint]; kind: "arm" | "leg"; far?: boolean; active?: "upper" | "lower" };
export type GuideProp = { kind: "frame" | "pad" | "cable" | "barbell" | "dumbbell" | "roller" | "handle"; a: GuidePoint; b?: GuidePoint; width?: number; angle?: number; front?: boolean };
export type GuidePose = { front: boolean; shoulder: GuidePoint; hip: GuidePoint; head: GuidePoint; limbs: GuideLimb[]; feet: [GuidePoint, GuidePoint][]; props: GuideProp[]; accentTorso?: boolean };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const shift = (p: GuidePoint, x: number, y = 0): GuidePoint => [p[0] + x, p[1] + y];
const radial = (p: GuidePoint, length: number, degrees: number): GuidePoint => [p[0] + Math.cos(degrees * Math.PI / 180) * length, p[1] + Math.sin(degrees * Math.PI / 180) * length];
/** Fixed-length two-bone joint, with a clamped reachable endpoint and deterministic bend. */
function joint(root: GuidePoint, end: GuidePoint, upper: number, lower: number, bend = 1): GuidePoint {
  const dx = end[0] - root[0], dy = end[1] - root[1];
  const d = Math.max(.001, Math.min(Math.hypot(dx, dy), upper + lower - .001));
  const raw = Math.max(.001, Math.hypot(dx, dy)); const ux = dx / raw, uy = dy / raw;
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const across = Math.sqrt(Math.max(0, upper * upper - along * along));
  return [root[0] + ux * along - uy * across * bend, root[1] + uy * along + ux * across * bend];
}
function arm(a: GuidePoint, b: GuidePoint, c: GuidePoint, far = false): GuideLimb { return { points: [a, b, c], kind: "arm", far }; }
function leg(a: GuidePoint, b: GuidePoint, c: GuidePoint, far = false, active?: "upper" | "lower"): GuideLimb { return { points: [a, b, c], kind: "leg", far, active }; }
function prop(kind: GuideProp["kind"], a: GuidePoint, b?: GuidePoint, width?: number, front = false): GuideProp { return { kind, a, b, width, front }; }
function pairedLegs(pose: GuidePose, hip: GuidePoint, knee: GuidePoint, ankle: GuidePoint, toe: GuidePoint, active?: "upper" | "lower") {
  pose.limbs.push(leg(shift(hip, -6, -3), shift(knee, -12, -3), shift(ankle, -12), true, active), leg(hip, knee, ankle, false, active));
  pose.feet.push([shift(ankle, -12), shift(toe, -12)], [ankle, toe]);
}
function sideBase(): GuidePose { return { front: false, shoulder: [195, 86], hip: [195, 155], head: [195, 56], limbs: [], feet: [], props: [] }; }
function frontBase(seated = false): GuidePose {
  const pose: GuidePose = { front: true, shoulder: [200, seated ? 108 : 91], hip: [200, seated ? 184 : 164], head: [200, seated ? 76 : 58], limbs: [], feet: [], props: [] };
  if (seated) {
    pose.limbs.push(leg([186, 182], [161, 207], [161, 249]), leg([214, 182], [239, 207], [239, 249]));
    pose.feet.push([[161, 249], [143, 251]], [[239, 249], [257, 251]]);
    pose.props.push(prop("frame", [175, 253], [175, 190]), prop("frame", [225, 190], [225, 253]), prop("pad", [166, 193], [234, 193], 12));
  } else {
    pose.limbs.push(leg([188, 164], [183, 207], [177, 251]), leg([212, 164], [217, 207], [223, 251]));
    pose.feet.push([[177, 251], [160, 253]], [[223, 251], [240, 253]]);
  }
  return pose;
}

/** All poses are original drawings in a 400 × 280 canvas; amount is one half-repetition. */
export function exercisePose(pattern: ExercisePattern, rawAmount: number): GuidePose {
  const t = Number.isFinite(rawAmount) ? Math.max(0, Math.min(1, rawAmount)) : 0;
  const p = sideBase();
  if (pattern === "bench" || pattern === "incline") {
    const incline = pattern === "incline";
    p.shoulder = incline ? [152, 128] : [139, 174]; p.hip = incline ? [216, 180] : [226, 174]; p.head = incline ? [128, 105] : [108, 168]; p.accentTorso = true;
    const knee: GuidePoint = incline ? [270, 194] : [273, 203], ankle: GuidePoint = [279, 247];
    pairedLegs(p, p.hip, knee, ankle, [305, 249]);
    p.props.push(prop("pad", incline ? [120, 123] : [84, 191], [235, 191], 13), prop("frame", [114, 198], [114, 253]), prop("frame", [223, 198], [223, 253]), prop("frame", [90, 253], [244, 253]));
    const hand: GuidePoint = incline ? [172, mix(106, 30, t)] : [148 + 8 * (1 - t), mix(145, 71, t)];
    const elbow = joint(p.shoulder, hand, 53, 52, 1);
    p.limbs.push(arm(shift(p.shoulder, -7, -3), shift(elbow, -13, -6), shift(hand, -16, -5), true), arm(p.shoulder, elbow, hand));
    if (incline) p.props.push(prop("dumbbell", shift(hand, -16, -5), undefined, undefined, true), prop("dumbbell", hand, undefined, undefined, true));
    else p.props.push(prop("barbell", hand, undefined, 118, true));
    return p;
  }
  if (pattern === "shoulder" || pattern === "lateral" || pattern === "fly" || pattern === "pulldown" || pattern === "pullup") {
    const q = frontBase(pattern === "shoulder" || pattern === "pulldown");
    if (pattern === "shoulder") q.props.push(prop("pad", [200, 108], [200, 186], 35));
    let left: GuidePoint, right: GuidePoint, elbowL: GuidePoint, elbowR: GuidePoint;
    let sL: GuidePoint = [176, q.shoulder[1]], sR: GuidePoint = [224, q.shoulder[1]];
    if (pattern === "shoulder") {
      left = [mix(135, 174, t), mix(91, 29, t)]; right = [400 - left[0], left[1]];
      elbowL = joint(sL, left, 45, 44, -1); elbowR = [400 - elbowL[0], elbowL[1]];
      q.props.push(prop("dumbbell", left, undefined, undefined, true), prop("dumbbell", right, undefined, undefined, true));
    } else if (pattern === "lateral") {
      const angle = mix(78, 0, t); elbowL = radial(sL, 45, 180 - angle); left = radial(elbowL, 43, 180 - angle + 12);
      elbowR = [400 - elbowL[0], elbowL[1]]; right = [400 - left[0], left[1]];
      q.props.push(prop("dumbbell", left, undefined, undefined, true), prop("dumbbell", right, undefined, undefined, true));
    } else if (pattern === "fly") {
      // The hands move into depth: a frontal projection intentionally foreshortens the arms.
      elbowL = [mix(130, 171, t), mix(109, 122, t)]; elbowR = [400 - elbowL[0], elbowL[1]];
      left = [mix(87, 196, t), mix(124, 132, t)]; right = [400 - left[0], left[1]];
      q.props.push(prop("frame", [34, 61], [34, 249]), prop("frame", [366, 61], [366, 249]), prop("cable", [34, 101], left), prop("cable", [366, 101], right), prop("handle", left, undefined, undefined, true), prop("handle", right, undefined, undefined, true)); q.accentTorso = true;
      q.limbs[0] = leg([188, 164], [171, 204], [157, 248]); q.feet[0] = [[157, 248], [139, 251]];
    } else if (pattern === "pulldown") {
      q.shoulder = [200, 129]; q.head = [200, 97]; sL = [175, 129]; sR = [225, 129];
      left = [mix(137, 142, t), mix(44, 123, t)]; right = [400 - left[0], left[1]];
      elbowL = joint(sL, left, 49, 48, -1); elbowR = [400 - elbowL[0], elbowL[1]];
      q.props.push(prop("frame", [325, 251], [325, 24]), prop("frame", [325, 24], [200, 24]), prop("cable", [200, 24], [200, left[1] - 6]), prop("pad", [157, 186], [243, 186], 9, true), prop("frame", [left[0] - 14, left[1]], [right[0] + 14, right[1]], 5, true)); q.accentTorso = true;
    } else {
      const lift = 75 * t; q.shoulder = [200, 132 - lift]; q.hip = [200, 203 - lift]; q.head = [200, 99 - lift]; sL = [176, 132 - lift]; sR = [224, 132 - lift];
      left = [143, 36]; right = [257, 36]; elbowL = joint(sL, left, 51, 52, -1); elbowR = [400 - elbowL[0], elbowL[1]];
      q.limbs = [leg([187, 203 - lift], [177, 243 - lift], [188, 259 - lift]), leg([213, 203 - lift], [223, 243 - lift], [212, 259 - lift])]; q.feet = [[[188, 259 - lift], [201, 260 - lift]], [[212, 259 - lift], [225, 260 - lift]]];
      q.props.push(prop("frame", [98, 36], [302, 36], 7), prop("frame", [98, 36], [98, 18]), prop("frame", [302, 36], [302, 18])); q.accentTorso = true;
    }
    q.limbs.push(arm(sL, elbowL!, left!), arm(sR, elbowR!, right!)); return q;
  }
  if (pattern === "squat" || pattern === "rdl") {
    const squat = pattern === "squat";
    p.hip = squat ? [mix(207, 166, t), mix(144, 190, t)] : [mix(207, 179, t), mix(145, 162, t)];
    p.shoulder = squat ? [213, mix(78, 130, t)] : [mix(207, 221, t), mix(78, 128, t)];
    const dx = p.shoulder[0] - p.hip[0], dy = p.shoulder[1] - p.hip[1], length = Math.hypot(dx, dy);
    p.head = [p.shoulder[0] + dx / length * 28, p.shoulder[1] + dy / length * 28];
    const ankle: GuidePoint = [221, 245], knee = joint(p.hip, ankle, 57, 56, -1); pairedLegs(p, p.hip, knee, ankle, [247, 248], "upper");
    if (squat) {
      const hand: GuidePoint = [p.shoulder[0] + 7, p.shoulder[1] - 2], elbow: GuidePoint = [p.shoulder[0] - 18, p.shoulder[1] + 31];
      p.limbs.push(arm(shift(p.shoulder, -6, -3), shift(elbow, -5, -3), shift(hand, -14, -3), true), arm(p.shoulder, elbow, hand)); p.props.push(prop("barbell", [p.shoulder[0] - 1, p.shoulder[1] - 9], undefined, 104, true));
    } else {
      const hand: GuidePoint = [p.shoulder[0] - 1, p.shoulder[1] + 91], elbow: GuidePoint = [p.shoulder[0] - 1, p.shoulder[1] + 45];
      p.limbs.push(arm(shift(p.shoulder, -7, -3), shift(elbow, -12, -3), shift(hand, -12, -3), true), arm(p.shoulder, elbow, hand)); p.props.push(prop("barbell", hand, undefined, 112, true));
    }
    return p;
  }
  if (pattern === "barbell-row" || pattern === "cable-row") {
    const cable = pattern === "cable-row"; p.shoulder = cable ? [153, 111] : [231, 114]; p.hip = cable ? [172, 186] : [170, 155]; p.head = cable ? [147, 80] : [254, 93]; p.accentTorso = true;
    const knee: GuidePoint = cable ? [230, 195] : [207, 199], ankle: GuidePoint = cable ? [286, 226] : [212, 246]; pairedLegs(p, p.hip, knee, ankle, cable ? [295, 211] : [240, 249]);
    const hand: GuidePoint = cable ? [mix(242, 181, t), mix(131, 158, t)] : [mix(232, 192, t), mix(211, 151, t)];
    const elbow = joint(p.shoulder, hand, 51, 50, cable ? 1 : 1); p.limbs.push(arm(shift(p.shoulder, -5, -3), shift(elbow, -8, -3), shift(hand, -8, -3), true), arm(p.shoulder, elbow, hand));
    if (cable) p.props.push(prop("pad", [136, 201], [195, 201], 11), prop("frame", [162, 207], [162, 253]), prop("frame", [284, 231], [298, 205], 9), prop("frame", [347, 116], [347, 251]), prop("cable", [347, 145], hand), prop("handle", hand, undefined, undefined, true));
    else p.props.push(prop("barbell", hand, undefined, 110, true)); return p;
  }
  if (pattern === "leg-press") {
    p.shoulder = [93, 136]; p.hip = [145, 203]; p.head = [73, 111];
    const ankle: GuidePoint = [mix(236, 286, t), mix(168, 122, t)], knee = joint(p.hip, ankle, 87, 83, -1); pairedLegs(p, p.hip, knee, ankle, shift(ankle, 14, -12), "upper");
    p.limbs.push(arm(p.shoulder, [102, 187], [147, 214]), arm(shift(p.shoulder, -5, -4), [89, 180], [133, 209], true));
    p.props.push(prop("pad", [76, 142], [132, 216], 15), prop("pad", [133, 218], [165, 218], 13), prop("frame", [81, 253], [188, 253]), prop("frame", [121, 220], [121, 253]), prop("frame", [207, 252], [351, 85]), prop("frame", [223, 260], [367, 93]), prop("pad", shift(ankle, -21, -33), shift(ankle, 35, 21), 12, true)); return p;
  }
  if (pattern === "extension") {
    p.shoulder = [162, 100]; p.hip = [178, 175]; p.head = [155, 70]; const knee: GuidePoint = [235, 180], ankle = radial(knee, 65, mix(85, 5, t));
    pairedLegs(p, p.hip, knee, ankle, shift(ankle, 18, 2), "upper"); p.limbs.push(arm(p.shoulder, [145, 145], [164, 184]), arm(shift(p.shoulder, -7, -3), [137, 143], [152, 182], true));
    p.props.push(prop("pad", [142, 103], [158, 181], 12), prop("pad", [154, 190], [238, 190], 12), prop("frame", [174, 198], [174, 253]), prop("frame", [139, 253], [279, 253]), prop("roller", ankle, undefined, undefined, true), prop("frame", knee, ankle, 6)); return p;
  }
  if (pattern === "curl-leg") {
    p.shoulder = [132, 157]; p.hip = [216, 164]; p.head = [103, 151]; const knee: GuidePoint = [270, 170], ankle = radial(knee, 64, mix(3, -83, t));
    pairedLegs(p, p.hip, knee, ankle, shift(ankle, 14, 4), "upper"); p.limbs.push(arm(p.shoulder, [120, 194], [145, 214]), arm(shift(p.shoulder, -5, -5), [108, 186], [133, 207], true));
    p.props.push(prop("pad", [107, 176], [264, 188], 14), prop("frame", [132, 185], [132, 253]), prop("frame", [252, 195], [252, 253]), prop("frame", [103, 253], [283, 253]), prop("roller", ankle, undefined, undefined, true), prop("frame", knee, ankle, 5)); return p;
  }
  if (pattern === "thrust") {
    p.shoulder = [124, 151]; p.hip = radial(p.shoulder, 96, mix(32, 1, t)); p.head = [95, 136];
    const ankle: GuidePoint = [280, 245], knee = joint(p.hip, ankle, 70, 78, -1); pairedLegs(p, p.hip, knee, ankle, [308, 248], "upper");
    const hand = shift(p.hip, -4, -8); p.limbs.push(arm(p.shoulder, [159, 174], hand), arm(shift(p.shoulder, -4, -4), [150, 168], shift(hand, -12, -4), true));
    p.props.push(prop("pad", [55, 169], [137, 169], 13), prop("frame", [70, 178], [70, 253]), prop("frame", [124, 178], [124, 253]), prop("barbell", shift(p.hip, 0, -9), undefined, 113, true)); return p;
  }
  if (pattern === "calf" || pattern === "biceps" || pattern === "triceps") {
    const lift = pattern === "calf" ? t * 15 : 0; p.shoulder = [193, 84 - lift]; p.hip = [193, 152 - lift]; p.head = [193, 53 - lift];
    pairedLegs(p, p.hip, [197, 198 - lift], [201, 245 - lift], [229, 251], pattern === "calf" ? "lower" : undefined);
    let elbow: GuidePoint, hand: GuidePoint;
    if (pattern === "biceps") { elbow = [204, 145]; hand = radial(elbow, 54, mix(80, -72, t)); }
    else if (pattern === "triceps") { elbow = [207, 141]; hand = radial(elbow, 53, mix(-46, 78, t)); }
    else { elbow = [180, 131 - lift]; hand = [178, 182 - lift]; }
    p.limbs.push(arm(shift(p.shoulder, -6, -3), shift(elbow, -13, -3), shift(hand, -14, -3), true), arm(p.shoulder, elbow, hand));
    if (pattern === "biceps") p.props.push(prop("dumbbell", shift(hand, -14, -3), undefined, undefined, true), prop("dumbbell", hand, undefined, undefined, true));
    if (pattern === "triceps") p.props.push(prop("frame", [310, 251], [310, 24]), prop("frame", [310, 24], [264, 24]), prop("cable", [264, 24], hand), prop("handle", hand, undefined, undefined, true));
    return p;
  }
  // Plank is an isometric hold. The body must not flex back and forth with the playback cycle.
  p.shoulder = [126, 171]; p.hip = [207, 192]; p.head = [99, 158];
  pairedLegs(p, p.hip, [251, 204], [297, 217], [314, 245]);
  p.limbs.push(arm(shift(p.shoulder, 7, -6), [143, 235], [98, 235], true), arm(p.shoulder, [131, 240], [80, 240])); p.accentTorso = true;
  p.props.push(prop("pad", [58, 256], [338, 256], 6)); return p;
}

export function repetitionAmount(phase: number): number {
  if (!Number.isFinite(phase)) return 0;
  return (1 - Math.cos(Math.max(0, Math.min(1, phase)) * Math.PI * 2)) / 2;
}
export function canAnimateGuide(open: boolean, playing: boolean, visible: boolean, reducedMotion: boolean): boolean {
  return open && playing && visible && !reducedMotion;
}
