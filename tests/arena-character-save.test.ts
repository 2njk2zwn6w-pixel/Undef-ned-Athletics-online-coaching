import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src=readFileSync("app/dashboard/v2/character.tsx","utf8");

test("character save locks edits until server save and reload complete",()=>{
 assert.match(src,/if\(saving\|\|loading\)return;setCharacter\(next\)/);
 assert.match(src,/if\(saving\|\|loading\|\|!dirty\)return/);
 assert.match(src,/disabled=\{saving\|\|loading\} value=\{character\[key\]\}/);
 assert.match(src,/disabled=\{saving\|\|loading\} value=\{character\.equipped\[slot\]\|\|""\}/);
 assert.match(src,/disabled=\{saving\|\|loading\} aria-pressed=\{equipped\} onClick=\{\(\)=>equip\(i\)\}/);
 assert.match(src,/aria-expanded=\{expanded\}/);
 assert.match(src,/if\(inventory\?\.character\)return;/);
});
