import { readFileSync, statSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, relative } from "node:path";
const root=process.cwd();
const read=(p)=>JSON.parse(readFileSync(resolve(root,p),"utf8"));
const release=read("lib/coaching/ua-animation-release.json");
const catalog=read("lib/coaching/ua-animation-catalog.json");
const expected=new Set(Array.from({length:512},(_,i)=>"EX-"+String(i+1).padStart(4,"0")));
if(catalog.length!==expected.size || new Set(catalog.map(x=>x.id)).size!==expected.size || !catalog.every(x=>expected.has(x.id))) throw Error("Invalid UA 512 catalog.");
if(release.complete!==true){
  if(release.assets.length!==0) throw Error("Incomplete UA release must not expose assets.");
  console.log("UA photo release disabled: existing exercise guides unchanged.");
  process.exit(0);
}
if(release.version!=="ua-photo-v29" || release.assets.length!==512) throw Error("Incomplete or unsupported UA video release.");
const seen=new Set(), digests=new Set();
for(const a of release.assets){
  const prefix="/exercises/animations/ua-photo-v29/"+a.id;
  if(!expected.has(a.id)||seen.has(a.id)||a.src!==prefix+".mp4"||a.poster!==prefix+".webp"||a.technicalChecked!==true||(release.mode!=="technical_preview"&&(!a.formChecked||!a.styleChecked))||digests.has(a.sha256)||a.width!==886||a.height!==886||!Number.isFinite(a.duration)||a.duration<3||a.duration>10) throw Error("Invalid UA asset "+a.id);
  const video=resolve(root,"public"+a.src),poster=resolve(root,"public"+a.poster);
  if(!existsSync(video)||!existsSync(poster)||!statSync(video).isFile()||!statSync(poster).isFile()||statSync(poster).size===0)throw Error("Missing UA files "+a.id);
  if(createHash("sha256").update(readFileSync(video)).digest("hex")!==a.sha256)throw Error("Asset SHA mismatch "+a.id);
  if(createHash("sha256").update(readFileSync(poster)).digest("hex")!==a.posterSha256)throw Error("Poster SHA mismatch "+a.id);
  seen.add(a.id);digests.add(a.sha256);
}
console.log("UA 512 video/poster assets verified.");
