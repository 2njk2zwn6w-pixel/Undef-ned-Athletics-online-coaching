import assert from "node:assert/strict";
import {test} from "node:test";
import {findExercise3D,resolveProgramExercise3D,EXERCISES_3D} from "../lib/coaching/talktofit-catalog";
import {normalizeTraining,sameMovement,selectMovementHistory} from "../lib/coaching/workouts";
const checked = [
  {
    "name": "Abductor Machine",
    "id": "machine-hip-abduction",
    "active": 4,
    "templates": 0
  },
  {
    "name": "Adductor Machine",
    "id": "machine-hip-adduction",
    "active": 4,
    "templates": 0
  },
  {
    "name": "Assisted Pull Up",
    "id": "machine-assisted-pull-up",
    "active": 5,
    "templates": 2
  },
  {
    "name": "assisted standing chin-up",
    "id": null,
    "active": 1,
    "templates": 0
  },
  {
    "name": "band bench press",
    "id": null,
    "active": 1,
    "templates": 0
  },
  {
    "name": "barbell incline bench press",
    "id": "barbell-incline-bench-press",
    "active": 1,
    "templates": 0
  },
  {
    "name": "Bench Press",
    "id": "barbell-bench-press",
    "active": 6,
    "templates": 0
  },
  {
    "name": "Biceps Curl",
    "id": "dumbbell-curl",
    "active": 2,
    "templates": 0
  },
  {
    "name": "Bird Dog",
    "id": "bird-dog",
    "active": 4,
    "templates": 0
  },
  {
    "name": "Cable Biceps Curl",
    "id": "cable-bar-curl",
    "active": 0,
    "templates": 1
  },
  {
    "name": "Cable Crunch",
    "id": "kneeling-cable-crunch",
    "active": 8,
    "templates": 2
  },
  {
    "name": "cable curl",
    "id": "cable-bar-curl",
    "active": 5,
    "templates": 0
  },
  {
    "name": "Cable Curl",
    "id": "cable-bar-curl",
    "active": 4,
    "templates": 1
  },
  {
    "name": "Cable Fly",
    "id": "cable-pec-fly",
    "active": 3,
    "templates": 0
  },
  {
    "name": "Cable Lateral Raise",
    "id": "cable-low-single-arm-lateral-raise",
    "active": 10,
    "templates": 2
  },
  {
    "name": "cable one arm tricep pushdown",
    "id": null,
    "active": 3,
    "templates": 0
  },
  {
    "name": "cable pushdown (with rope attachment)",
    "id": "cable-rope-pushdown",
    "active": 10,
    "templates": 0
  },
  {
    "name": "Cable Rear Delt Fly",
    "id": "cable-crossover-rear-delt-fly",
    "active": 3,
    "templates": 0
  },
  {
    "name": "Calf Raise",
    "id": null,
    "active": 3,
    "templates": 0
  },
  {
    "name": "Cat-Cow",
    "id": "cat-camel",
    "active": 2,
    "templates": 0
  },
  {
    "name": "Chair Squat",
    "id": null,
    "active": 2,
    "templates": 0
  },
  {
    "name": "Chest Supported Row",
    "id": null,
    "active": 11,
    "templates": 2
  },
  {
    "name": "Close Grip Lat Pulldown",
    "id": null,
    "active": 5,
    "templates": 0
  },
  {
    "name": "crunch floor",
    "id": "crunches",
    "active": 3,
    "templates": 0
  },
  {
    "name": "Dead Bug",
    "id": "dead-bug",
    "active": 11,
    "templates": 2
  },
  {
    "name": "dumbbell incline bench press",
    "id": "dumbbell-incline-bench-press",
    "active": 8,
    "templates": 0
  },
  {
    "name": "Glute Bridge",
    "id": "glute-bridge",
    "active": 4,
    "templates": 0
  },
  {
    "name": "Hack Squat",
    "id": "machine-hack-squat",
    "active": 0,
    "templates": 2
  },
  {
    "name": "Hammer Curl",
    "id": "dumbbell-hammer-curl",
    "active": 10,
    "templates": 2
  },
  {
    "name": "Hip Thrust",
    "id": "barbell-hip-thrust",
    "active": 5,
    "templates": 2
  },
  {
    "name": "Incline Dumbbell Press",
    "id": "dumbbell-incline-bench-press",
    "active": 0,
    "templates": 2
  },
  {
    "name": "Incline Machine Chest Press",
    "id": "incline-machine-chest-press",
    "active": 2,
    "templates": 1
  },
  {
    "name": "Incline Machine Press",
    "id": "incline-machine-chest-press",
    "active": 0,
    "templates": 1
  },
  {
    "name": "Kelso Shrug",
    "id": null,
    "active": 3,
    "templates": 0
  },
  {
    "name": "Lat Pulldown",
    "id": "lat-pulldown",
    "active": 7,
    "templates": 2
  },
  {
    "name": "Lateral Raise",
    "id": "dumbbell-lateral-raise",
    "active": 5,
    "templates": 0
  },
  {
    "name": "Lean Away Cable Lateral Raise",
    "id": "leaning-cable-lateral-raise",
    "active": 2,
    "templates": 0
  },
  {
    "name": "Leg Curl",
    "id": "lying-leg-curl",
    "active": 12,
    "templates": 1
  },
  {
    "name": "Leg Extension",
    "id": "machine-leg-extension",
    "active": 4,
    "templates": 2
  },
  {
    "name": "Leg Press",
    "id": "machine-leg-press",
    "active": 12,
    "templates": 2
  },
  {
    "name": "lever chest press",
    "id": "machine-chest-press",
    "active": 7,
    "templates": 0
  },
  {
    "name": "lever high row",
    "id": "hammer-strength-high-row",
    "active": 5,
    "templates": 0
  },
  {
    "name": "lever incline chest press",
    "id": "incline-machine-chest-press",
    "active": 7,
    "templates": 0
  },
  {
    "name": "lever lateral raise",
    "id": "machine-lateral-raise",
    "active": 5,
    "templates": 0
  },
  {
    "name": "lever leg extension",
    "id": "machine-leg-extension",
    "active": 13,
    "templates": 0
  },
  {
    "name": "lever lying leg curl",
    "id": "lying-leg-curl",
    "active": 3,
    "templates": 0
  },
  {
    "name": "lever seated calf raise",
    "id": "machine-seated-calf-raise",
    "active": 5,
    "templates": 0
  },
  {
    "name": "lever seated fly",
    "id": "machine-pec-fly",
    "active": 10,
    "templates": 0
  },
  {
    "name": "lever seated leg curl",
    "id": "seated-leg-curl",
    "active": 7,
    "templates": 0
  },
  {
    "name": "lever seated reverse fly",
    "id": "reverse-pec-deck",
    "active": 7,
    "templates": 0
  },
  {
    "name": "lever shoulder press",
    "id": null,
    "active": 5,
    "templates": 0
  },
  {
    "name": "lever standing calf raise",
    "id": "standing-calf-raise-machine",
    "active": 2,
    "templates": 0
  },
  {
    "name": "Lying Leg Curl",
    "id": "lying-leg-curl",
    "active": 0,
    "templates": 1
  },
  {
    "name": "Machine Chest Press",
    "id": "machine-chest-press",
    "active": 2,
    "templates": 2
  },
  {
    "name": "Machine High Row",
    "id": "hammer-strength-high-row",
    "active": 0,
    "templates": 2
  },
  {
    "name": "Machine Hip Thrust",
    "id": "machine-hip-thrust",
    "active": 2,
    "templates": 0
  },
  {
    "name": "Machine Lateral Raise",
    "id": "machine-lateral-raise",
    "active": 0,
    "templates": 2
  },
  {
    "name": "March in Place",
    "id": null,
    "active": 2,
    "templates": 0
  },
  {
    "name": "Pec Deck Fly",
    "id": "machine-pec-fly",
    "active": 2,
    "templates": 2
  },
  {
    "name": "Preacher Curl",
    "id": "ez-bar-preacher-curl",
    "active": 3,
    "templates": 0
  },
  {
    "name": "Pull Up",
    "id": "pull-ups",
    "active": 3,
    "templates": 0
  },
  {
    "name": "Rear Delt Fly",
    "id": "dumbbell-rear-delt-fly",
    "active": 3,
    "templates": 0
  },
  {
    "name": "Reverse Pec Deck",
    "id": "reverse-pec-deck",
    "active": 2,
    "templates": 2
  },
  {
    "name": "Romanian Deadlift",
    "id": "barbell-romanian-deadlift",
    "active": 8,
    "templates": 2
  },
  {
    "name": "Rope Pushdown",
    "id": "cable-rope-pushdown",
    "active": 2,
    "templates": 1
  },
  {
    "name": "Rope Triceps Pushdown",
    "id": "cable-rope-pushdown",
    "active": 0,
    "templates": 1
  },
  {
    "name": "Seated Cable Row",
    "id": "machine-seated-cable-row",
    "active": 2,
    "templates": 0
  },
  {
    "name": "Seated Calf Raise",
    "id": "seated-calf-raise",
    "active": 4,
    "templates": 2
  },
  {
    "name": "Seated Leg Curl",
    "id": "seated-leg-curl",
    "active": 0,
    "templates": 2
  },
  {
    "name": "Single Arm Cable Pushdown",
    "id": null,
    "active": 2,
    "templates": 0
  },
  {
    "name": "Single Arm Cable Row",
    "id": null,
    "active": 3,
    "templates": 0
  },
  {
    "name": "sled hack squat",
    "id": "machine-hack-squat",
    "active": 5,
    "templates": 0
  },
  {
    "name": "smith incline bench press",
    "id": "smith-machine-incline-bench-press",
    "active": 3,
    "templates": 0
  },
  {
    "name": "Standing Alternating Knee to Elbow",
    "id": null,
    "active": 2,
    "templates": 0
  },
  {
    "name": "Standing Calf Raise",
    "id": null,
    "active": 5,
    "templates": 1
  },
  {
    "name": "Standing Knee Raise",
    "id": null,
    "active": 2,
    "templates": 0
  },
  {
    "name": "Standing Machine Calf Raise",
    "id": "standing-calf-raise-machine",
    "active": 0,
    "templates": 1
  },
  {
    "name": "Standing Side Step",
    "id": null,
    "active": 2,
    "templates": 0
  },
  {
    "name": "Step Jack",
    "id": null,
    "active": 2,
    "templates": 0
  },
  {
    "name": "T-Bar Row",
    "id": null,
    "active": 3,
    "templates": 0
  },
  {
    "name": "Walking Lunge",
    "id": "walking-lunge",
    "active": 5,
    "templates": 2
  },
  {
    "name": "Wall Push-Up",
    "id": null,
    "active": 2,
    "templates": 0
  },
  {
    "name": "Wide Grip Lat Pulldown",
    "id": "wide-grip-lat-pulldown",
    "active": 2,
    "templates": 0
  }
];
test("every audited production plan and template name resolves only to its reviewed ID or remains unmatched",()=>{
 for(const row of checked) assert.equal(resolveProgramExercise3D(row.name)?.id??null,row.id,row.name);
 assert.equal(EXERCISES_3D.length,680); assert.equal(findExercise3D("Bench Press"),undefined);
 assert.equal(resolveProgramExercise3D("Kelso Shrug"),undefined);
 assert.equal(resolveProgramExercise3D("Wall Push-Up"),undefined);
});
test("aliases do not mutate plans, IDs, targets, custom links or legacy tracking keys",()=>{
 const input=[{id:"day",day:"Day",exercises:[{id:"old",name:"Leg Curl",sets:4,reps:"8-12",rir:2,rest_seconds:120,notes:"coach note",video_url:"https://example.org/demo",legacy_entry:"track"},{id:"custom",name:"Kelso Shrug",sets:3,reps:"10",rir:1,rest_seconds:90,notes:"keep"}]}];
 const before=JSON.stringify(input); const rows=normalizeTraining(input,"plan"); rows[0].exercises.forEach(e=>resolveProgramExercise3D(e.name));
 assert.equal(JSON.stringify(input),before); assert.deepEqual(rows[0].exercises,input[0].exercises);
 assert.ok(sameMovement("Leg Curl","Lying Leg Curl")); assert.ok(sameMovement("Bench Press","Barbell Bench Press"));
 assert.equal(sameMovement("Leg Curl","Seated Leg Curl"),false); assert.equal(sameMovement("Kelso Shrug","Dumbbell Shrug"),false);
 const record=(name:string)=>({id:name,athlete_id:"a",session_id:"previous",exercise_id:"slot",exercise_name:name,set_index:0,weight_kg:80,reps:10,completed:true,updated_at:"2026-12-01"});
 const past=selectMovementHistory({id:"old",name:"Lying Leg Curl"},[record("Leg Curl"),record("Seated Leg Curl")],[]);
 assert.deepEqual(past.prior.map(r=>r.exercise_name),["Leg Curl"]);
});
