import assert from "node:assert/strict";
import test from "node:test";
import { getWorkoutRepInputMode, workoutExternalWeightInput } from "../lib/coaching/workout-input-mode";

test("verified bodyweight reps record zero external KG",()=>{
  for (const name of ["Push-Up","Pushup","Şınav","Pull Up","Pull-up","Barfiks","Üstten Tutuş Barfiks","Chest Dip","Chest Dips","Triceps Dips","Bench Dips","Diamond Push Up","Neutral Grip Pull Up","Chin Up"]) {
    const mode=getWorkoutRepInputMode(name);
    assert.equal(mode,"bodyweight-reps",name);
    assert.equal(workoutExternalWeightInput(mode,"87"),"0",name);
  }
});
test("weighted, assisted, ambiguous and timed movements are not inferred from a substring",()=>{
  for (const label of ["Weighted Push Up","Weighted Chest Dips","Assisted Pull Up","Band-Assisted Chin-Up","Incline Push-Up","Dip","Chins","push-up tempo","Plank","Weighted Plank","Machine Chest Press"]) {
    const mode=getWorkoutRepInputMode(label);
    assert.equal(mode,"external-load-reps",label);
    assert.equal(workoutExternalWeightInput(mode,"12,5"),"12,5");
  }
});
test("existing nonzero external load retains original editor, legacy zero does not",()=>{
  assert.equal(getWorkoutRepInputMode("Chest Dip",15),"external-load-reps");
  assert.equal(getWorkoutRepInputMode("Push Up",0),"bodyweight-reps");
});
