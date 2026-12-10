import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync("app/dashboard/v2/workspace.tsx","utf8");
const css = readFileSync("app/dashboard/v2/workspace.module.css","utf8");

test("athlete home displays one-tap shortcuts without exposing coach controls", () => {
  assert.match(source, /!coach && <nav className=\{styles\.athleteQuickNav\}/);
  assert.match(source, /aria-label="Bugünkü hızlı işlemler"/);
  assert.match(source, /onClick=\{\(\) => navigate\("training"\)\}/);
  assert.match(source, /onClick=\{\(\) => navigate\("nutrition"\)\}/);
  assert.match(source, /onClick=\{\(\) => navigate\("progress"\)\}/);
});

test("quick shortcuts remain usable on small mobile displays", () => {
  assert.match(css, /\.athleteQuickNav\s*\{/);
  assert.match(css, /grid-template-columns:\s*repeat\(3,/);
  assert.match(css, /@media\s*\(max-width:\s*520px\)/);
  assert.match(css, /min-height:\s*44px/);
});
