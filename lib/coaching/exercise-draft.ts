import type { TrainingExercise } from "./types";

// Pure domain operations shared by web/PWA and a future native client.
export type BatchTargets = Pick<TrainingExercise,"sets"|"reps"|"rir"|"rest_seconds">;
export const DEFAULT_BATCH_TARGETS: Readonly<BatchTargets> = {sets:3,reps:"8–12",rir:2,rest_seconds:90};
export const MAX_DAY_EXERCISES = 30;

export function validBatchTargets(value:BatchTargets):boolean {
  return Number.isInteger(value.sets)&&value.sets>=1&&value.sets<=30&&
    typeof value.reps==="string"&&value.reps.trim().length>0&&value.reps.length<=40&&
    (value.rir===null||Number.isInteger(value.rir)&&value.rir>=0&&value.rir<=10)&&
    Number.isInteger(value.rest_seconds)&&value.rest_seconds>=0&&value.rest_seconds<=900;
}
export function isUntouchedExercise(e:TrainingExercise):boolean {
  return !e.name.trim()&&!e.notes&&!e.imageUrl&&!e.video_url&&!e.legacy_entry&&
    e.sets===DEFAULT_BATCH_TARGETS.sets&&e.reps===DEFAULT_BATCH_TARGETS.reps&&e.rir===DEFAULT_BATCH_TARGETS.rir&&e.rest_seconds===DEFAULT_BATCH_TARGETS.rest_seconds;
}
export function availableExerciseSlots(exercises:readonly TrainingExercise[]):number {
  return Math.max(0,MAX_DAY_EXERCISES-exercises.length+(exercises.some(isUntouchedExercise)?1:0));
}
export function appendCatalogExercises(
  existing:readonly TrainingExercise[],
  names:readonly string[],
  targets:BatchTargets,
  newId:()=>string,
  resolveName:(name:string)=>string|undefined,
):TrainingExercise[] {
  if(!validBatchTargets(targets))return [...existing];
  const valid=[...new Set(names.map(resolveName).filter((name):name is string=>Boolean(name)))].slice(0,availableExerciseSlots(existing));
  if(!valid.length)return [...existing];
  const exercises=[...existing];
  const normalized={...targets,reps:targets.reps.trim()};
  const blank=exercises.findIndex(isUntouchedExercise);
  if(blank>=0)exercises[blank]={...exercises[blank],...normalized,name:valid.shift()!};
  for(const name of valid)exercises.push({id:newId(),name,...normalized,notes:""});
  return exercises;
}
