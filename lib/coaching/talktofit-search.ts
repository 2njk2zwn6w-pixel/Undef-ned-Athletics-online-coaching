import { EXERCISES_3D } from "./talktofit-catalog";
export const muscleNames: Record<string,string> = {"Quads":"Ön bacak","Glutes":"Kalça","Adductors":"İç bacak","Hamstrings":"Arka bacak","Lower Back":"Bel","Core":"Merkez","Upper Back":"Üst sırt","Forearms":"Ön kol","Traps":"Trapez","Front Delts":"Ön omuz","Triceps":"Triseps","Side Delts":"Yan omuz","Hip Flexors":"Kalça fleksörleri","Biceps":"Biseps","Calves":"Baldır","Abductors":"Dış kalça","Obliques":"Yan karın","Rear Delts":"Arka omuz","Tibialis":"Ön kaval","Chest":"Göğüs","Lats":"Kanat","Neck":"Boyun"};

const normalize = (s:string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]+/g," ").trim();
export const GROUPS = [
  ["Göğüs", ["Chest"]], ["Sırt", ["Lats","Upper Back","Lower Back","Traps"]], ["Omuz", ["Front Delts","Side Delts","Rear Delts"]], ["Kol", ["Biceps","Triceps","Forearms"]], ["Bacak / Kalça", ["Quads","Glutes","Hamstrings","Adductors","Abductors","Calves","Hip Flexors","Tibialis"]], ["Karın", ["Core","Obliques"]], ["Boyun", ["Neck"]],
] as const;
export const EQUIPMENT = [
  ["Halter", /\b(barbell|ez bar|landmine|smith)\b/], ["Dambıl", /\b(dumbbell|db)\b/], ["Kablo", /\b(cable|pulley)\b/], ["Makine", /\b(machine|lever|smith|leg press|pulldown|hack squat|pec deck)\b/], ["Bant", /\b(band|banded|resistance band)\b/], ["Vücut ağırlığı", /\b(bodyweight|push up|pull up|chin up|plank|dip|crunch)\b/], ["Kettlebell", /\bkettlebell\b/],
] as const;
// These keywords improve Turkish discovery only; the licensed catalog names never change.
const ALIASES: readonly [RegExp,string][] = [
  [/\bbench press\b/,"göğüs press göğüs pres"], [/\bsquat\b/,"çömelme"], [/\bpush up\b/,"şınav"], [/\bpull up\b|\bchin up\b/,"barfiks"],
  [/\blat pulldown\b/,"kanat çekiş lat çekiş"], [/\brow\b/,"kürek çekiş"], [/\blateral raise\b/,"yana açış yan omuz"],
  [/\bshoulder press\b|\boverhead press\b/,"omuz basış omuz pres"], [/\bhip thrust\b/,"kalça itiş"], [/\bleg extension\b/,"bacak açma ön bacak"],
  [/\bleg curl\b/,"bacak bükme arka bacak"], [/\bcrunch\b|\bsit up\b/,"mekik"], [/\bdeadlift\b/,"yerden çekiş"], [/\blunge\b/,"hamle"], [/\bcalf raise\b/,"baldır kaldırma"],
  [/\btriceps pushdown\b|\btricep pushdown\b/,"triseps itiş arka kol"], [/\bbiceps curl\b|\bbicep curl\b/,"pazu biseps curl"],
];
const searchIndex = EXERCISES_3D.map(e => {
  const name = normalize(e.name);
  const equipment = EQUIPMENT.filter(([,pattern]) => pattern.test(name)).map(([label])=>label);
  const groupText = GROUPS.filter(([,names])=>e.muscles.some(m=>(names as readonly string[]).includes(m.name))).map(([label])=>label);
  return { e, name, equipment, text:normalize([e.name,...ALIASES.filter(([pattern])=>pattern.test(name)).map(([,keywords])=>keywords),...equipment,...groupText,...e.muscles.flatMap(m=>[m.name,muscleNames[m.name]||""])].join(" ")) };
});
export function searchExercises({query="",group="",equipment="",recentOnly=false,recent=[],favoritesOnly=false,favorites=[],includeSecondary=false}: {query?:string;group?:string;equipment?:string;recentOnly?:boolean;recent?:readonly string[];favoritesOnly?:boolean;favorites?:readonly string[];includeSecondary?:boolean}={}) {
    const q=normalize(query), words=q.split(" ").filter(Boolean);
    const groupMuscles=GROUPS.find(([label])=>label===group)?.[1] as readonly string[]|undefined;
    const rows=searchIndex.filter(({e,text,equipment:types})=>
      (!groupMuscles||e.muscles.some(m=>groupMuscles.includes(m.name)&&(includeSecondary||m.share===Math.max(...e.muscles.map(m=>m.share)))))&&
      (!equipment||types.includes(equipment as typeof types[number]))&&
      (!recentOnly||recent.includes(e.id))&&(!favoritesOnly||favorites.includes(e.id))&&words.every(w=>text.includes(w)));
    const rank=(name:string)=>!q?0:name===q?0:name.startsWith(q)?1:name.includes(q)?2:3;
    return rows.sort((a,b)=>recentOnly?recent.indexOf(a.e.id)-recent.indexOf(b.e.id):rank(a.name)-rank(b.name)||a.e.name.localeCompare(b.e.name,"en")).map(r=>r.e);
}

/** Reorder only the draft selection; never change a saved training plan. */
export function moveSelection<T>(items:readonly T[],index:number,direction:-1|1):T[]{
  const to=index+direction;
  if(index<0||index>=items.length||to<0||to>=items.length)return [...items];
  const result=[...items];[result[index],result[to]]=[result[to],result[index]];return result;
}
