import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync("app/dashboard/v2/workspace.tsx","utf8");
const css = readFileSync("app/dashboard/v2/workspace.module.css","utf8");

test("athlete home displays one-tap shortcuts without exposing coach controls", () => {
  const actions = readFileSync("app/dashboard/v2/home-actions.tsx","utf8");
  assert.match(source, /<HomeActions coach=\{coach\}/);
  assert.match(actions, /aria-label=\{coach \? "Koç hızlı erişim" : "Bugünkü hızlı işlemler"\}/);
  const studentActions = actions.slice(actions.indexOf('] : ['), actions.indexOf('  ];'));
  assert.match(studentActions, /tab: "training", label: "Antrenmanım"/);
  assert.match(studentActions, /tab: "nutrition", label: "Öğünlerim"/);
  assert.doesNotMatch(studentActions, /tab: "athletes"|tab: "messages"/);
  assert.match(actions, /!coach && <button[^>]*homeProgressLink\} onClick=\{\(\) => onSelect\("progress"\)/);
});

test("quick shortcuts remain usable on small mobile displays", () => {
  assert.match(css, /\.athleteQuickNav\s*\{/);
  assert.match(css, /grid-template-columns:\s*repeat\(3,/);
  assert.match(css, /@media\s*\(max-width:\s*520px\)/);
  assert.match(css, /min-height:\s*44px/);
});
