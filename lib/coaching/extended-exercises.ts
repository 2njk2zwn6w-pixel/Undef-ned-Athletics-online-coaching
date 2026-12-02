import { EXERCISE_GUIDES, findExerciseGuide, normalizeExerciseAlias, type ExerciseGuide } from "./exercise-guides";

/**
 * RepDB's free catalogue is licensed for IN-APP display with a visible credit.
 * Do not commit, mirror, publish or expose its full source as an API/dataset.
 * Originals stay in the app. Only a normalized in-memory view is passed to
 * authenticated dashboards. Source: https://github.com/RepDB/exercise-dataset
 */
const SOURCE = "https://raw.githubusercontent.com/RepDB/exercise-dataset/main/exercises.json";
const ART_ROOT = "https://raw.githubusercontent.com/RepDB/exercise-dataset/main/";
const VALID_ART = /^images\/flat\/[a-z0-9-]+-(?:start|peak|main)\.webp$/;
const CATEGORIES: Record<string, string> = {
  chest:"Göğüs",back:"Sırt",shoulders:"Omuz",upper_arms:"Kol",
  lower_arms:"Ön Kol",upper_legs:"Bacak",lower_legs:"Baldır",
  core:"Karın",full_body:"Tüm Vücut",
};
const EQUIPMENT: Record<string,string> = {
  dumbbell:"Dambıl",barbell:"Halter",kettlebell:"Kettlebell",
  cable:"Kablo",pull_up_bar:"Barfiks barı",ez_bar:"EZ bar",
  resistance_band:"Direnç bandı",loop_band:"Mini band",
  smith_machine:"Smith makinesi",flat_bench:"Düz sehpa",
  stability_ball:"Pilates topu",leg_press:"Leg press",dip_station:"Dip istasyonu",
  leg_curl:"Leg curl",lat_pulldown_machine:"Lat pulldown",
  leg_extension:"Leg extension",rings:"Halka",plates:"Ağırlık plakası",
};
const CATEGORY_TYPE: Record<string,string> = {
  strength:"Kuvvet",stretching:"Esneme",cardio:"Kardiyo",olympic:"Olimpik kaldırış",plyometrics:"Pliyometrik",
};
type FreeExercise = {
  id?: unknown;name_en?:unknown;description_en?:unknown;body_part?:unknown;category?:unknown;
  equipment?:unknown;primary_muscles?:unknown;secondary_muscles?:unknown;
  instructions_en?:unknown;tips_en?:unknown;
  images?: {flat?: {main?:unknown;start?:unknown;peak?:unknown}};
};
const asText = (value:unknown,max=300):string => typeof value==="string"?value.slice(0,max).trim():"";
const asTextList = (value:unknown, max=5):string[] =>
  Array.isArray(value) ? value.filter((v):v is string=>typeof v==="string"&&v.length>0).slice(0,max).map(v=>v.slice(0,240)) : [];
const artPath = (value:unknown):string|undefined => typeof value==="string" && VALID_ART.test(value)?ART_ROOT+value:undefined;
const label = (value:string):string => value.replaceAll("_"," ").replace(/\b\w/g, ch=>ch.toLocaleUpperCase("tr-TR"));

export function normalizeFreeExercises(records:readonly FreeExercise[]): ExerciseGuide[] {
  const already=new Set(EXERCISE_GUIDES.flatMap(g=>[g.name,...g.aliases].map(normalizeExerciseAlias)));
  const collected:ExerciseGuide[]=[];
  for(const record of records){
    const id=asText(record.id,110),name=asText(record.name_en,120);
    if(!/^[a-z0-9-]{2,110}$/.test(id)||!name||already.has(normalizeExerciseAlias(name))||findExerciseGuide(name))continue;
    const first=artPath(record.images?.flat?.start)??artPath(record.images?.flat?.main)??artPath(record.images?.flat?.peak);
    if(!first)continue;
    const second=artPath(record.images?.flat?.start)?artPath(record.images?.flat?.peak):undefined;
    const category=CATEGORIES[asText(record.body_part)]??"Diğer";
    const equipment=asText(record.equipment);
    const primary=asTextList(record.primary_muscles,4).map(label);
    const secondary=asTextList(record.secondary_muscles,4).map(label);
    const cues=[...asTextList(record.tips_en,3),...asTextList(record.instructions_en,4)].slice(0,6);
    const src=first;
    const optionalSecond=second && second!==first ? {src:second,width:512,height:512,alt:`${name} — bitiş pozisyonu`}:undefined;
    collected.push({
      id:"repdb-"+id,name,category,
      muscles:[...primary,...secondary].join(" · ")||category,
      equipment:EQUIPMENT[equipment]??(equipment?label(equipment):"Vücut ağırlığı"),
      variant:(CATEGORY_TYPE[asText(record.category)]??"Egzersiz")+" · "+asText(record.description_en,125),
      aliases:[], cues:cues.length?cues:["Hareketi kontrollü uygula."],
      sourceUrls:["https://exercise-dataset.com/exercise/"+id+"/"],
      image:{src,width:512,height:512,alt:`${name} hareketinin başlangıç pozisyonu`},
      ...(optionalSecond?{imageEnd:optionalSecond}:{}),
      visualStyle:"illustration",
      positionLabels:optionalSecond?["Başlangıç","Bitiş"]:["Tek pozisyon",""],
    });
    already.add(normalizeExerciseAlias(name));
  }
  return collected;
}

export async function loadExtendedExerciseCatalog():Promise<ExerciseGuide[]> {
  try{
    const response=await fetch(SOURCE,{next:{revalidate:86400},signal:AbortSignal.timeout(10000)});
    if(!response.ok)return [];
    const body:unknown=await response.json();
    if(!body||typeof body!=="object"||!("exercises" in body))return [];
    const exercises=(body as {exercises?:unknown}).exercises;
    if(!Array.isArray(exercises)||exercises.length>2000)return [];
    return normalizeFreeExercises(exercises as FreeExercise[]);
  }catch{
    // External catalogue is optional; user training/history and 19 local guides survive outages.
    return [];
  }
}
