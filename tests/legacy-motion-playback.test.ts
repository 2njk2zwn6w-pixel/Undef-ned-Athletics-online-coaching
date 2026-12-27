import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,statSync} from "node:fs";
import {resolveProgramExercise3D} from "../lib/coaching/talktofit-catalog";
import {findLegacyMotionGuide,motionPose,drawMotion} from "../lib/coaching/legacy-motion-guides";

const historicalNames=[
  "lever shoulder press",
  "cable one arm tricep pushdown",
  "T-Bar Row",
  "Kelso Shrug",
  "Calf Raise",
  "Close Grip Lat Pulldown",
  "Single Arm Cable Row",
  "Chest Supported Row",
  "Single Arm Cable Pushdown",
  "Standing Calf Raise",
  "Chair Squat",
  "Wall Push-Up",
  "Standing Knee Raise",
  "Step Jack",
  "March in Place",
  "Standing Alternating Knee to Elbow",
  "Standing Side Step",
  "Cable Triceps Pushdown",
  "Straight Arm Pulldown",
  "Incline Dumbbell Curl",
  "Machine Shoulder Press",
  "Cable Overhead Extension"
];
test("historical plan names resolve to genuine 3D clips or exact labelled local motion guides",()=>{
 for(const name of historicalNames){
  const clip=resolveProgramExercise3D(name), local=findLegacyMotionGuide(name);
  assert.ok(clip||local,name);
  if(clip){assert.ok(clip.frames>0&&clip.fps>0,name);for(const sex of ["male","female"]){const path=`public/exercises/talktofit-v2/clips/${clip.id}-${sex}.bin`;assert.ok(existsSync(path),path);assert.ok(statSync(path).size>16,path);}}
  else if(local){assert.equal(motionPose(local,0).length,13);assert.notDeepEqual(motionPose(local,0),motionPose(local,local.seconds/4));const commands:string[]=[];const ctx=new Proxy({}, {get:(_,key)=> (...args:unknown[])=>commands.push(JSON.stringify([key,...args])),set:()=>true}) as unknown as CanvasRenderingContext2D;
    drawMotion(ctx,local,0);const before=commands.join("|");commands.length=0;drawMotion(ctx,local,local.seconds/4);assert.notEqual(before,commands.join("|"),name);}
 }
 assert.equal(resolveProgramExercise3D("not-a-real-exercise"),undefined);
 assert.equal(findLegacyMotionGuide("not-a-real-exercise"),undefined);
});
