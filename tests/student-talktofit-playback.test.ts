import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync, readFileSync } from "node:fs";
import { resolveProgramExercisePlayback, resolveProgramExercise3D } from "../lib/coaching/talktofit-catalog";
import { sameMovement } from "../lib/coaching/workouts";
import { readClip } from "../vendor/talktofit-v2/web/src/player/asset";
// Exercise names only; no student identifiers or plan data.
const programNames = [
  "Bench Press",
  "Cable Lateral Raise",
  "lever shoulder press",
  "smith incline bench press",
  "lever seated fly",
  "cable one arm tricep pushdown",
  "Cable Crunch",
  "Pull Up",
  "T-Bar Row",
  "Kelso Shrug",
  "Cable Rear Delt Fly",
  "Preacher Curl",
  "Leg Press",
  "Romanian Deadlift",
  "lever leg extension",
  "Leg Curl",
  "Calf Raise",
  "crunch floor",
  "dumbbell incline bench press",
  "Lateral Raise",
  "Cable Fly",
  "cable pushdown (with rope attachment)",
  "Close Grip Lat Pulldown",
  "Single Arm Cable Row",
  "Rear Delt Fly",
  "Hammer Curl",
  "Machine Chest Press",
  "Chest Supported Row",
  "Pec Deck Fly",
  "Lean Away Cable Lateral Raise",
  "Biceps Curl",
  "Rope Pushdown",
  "Leg Extension",
  "Abductor Machine",
  "Adductor Machine",
  "Seated Calf Raise",
  "Dead Bug",
  "Incline Machine Chest Press",
  "Wide Grip Lat Pulldown",
  "Reverse Pec Deck",
  "Cable Curl",
  "Single Arm Cable Pushdown",
  "Machine Hip Thrust",
  "Bird Dog",
  "Lat Pulldown",
  "lever chest press",
  "cable curl",
  "lever seated leg curl",
  "Standing Calf Raise",
  "Assisted Pull Up",
  "lever high row",
  "lever incline chest press",
  "lever lateral raise",
  "lever seated reverse fly",
  "sled hack squat",
  "Hip Thrust",
  "lever lying leg curl",
  "Walking Lunge",
  "lever seated calf raise",
  "lever standing calf raise",
  "Chair Squat",
  "Wall Push-Up",
  "Standing Knee Raise",
  "Step Jack",
  "Seated Cable Row",
  "March in Place",
  "Glute Bridge",
  "Standing Alternating Knee to Elbow",
  "Standing Side Step",
  "Cat-Cow",
  "Incline Dumbbell Press",
  "Cable Triceps Pushdown",
  "Neutral Grip Lat Pulldown",
  "Straight Arm Pulldown",
  "Incline Dumbbell Curl",
  "Hack Squat",
  "Seated Leg Curl",
  "Machine Shoulder Press",
  "Dumbbell Lateral Raise",
  "Smith Machine Incline Press",
  "Dumbbell Bench Press",
  "Hammer Strength Iso-Lateral Row",
  "Standing Machine Calf Raise",
  "Machine Lateral Raise",
  "Cable Overhead Extension",
  "Dumbbell Pullover",
  "assisted standing chin-up",
  "band bench press",
  "Band Row",
  "Banded Clamshell",
  "Barbell Hip Thrust",
  "barbell incline bench press",
  "Bodyweight Hip Abduction",
  "Bodyweight Squat",
  "Cable Kickback",
  "Cable Rope Face Pulls",
  "Cable Rope Pushdown",
  "Crunches",
  "Dead Hang",
  "Dumbbell Curl",
  "Dumbbell Goblet Squat",
  "Dumbbell Laying Reverse Fly",
  "Dumbbell Seated Lateral Raises",
  "Dumbbell Seated Overhead Press",
  "Dumbbell Seated Overhead Tricep Extension",
  "Elliptical",
  "Fire Hydrants",
  "Floor Press",
  "Front Plank on Elbows",
  "Incline Push Up",
  "Kettlebell Romanian Deadlift",
  "Kneeling Cable Crunch",
  "Lying Straight Leg Raise",
  "Machine Hip Abduction",
  "Machine Leg Extension",
  "Machine Leg Press",
  "Machine Seated Cable Row",
  "Prone Y T Raises",
  "Pull Ups",
  "Push Up",
  "Quadruped Bent Knee Hip Extension",
  "Reverse Crunch",
  "Seated Dumbbell Curl",
  "Selectorized Overhead Press Machine",
  "Standing Calf Raise (Machine)",
  "Supermans"
];
const root="public/exercises/talktofit-v2";
test("every audited program name has a licensed Talktofit playback clip and complete dependencies",()=>{
 const ids=new Set<string>();
 for(const name of programNames){const resolved=resolveProgramExercisePlayback(name);assert.ok(resolved,name);ids.add(resolved.exercise.id);}
 for(const id of ids)for(const sex of ["male","female"]){
   const path=`${root}/clips/${id}-${sex}.bin`;
   const data=new Uint8Array(readFileSync(path));
   const clip=readClip(data.buffer);
   assert.ok(clip.header.fps>0,path);
   for(const [offset,size] of Object.values(clip.header.layout))assert.ok(offset>=0&&size>=0&&offset+size<=data.byteLength,path);
   for(const ext of ["json","bin"]){const rig=`${root}/rigs/${clip.header.rig}.${ext}`;assert.ok(existsSync(rig)&&statSync(rig).size>0,rig);}
   const parts=[...(clip.header.pieces??[]).map(p=>p[0]),...(clip.header.rigid??[]),clip.header.prop,clip.header.stationary].filter((v):v is string=>!!v);
   for(const part of new Set(parts))for(const ext of ["json","bin"]){const asset=`${root}/equipment/${part}.${ext}`;assert.ok(existsSync(asset)&&statSync(asset).size>0,asset);}
   assert.ok(existsSync(`${root}/skins/${sex}.jpg`));
 }
});
test("reference animation aliases do not share set history or alter exercise identity",()=>{
 assert.equal(resolveProgramExercisePlayback("March in Place")?.exercise.id,"walking-knee-hugs");
 assert.equal(resolveProgramExercisePlayback("Standing Knee Raise")?.exercise.id,"walking-knee-hugs");
 assert.equal(resolveProgramExercise3D("March in Place"),undefined);
 assert.equal(sameMovement("March in Place","Standing Knee Raise"),false);
 assert.equal(sameMovement("Wall Push-Up","Incline Push Up"),false);
 assert.equal(resolveProgramExercisePlayback("assisted standing chin-up")?.exercise.id,"chin-ups");
 assert.equal(resolveProgramExercisePlayback("band bench press")?.exercise.id,"dumbbell-bench-press");
 assert.equal(resolveProgramExercise3D("assisted standing chin-up"),undefined);
 assert.equal(resolveProgramExercise3D("band bench press"),undefined);
 assert.equal(sameMovement("band bench press","Dumbbell Bench Press"),false);
 assert.equal(resolveProgramExercisePlayback("totally unknown movement"),undefined);
});
