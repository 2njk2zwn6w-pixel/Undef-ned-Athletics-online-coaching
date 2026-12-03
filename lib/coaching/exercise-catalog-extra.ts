/**
 * Additional exercise variants. Original 19 WebP guides remain untouched.
 * Every new variant receives an original, self-hosted, two-pose SVG illustration.
 * These are stylized posture diagrams, not filmed animations or clinical technique references.
 */
import type { ExerciseGuide } from "./exercise-guides";

const GROUPS: readonly (readonly [string, string])[] = [["Göğüs","Dumbbell Bench Press;Incline Barbell Press;Decline Bench Press;Decline Dumbbell Press;Machine Chest Press;Incline Machine Chest Press;Pec Deck Fly;Dumbbell Fly;Incline Dumbbell Fly;Smith Machine Bench Press;Smith Machine Incline Press;Push Up;Weighted Push Up;Chest Dips;Cable Crossover;Low to High Cable Fly;High to Low Cable Fly;Single Arm Cable Fly;Floor Press;Landmine Chest Press"],["Sırt","T-Bar Row;Chest Supported Row;One Arm Dumbbell Row;Straight Arm Pulldown;Close Grip Lat Pulldown;Wide Grip Lat Pulldown;Reverse Grip Lat Pulldown;Assisted Pull Up;Neutral Grip Pull Up;Chin Up;Machine Row;Single Arm Cable Row;Seal Row;Pendlay Row;Meadows Row;Rack Pull;Conventional Deadlift;Wide Grip Seated Row;Landmine Row;Smith Machine Row;Dumbbell Pullover;Machine Pullover;Back Extension"],["Omuz","Arnold Press;Machine Shoulder Press;Standing Barbell Overhead Press;Seated Barbell Shoulder Press;Front Raise;Reverse Pec Deck;Cable Lateral Raise;Lean Away Cable Lateral Raise;Rear Delt Fly;Bent Over Reverse Fly;Cable Rear Delt Fly;Face Pull;Upright Row;Dumbbell Shrug;Barbell Shrug;Single Arm Landmine Press;Dumbbell High Pull;Incline Y Raise"],["Kol","Hammer Curl;Preacher Curl;EZ Bar Curl;Cable Curl;Incline Dumbbell Curl;Concentration Curl;Spider Curl;Reverse Curl;Bayesian Curl;Machine Biceps Curl;Cross Body Hammer Curl;Zottman Curl;Overhead Triceps Extension;Skull Crusher;Rope Pushdown;Reverse Grip Pushdown;Close Grip Bench Press;Triceps Dips;Single Arm Cable Pushdown;Cable Overhead Extension;French Press;Diamond Push Up;Bench Dips;Triceps Kickback;Cross Body Triceps Extension"],["Bacak","Hack Squat;Bulgarian Split Squat;Walking Lunge;Reverse Lunge;Seated Leg Curl;Standing Leg Curl;Smith Squat;Front Squat;Goblet Squat;Smith Machine Lunge;Single Leg Press;Horizontal Leg Press;Pendulum Squat;Belt Squat;Sissy Squat;Dumbbell Romanian Deadlift;Stiff Leg Deadlift;Sumo Deadlift;Good Morning;Step Up;Reverse Nordic Curl;Nordic Hamstring Curl;Single Leg Extension;Kettlebell Swing;Split Squat;Wall Sit;Box Squat;Glute Ham Raise;Cable Pull Through;Reverse Sled Drag"],["Kalça","Glute Bridge;Cable Glute Kickback;Abductor Machine;Adductor Machine;Cable Hip Abduction;Cable Hip Adduction;Smith Hip Thrust;Frog Pump;Reverse Hyperextension;Banded Lateral Walk"],["Baldır","Seated Calf Raise;Standing Machine Calf Raise;Donkey Calf Raise;Single Leg Calf Raise;Leg Press Calf Raise;Smith Calf Raise"],["Merkez","Crunch;Cable Crunch;Hanging Leg Raise;Hanging Knee Raise;Russian Twist;Mountain Climber;Ab Wheel Rollout;Dead Bug;Bird Dog;Side Plank;Reverse Crunch;Decline Sit Up;Pallof Press;Bicycle Crunch;Flutter Kick;Hollow Body Hold;Cable Woodchopper;Weighted Plank"],["Ön Kol","Wrist Curl;Reverse Wrist Curl;Farmer's Carry;Plate Pinch Hold"]];
const slug = (name: string) => name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type ExtraMovement = { readonly id: string; readonly name: string; readonly category: string; readonly equipment: string; readonly motion: string; readonly aliases: readonly string[] };

function motion(name: string, category: string): string {
 const n = name.toLowerCase();
 if (category === "Göğüs") return /fly|crossover/.test(n) ? "fly" : /push up/.test(n) ? "pushup" : /dips/.test(n) ? "dips" : /incline|landmine/.test(n) ? "press-incline" : "press-flat";
 if (category === "Sırt") return /pullover/.test(n) ? "pullover" : /pull.?up|chin up/.test(n) ? "pullup" : /pulldown/.test(n) ? "pulldown" : /deadlift|rack pull/.test(n) ? "hinge" : /extension/.test(n) ? "back-extension" : /supported|machine|seal/.test(n) ? "row-supported" : /cable|seated/.test(n) ? "row-cable" : "row";
 if (category === "Omuz") return /press/.test(n) ? "press-overhead" : /shrug/.test(n) ? "shrug" : /upright|high pull/.test(n) ? "upright-row" : /face pull/.test(n) ? "face-pull" : /rear|reverse|y raise/.test(n) ? "raise-rear" : /front/.test(n) ? "raise-front" : "raise-side";
 if (category === "Kol") return /push.?down/.test(n) ? "pushdown" : /triceps|crusher|french|extension|kickback/.test(n) ? "triceps-overhead" : /dips/.test(n) ? "dips" : /push up/.test(n) ? "pushup" : /bench press/.test(n) ? "press-flat" : "curl";
 if (category === "Bacak") return /curl|ham raise/.test(n) ? "leg-curl" : /leg extension|nordic/.test(n) ? "leg-extension" : /press/.test(n) ? "leg-press" : /deadlift|romanian|morning|swing|pull through/.test(n) ? "hinge" : /lunge|split squat/.test(n) ? "lunge" : /step up/.test(n) ? "step-up" : "squat";
 if (category === "Kalça") return /bridge|thrust|frog pump/.test(n) ? "glute-bridge" : /kickback/.test(n) ? "kickback" : /adductor|adduction/.test(n) ? "adduction" : /abduct|lateral walk/.test(n) ? "abduction" : "back-extension";
 if (category === "Baldır") return "calf";
 if (category === "Merkez") return /plank|mountain|ab wheel|bird dog|hollow/.test(n) ? "plank" : /leg raise|knee raise|flutter/.test(n) ? "leg-raise" : /twist|pallof|woodchop/.test(n) ? "twist" : "crunch";
 return /carry|pinch/.test(n) ? "carry" : "curl";
}

function equipment(name: string, category: string): string {
 const n = name.toLowerCase();
 if (n === "weighted push up") return "Ağırlık plakası";
 if (/smith/.test(n)) return "Smith makinesi";
 if (/machine|hack|pendulum|leg press|pec deck|abductor|adductor|belt squat|reverse hyper/.test(n)) return "Spor makinesi";
 if (/cable|pushdown|pulldown|crossover|face pull|bayesian|pallof|woodchop|straight arm/.test(n)) return "Kablo istasyonu";
 if (/dumbbell|arnold|hammer|goblet|front raise|lateral raise|fly|shrug|kickback|concentration/.test(n)) return "Dambıl";
 if (/ez bar|skull|preacher|french|spider/.test(n)) return "EZ bar / kol sehpası";
 if (/barbell|bench press|deadlift|rack pull|pendlay|seal row|good morning|floor press/.test(n)) return "Halter";
 if (/landmine|meadows/.test(n)) return "Landmine bar";
 if (/kettlebell/.test(n)) return "Kettlebell";
 if (/pull up|chin up|hanging/.test(n)) return "Barfiks barı";
 if (/dips/.test(n)) return "Paralel bar / sehpa";
 if (/wheel/.test(n)) return "Ab wheel";
 if (/plank|crunch|dead bug|bird dog|push up|mountain|frog pump|hollow|flutter/.test(n)) return "Mat / vücut ağırlığı";
 if (category === "Baldır") return "Baldır makinesi / step";
 if (category === "Bacak") return "Serbest ağırlık / makine";
 return "Serbest ağırlık";
}

const ALIASES: Record<string, readonly string[]> = {
 "dumbbell-bench-press":["Flat Dumbbell Press","Dambıl Bench Press"],
 "incline-barbell-press":["Incline Bench Press","Eğimli Halter Press"],
 "pec-deck-fly":["Butterfly Machine","Butterfly Fly"],
 "t-bar-row":["T Bar Row","T-Bar Çekiş"],
 "chest-supported-row":["Göğüs Destekli Row"],
 "one-arm-dumbbell-row":["Single Arm Dumbbell Row","Tek Kol Dambıl Row"],
 "assisted-pull-up":["Yardımlı Barfiks"],
 "chin-up":["Ters Tutuş Barfiks"],
 "arnold-press":["Arnold Dumbbell Press"],
 "reverse-pec-deck":["Reverse Butterfly"],
 "hammer-curl":["Çekiç Curl"],
 "preacher-curl":["Scott Curl"],
 "skull-crusher":["Lying Triceps Extension"],
 "seated-leg-curl":["Seated Hamstring Curl","Oturarak Leg Curl"],
 "front-squat":["Barbell Front Squat","Ön Squat"],
 "glute-bridge":["Yerde Kalça Köprüsü"],
 "push-up":["Şınav"],
 "cable-crunch":["Kablo Crunch"],
 "farmer-s-carry":["Farmers Walk"]
};

export const EXTRA_MOVEMENTS: readonly ExtraMovement[] = GROUPS.flatMap(([category, names]) =>
 names.split(";").map(name => ({ id: slug(name), name, category, equipment: equipment(name,category), motion: motion(name,category), aliases: ALIASES[slug(name)] ?? [] }))
);
export const findExtraMovement = (id: string): ExtraMovement | undefined => EXTRA_MOVEMENTS.find(item => item.id === id);

const LABELS: Record<string, readonly [string,string]> = {
 "press-flat":["Alt pozisyon","Yukarı itiş"],"press-incline":["Alt pozisyon","Yukarı itiş"],"fly":["Kollar açık","Önde birleştirme"],"pushup":["Alçalma","Yukarı itiş"],"dips":["Alçalma","Yukarı itiş"],
 "row":["Kollar uzatılmış","Kendine çekiş"],"row-supported":["Uzatma","Gövdeye çekiş"],"row-cable":["Uzatma","Gövdeye çekiş"],"pulldown":["Kollar yukarıda","Aşağı çekiş"],"pullup":["Asılış","Yukarı çekiş"],"pullover":["Geri uzanış","Öne çekiş"],"hinge":["Dik duruş","Kalçadan eğilme"],"back-extension":["Öne eğilme","Gövdeyi düzleştirme"],
 "press-overhead":["Omuz hizası","Baş üstü itiş"],"raise-front":["Kollar aşağıda","Öne kaldırış"],"raise-side":["Kollar aşağıda","Yana kaldırış"],"raise-rear":["Kollar aşağıda","Yana açış"],"face-pull":["Kollar uzatılmış","Yüze çekiş"],"upright-row":["Kollar aşağıda","Yukarı çekiş"],"shrug":["Omuzlar aşağıda","Omuzları yükseltme"],
 "curl":["Dirsekler açık","Dirsekleri bükme"],"pushdown":["Dirsekler bükülü","Aşağı itiş"],"triceps-overhead":["Dirsekler bükülü","Kolları uzatma"],
 "squat":["Ayakta duruş","Alçalma"],"lunge":["Ayakta duruş","Adım ve alçalma"],"step-up":["Yerde duruş","Platforma çıkış"],"leg-press":["Dizler bükülü","Dizleri uzatma"],"leg-curl":["Bacaklar uzatılmış","Dizleri bükme"],"leg-extension":["Dizler bükülü","Dizleri uzatma"],
 "glute-bridge":["Kalça aşağıda","Kalça yukarıda"],"kickback":["Bacak altında","Bacağı arkaya itiş"],"abduction":["Bacaklar kapalı","Bacakları açma"],"adduction":["Bacaklar açık","Bacakları kapatma"],"calf":["Topuklar aşağıda","Topukları kaldırma"],
 "crunch":["Gövde geride","Karın sıkışması"],"leg-raise":["Bacaklar aşağıda","Bacakları kaldırma"],"twist":["Bir yana dönüş","Diğer yana dönüş"],"plank":["İlk açı","İkinci açı"],"carry":["Tutuş","Taşıma"]
};
const CUES: Record<string, readonly [string,string,string]> = {
 "press-flat":["Omuzlarını ve bileklerini sağlam pozisyonda tut.","Ağırlığı kontrollü indir; ani sektirme yapma.","Gövdeni sabitleyerek kollarını uzat."],
 "press-incline":["Sırtını desteğe yerleştir ve omuzlarını sabitle.","Ağırlığı kontrollü indir, bileklerini hizalı tut.","Yukarı iterken belini aşırı kavisleme."],
 "fly":["Dirseklerini hafif bükülü tut.","Omuz kontrolünü koruyarak kolları açıp kapat.","Eklem sınırlarını zorlamadan hareketi yönet."],
 "row":["Gövde pozisyonunu koru.","Dirseklerini kendine çek; ağırlığı savurma.","Sırtını yuvarlamadan kontrollü uzat."],
 "pulldown":["Omuzlarını sabitleyip üst tutuş al.","Dirsekleri aşağıya yönlendirerek tutacağı çek.","Ağırlığı savurmadan başlangıca dön."],
 "curl":["Üst kolunu sabit tut.","Ağırlığı dirsekten bükerek kontrollü kaldır.","Gövdeyi sallamadan yavaşça indir."],
 "squat":["Ayaklarını sağlam basıp gövdeni sabitle.","Dizlerini ayak yönünde takip ettir.","Kontrollü derinlikten dengeli biçimde yüksel."],
 "hinge":["Sırtının doğal duruşunu koru.","Kalçanı geriye gönderirken yükü vücuda yakın tut.","Belini savurmadan kalçadan doğrul."],
 "lunge":["Adım genişliğini dengeli ayarla.","Öndeki ayağını zemine sabitle.","Kontrollü alçal ve başlangıca dön."],
 "leg-press":["Kalçanı ve sırtını desteğinde tut.","Dizleri sert kilitlemeden kontrollü uzat.","Yükü bırakmadan başlangıca dön."],
 "leg-curl":["Makine eksenini dizine hizala.","Kalçanı sabit tutarak dizini bük.","Ağırlığı bırakmadan kontrollü uzat."],
 "leg-extension":["Makine dönme noktasını dizine hizala.","Alt bacağını kontrollü biçimde kaldır.","Dizini sert kilitlemeden yavaşça indir."],
 "calf":["Ayak bileğini yana devirmeden bas.","Ayak ucunda kontrollü biçimde yüksel.","Sekmeden yavaşça topuklarını indir."],
 "press-overhead":["Gövdeni ve kaburgalarını sabitle.","Yükü kontrollü biçimde baş üstüne kaldır.","Belini geriye aşırı çukurlaştırma."]
};
const GROUP_MUSCLES: Record<string,string> = {"Göğüs":"Göğüs · ön omuz · triseps","Sırt":"Kanat · üst sırt · biseps","Omuz":"Omuz · üst sırt","Kol":"Biseps · triseps","Bacak":"Ön / arka bacak · kalça","Kalça":"Kalça · stabilizatörler","Baldır":"Baldır","Merkez":"Karın · gövde stabilizasyonu","Ön Kol":"Ön kol · kavrama"};
const GENERIC: readonly [string,string,string] = ["Duruşunu ve ekipmanı kendine uygun ayarla.","Vücudunu savurmadan kontrollü tekrarla.","Ağrısız hareket açıklığında çalış."];
const PREMIUM_IMAGES = new Set(["pec-deck-fly", "landmine-chest-press", "machine-chest-press", "dumbbell-bench-press", "incline-machine-chest-press", "incline-barbell-press", "decline-bench-press", "decline-dumbbell-press"]);
export const EXTRA_EXERCISE_GUIDES: readonly ExerciseGuide[] = EXTRA_MOVEMENTS.map(item => ({
 id:item.id,name:item.name,category:item.category,
 muscles:item.category === "Kol" ? (item.motion === "curl" ? "Biseps" : "Triseps") : GROUP_MUSCLES[item.category] || item.category,
 equipment:item.equipment, variant:item.name+" · "+item.equipment,aliases:item.aliases,
 cues:CUES[item.motion] || GENERIC,sourceUrls:[],
 image:PREMIUM_IMAGES.has(item.id) ? {src:"/exercises/3d/"+item.id+".webp",width:1774,height:887,alt:item.name+" hareketi için iki pozisyonlu 3D tarzı egzersiz görseli."} : {src:"/api/exercise-art/"+item.id,width:1774,height:887,alt:item.name+" hareketi için iki pozisyonlu stilize şematik egzersiz illüstrasyonu.",renderMode:"svg-diagram" as const},
 positionLabels:LABELS[item.motion] || ["Başlangıç pozisyonu","Bitiş pozisyonu"]
}));
