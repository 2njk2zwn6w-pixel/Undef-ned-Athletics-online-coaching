import assert from "node:assert/strict";
import { test } from "node:test";
import { completeUAAnimationRelease, UA_ANIMATION_VERSION, type UAAnimationCatalogEntry } from "../lib/coaching/ua-animation-gate";
const catalog: UAAnimationCatalogEntry[] = Array.from({length:512},(_,i)=>({
  id: "EX-"+String(i+1).padStart(4,"0"),name:"Test "+i,category:"Test",muscles:"Test",equipment:"Test",
  aliases:[],environment:"gym",motionReference:"test-"+i,
}));
const make = () => ({version:UA_ANIMATION_VERSION,complete:true,assets:catalog.map((row,i)=>({
  id:row.id,src:"/exercises/animations/ua-photo-v29/"+row.id+".mp4",
  poster:"/exercises/animations/ua-photo-v29/"+row.id+".webp",
  sha256:String(i+1).padStart(64,"0"),posterSha256:String(i+513).padStart(64,"0"),technicalChecked:true,width:886,height:886,duration:6,formChecked:true,styleChecked:true,
}))});
test("full reviewed release enables exactly 512",()=>assert.equal(completeUAAnimationRelease(make(),catalog).size,512));
test("incomplete or disabled release is never visible",()=>{
  const data=make();data.assets.pop();assert.equal(completeUAAnimationRelease(data,catalog).size,0);
  const full=make();full.complete=false;assert.equal(completeUAAnimationRelease(full,catalog).size,0);
});
test("wrong version, stale/failed review and duplicated videos fail closed",()=>{
  const data=make();data.assets[4].formChecked=false;assert.equal(completeUAAnimationRelease(data,catalog).size,0);
  const d=make();d.assets[5].sha256=d.assets[4].sha256;assert.equal(completeUAAnimationRelease(d,catalog).size,0);
  const v=make();v.version="old";assert.equal(completeUAAnimationRelease(v,catalog).size,0);
});
test("invalid URL or mismatched ID cannot map to another exercise",()=>{
  const d=make();d.assets[6].src=d.assets[7].src;assert.equal(completeUAAnimationRelease(d,catalog).size,0);
  const f=make();f.assets[7].id=f.assets[6].id;assert.equal(completeUAAnimationRelease(f,catalog).size,0);
});

test("technical preview requires explicit opt-in and technical validation",()=>{
  const preview={...make(),mode:"technical_preview"};
  preview.assets.forEach(a=>{a.formChecked=false;a.styleChecked=false;});
  assert.equal(completeUAAnimationRelease(preview,catalog).size,0);
  assert.equal(completeUAAnimationRelease(preview,catalog,true).size,512);
  preview.assets[12].technicalChecked=false;
  assert.equal(completeUAAnimationRelease(preview,catalog,true).size,0);
});
