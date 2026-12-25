import { EXERCISES_3D } from "./talktofit-catalog";
export const muscleNames: Record<string,string> = {"Quads":"Ön bacak","Glutes":"Kalça","Adductors":"İç bacak","Hamstrings":"Arka bacak","Lower Back":"Bel","Core":"Merkez","Upper Back":"Üst sırt","Forearms":"Ön kol","Traps":"Trapez","Front Delts":"Ön omuz","Triceps":"Triseps","Side Delts":"Yan omuz","Hip Flexors":"Kalça fleksörleri","Biceps":"Biseps","Calves":"Baldır","Abductors":"Dış kalça","Obliques":"Yan karın","Rear Delts":"Arka omuz","Tibialis":"Ön kaval","Chest":"Göğüs","Lats":"Kanat","Neck":"Boyun"};

const normalize = (s:string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i").replace(/[^a-z0-9]+/g," ").trim();
export const GROUPS = [
  ["Göğüs", ["Chest"]], ["Sırt", ["Lats","Upper Back","Lower Back","Traps"]], ["Omuz", ["Front Delts","Side Delts","Rear Delts"]], ["Kol", ["Biceps","Triceps","Forearms"]], ["Bacak / Kalça", ["Quads","Glutes","Hamstrings","Adductors","Abductors","Calves","Hip Flexors","Tibialis"]], ["Karın", ["Core","Obliques"]],
] as const;
export const EQUIPMENT = [
  ["Halter", /\b(barbell|ez bar|landmine|smith)\b/], ["Dambıl", /\b(dumbbell|db)\b/], ["Kablo", /\b(cable|pulley)\b/], ["Makine", /\b(machine|lever|smith|leg press|pulldown|hack squat|pec deck)\b/], ["Bant", /\b(band|banded|resistance band)\b/], ["Vücut ağırlığı", /\b(bodyweight|push up|pull up|chin up|plank|dip|crunch)\b/], ["Kettlebell", /\bkettlebell\b/],
] as const;
const searchIndex = EXERCISES_3D.map(e => {
  const name = normalize(e.name);
  const equipment = EQUIPMENT.filter(([,pattern]) => pattern.test(name)).map(([label])=>label);
  const groupText = GROUPS.filter(([,names])=>e.muscles.some(m=>(names as readonly string[]).includes(m.name))).map(([label])=>label);
  return { e, name, equipment, text:normalize([e.name,...equipment,...groupText,...e.muscles.flatMap(m=>[m.name,muscleNames[m.name]||""])].join(" ")) };
});
export function searchExercises({query="",group="",equipment="",recentOnly=false,recent=[]}: {query?:string;group?:string;equipment?:string;recentOnly?:boolean;recent?:readonly string[]}={}) {
    const q=normalize(query), words=q.split(" ").filter(Boolean);
    const groupMuscles=GROUPS.find(([label])=>label===group)?.[1] as readonly string[]|undefined;
    const rows=searchIndex.filter(({e,text,equipment:types})=>
      (!groupMuscles||e.muscles.some(m=>groupMuscles.includes(m.name)&&m.share===Math.max(...e.muscles.map(m=>m.share))))&&
      (!equipment||types.includes(equipment as typeof types[number]))&&
      (!recentOnly||recent.includes(e.id))&&words.every(w=>text.includes(w)));
    const rank=(name:string)=>!q?0:name===q?0:name.startsWith(q)?1:name.includes(q)?2:3;
    return rows.sort((a,b)=>recentOnly?recent.indexOf(a.e.id)-recent.indexOf(b.e.id):rank(a.name)-rank(b.name)||a.e.name.localeCompare(b.e.name,"en")).map(r=>r.e);
}
