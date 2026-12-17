import { readFileSync, existsSync, mkdirSync, writeFileSync, renameSync, mkdtempSync, rmSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createHash } from "node:crypto";
const root=process.cwd();
const json=p=>JSON.parse(readFileSync(resolve(root,p),"utf8"));
const hash=data=>createHash("sha256").update(data).digest("hex");
const release=json("lib/coaching/ua-animation-release.json");
if(!release.complete) process.exit(0);
const manifest=json("assets/ua-photo-v29/shards.json");
const files=new Map(), expected=new Map();
for(const a of release.assets){expected.set(a.id+".mp4",a.sha256);expected.set(a.id+".webp",a.posterSha256);}
if(expected.size!==1024)throw Error("Invalid release file count");
for(const m of manifest){
  if(!/^shard-\d{3}\.uapack$/.test(m.file))throw Error("Invalid shard name");
  const data=readFileSync(resolve(root,"assets/ua-photo-v29",m.file));
  if(data.length!==m.size||hash(data)!==m.hash)throw Error("Shard hash mismatch "+m.file);
  let p=4; const n=data.readUInt32LE(0);
  if(n!==m.count)throw Error("Invalid shard count");
  for(let i=0;i<n;i++){
    const len=data.readUInt16LE(p);p+=2;
    const name=data.toString("utf8",p,p+len);p+=len;
    if(!/^EX-\d{4}\.(mp4|webp)$/.test(name)||!expected.has(name)||files.has(name))throw Error("Unexpected file "+name);
    const size=data.readUInt32LE(p);p+=4;
    const bytes=data.subarray(p,p+size);p+=size;
    if(bytes.length!==size||hash(bytes)!==expected.get(name))throw Error("Invalid asset "+name);
    files.set(name,bytes);
  }
  if(p!==data.length)throw Error("Invalid trailing data");
}
if(files.size!==expected.size)throw Error("Incomplete release");
const dest=resolve(root,"public/exercises/animations/ua-photo-v29");
if(existsSync(dest)){
  for(const [name,digest] of expected)if(hash(readFileSync(resolve(dest,name)))!==digest)throw Error("Existing asset differs "+name);
} else {
  mkdirSync(dirname(dest),{recursive:true});
  const temp=mkdtempSync(dest+"-");
  try{for(const [name,bytes] of files)writeFileSync(resolve(temp,name),bytes);renameSync(temp,dest);}
  catch(e){rmSync(temp,{recursive:true,force:true});throw e;}
}
console.log("UA v29: unpacked and checked "+files.size+" files.");
