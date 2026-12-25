import assert from "node:assert/strict";
import {test} from "node:test";
import {statSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {EXERCISES_3D,findExercise3D,findExercise3DById} from "../lib/coaching/talktofit-catalog";

test("all 680 original names and male/female clips remain available",()=>{
  assert.equal(EXERCISES_3D.length,680);
  assert.equal(new Set(EXERCISES_3D.map(e=>e.id)).size,680);
  assert.equal(new Set(EXERCISES_3D.map(e=>e.name)).size,680);
  for(const e of EXERCISES_3D){
    assert.equal(findExercise3D(e.name)?.id,e.id);
    assert.equal(findExercise3DById(e.id)?.name,e.name);
    for(const sex of ["male","female"])assert.ok(statSync(join(process.cwd(),"public/exercises/talktofit-v2/clips",e.id+"-"+sex+".bin")).size>0);
  }
  assert.equal(findExercise3D("nonexistent exercise"),undefined);
});

test("staging selection and exercise detail use only the licensed catalog",()=>{
  const source=(path:string)=>readFileSync(join(process.cwd(),path),"utf8");
  for(const path of ["app/dashboard/v2/exercise-picker.tsx","app/dashboard/v2/programs.tsx","app/dashboard/v2/exercise-guide.tsx"]){
    const body=source(path);
    assert.doesNotMatch(body,/\b(?:EXERCISE_GUIDES|findExerciseGuide|UA_ANIMATIONS_ENABLED|YOUTUBE_EXERCISE_REFERENCES)\b/);
    assert.match(body,/talktofit-catalog/);
  }
  assert.match(source("app/dashboard/v2/programs.tsx"),/EXERCISES_3D\.map/);
  assert.match(source("app/api/exercise-art/[id]/route.ts"),/status: 404/);
  assert.match(JSON.parse(source("package.json")).scripts.prebuild,/prune-staging-exercise-media/);
});
