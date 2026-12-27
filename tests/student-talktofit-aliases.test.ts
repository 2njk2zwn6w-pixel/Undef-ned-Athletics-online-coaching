import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { resolveProgramExercise3D } from "../lib/coaching/talktofit-catalog";
const aliases = {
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
test("reviewed legacy names resolve to licensed Talktofit clips for both avatars",()=>{
 for(const [name,id] of Object.entries(aliases)){
  assert.equal(resolveProgramExercise3D(name)?.id,id,name);
  for(const sex of ["male","female"]){
    const path=`public/exercises/talktofit-v2/clips/${id}-${sex}.bin`;
    assert.ok(existsSync(path),path);
    assert.ok(statSync(path).size>16,path);
  }
 }
});
test("unavailable variants are not silently mapped to unrelated clips",()=>{
 for(const name of ["Kelso Shrug","Calf Raise","Standing Calf Raise","Chair Squat","Wall Push-Up","Standing Knee Raise","Step Jack","March in Place","Standing Alternating Knee to Elbow","Standing Side Step"])assert.equal(resolveProgramExercise3D(name),undefined,name);
});
