import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const login = readFileSync("app/login/page.tsx", "utf8");
const workspace = readFileSync("app/dashboard/v2/workspace.tsx", "utf8");
const progress = readFileSync("app/dashboard/v2/progress.tsx", "utf8");
const navigationStyles = readFileSync("app/dashboard/v2/workspace.module.css", "utf8");

test("sign-in uses one request per tap and waits for document navigation", () => {
  assert.match(login, /if \(submitting\.current \|\| redirecting\.current\) return/);
  assert.match(login, /submitting\.current = true/);
  assert.match(login, /auth\.signInWithPassword/);
  assert.match(login, /window\.location\.assign\(afterAuth\)/);
  assert.doesNotMatch(login, /router\.replace\(afterAuth\)/);
  assert.match(login, /if \(!redirecting\.current\) setBusy\(false\)/);
  assert.match(login, /aria-busy=\{busy\}/);
});

test("dashboard tabs maintain history and support device back gestures", () => {
  assert.match(workspace, /window\.history\.pushState/);
  assert.match(workspace, /addEventListener\("popstate", sync\)/);
  assert.match(workspace, /removeEventListener\("popstate", sync\)/);
  assert.match(workspace, /behavior: "instant"/);
  assert.match(workspace, /setShowMoreNavigation\(false\)/);
});

test("empty workout and nutrition states offer specific next actions", () => {
  assert.match(workspace, /Programın hazırlanıyor/);
  assert.match(workspace, /Ölçümlerime git/);
  assert.match(workspace, /Beslenme programın hazırlanıyor/);
  assert.match(workspace, /Koçuma mesaj gönder/);
});

test("weekly form check opens its photo step without leaving the page", () => {
  assert.match(progress, /onOpenPhotos=\{\(\) => setTab\("photos"\)\}/);
  assert.match(progress, /onClick=\{onOpenPhotos\}/);
});

test("mobile navigation has keyboard focus and reduced-motion fallbacks", () => {
  assert.match(navigationStyles, /\.bottomNav button:focus-visible/);
  assert.match(navigationStyles, /prefers-reduced-motion: reduce/);
  assert.match(navigationStyles, /touch-action: manipulation/);
});
