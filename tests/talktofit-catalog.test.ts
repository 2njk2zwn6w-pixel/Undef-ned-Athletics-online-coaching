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

import { AssetCache } from "../vendor/talktofit-v2/web/src/player/asset";
import { searchExercises, moveSelection } from "../lib/coaching/talktofit-search";

test("coach search ranks exact original names and filters Turkish muscle/equipment",()=>{
  assert.equal(searchExercises().length,680);
  assert.equal(searchExercises({query:"barbell bench press"})[0]?.id,"barbell-bench-press");
  assert.ok(searchExercises({query:"göğüs dambıl"}).length>0);
  assert.ok(searchExercises({group:"Göğüs"}).every(e=>e.muscles.some(m=>m.name==="Chest"&&m.share===Math.max(...e.muscles.map(m=>m.share)))));
  assert.ok(searchExercises({equipment:"Dambıl"}).every(e=>/dumbbell|\bdb\b/i.test(e.name)));
  assert.deepEqual(searchExercises({recentOnly:true,recent:["barbell-bench-press","bodyweight-squat"]}).map(e=>e.id),["barbell-bench-press","bodyweight-squat"]);
  assert.equal(searchExercises({query:"no-such-exercise-123"}).length,0);
});
test("asset loads coalesce, reuse completed promises, evict old entries and retry failures",async()=>{
  const cache=new AssetCache<number>(2);
  let calls=0;
  const load=async()=>++calls;
  const first=cache.get("one",load),second=cache.get("one",load);
  assert.equal(first,second);
  assert.deepEqual(await Promise.all([first,second]),[1,1]);
  assert.equal(await cache.get("one",load),1);
  await cache.get("two",load);await cache.get("three",load);
  assert.equal(await cache.get("one",load),4);
  await assert.rejects(cache.get("failed",async()=>{throw Error("network");}));
  assert.equal(await cache.get("failed",async()=>7),7);
});
test("coach can add directly or in a batch without waiting for animation",()=>{
  const source=(path:string)=>readFileSync(join(process.cwd(),path),"utf8");
  const ui=source("app/dashboard/v2/exercise-3d.tsx");
  assert.match(ui,/if\(onSelect\)\{rememberRecent\(\[e.id\]\);onSelect\(e\);return;\}/);
  assert.match(ui,/onAddMany\?\.\(list\)/);
  assert.match(ui,/<Exercise3DPlayer exercise=\{preview\}/);
  assert.match(source("app/dashboard/v2/programs.tsx"),/onAddMany=\{list=>addMany/);
});

test("mobile coach search, favorites and review preserve canonical movements",()=>{
  const favorites=["barbell-bench-press","bodyweight-squat"];
  assert.deepEqual(new Set(searchExercises({favoritesOnly:true,favorites}).map(e=>e.id)),new Set(favorites));
  for(const query of ["şınav","barfiks","kalça itiş","yana açış","çömelme"]) assert.ok(searchExercises({query}).length>0,query);
  const primary=searchExercises({group:"Göğüs"}), all=searchExercises({group:"Göğüs",includeSecondary:true});
  assert.ok(primary.every(e=>all.some(x=>x.id===e.id)));
  const original=["a","b","c"];
  assert.deepEqual(moveSelection(original,1,-1),["b","a","c"]);
  assert.deepEqual(moveSelection(original,0,-1),original);
  assert.deepEqual(moveSelection(original,1,1),["a","c","b"]);
  assert.deepEqual(original,["a","b","c"]);
  const ui=readFileSync(join(process.cwd(),"app/dashboard/v2/exercise-3d.tsx"),"utf8");
  assert.match(ui,/setChosen\(list=>moveSelection\(list,i,-1\)\)/);
  assert.match(ui,/localStorage\.setItem\(favoritesKey/);
  const css=readFileSync(join(process.cwd(),"app/dashboard/v2/exercise-picker.module.css"),"utf8");
  assert.match(css,/height:100dvh/);
  assert.match(css,/env\(safe-area-inset-bottom/);
});
