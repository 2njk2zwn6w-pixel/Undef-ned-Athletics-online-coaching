// Only Talktofit assets may be served by the staging exercise library.
import { readdirSync, rmSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const dir = join(process.cwd(), "public", "exercises");
const catalog = JSON.parse(readFileSync(join(dir,"talktofit-v2","catalog.json"),"utf8"));
if (catalog.length !== 680 || new Set(catalog.map(e=>e.id)).size !== 680 || new Set(catalog.map(e=>e.name)).size !== 680) throw Error("Unexpected Talktofit catalog");
for (const e of catalog) {
  if (!/^[a-z0-9-]+$/.test(e.id)) throw Error("Invalid exercise ID");
  for (const sex of ["male","female"]) {
    if (!statSync(join(dir,"talktofit-v2","clips",e.id+"-"+sex+".bin")).size) throw Error("Missing animation: "+e.id+" "+sex);
  }
}
for (const entry of readdirSync(dir)) {
  if (entry !== "talktofit-v2") rmSync(join(dir,entry), { recursive:true, force:true });
}
console.log("Staging exercise media: only Talktofit v2 retained (680 movements / 1360 male-female clips).");
