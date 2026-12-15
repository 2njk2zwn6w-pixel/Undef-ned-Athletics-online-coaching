import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tracker = readFileSync("app/dashboard/v2/coach-today-tracker.tsx", "utf8");
const workspace = readFileSync("app/dashboard/v2/workspace.tsx", "utf8");

test("coach daily tracker uses Istanbul date and athlete-scoped queries", () => {
  assert.match(tracker, /coachFollowUpWindow\(\)\.today/);
  assert.match(tracker, /\.in\("athlete_id", athleteIds\)/);
  assert.match(tracker, /\.eq\("log_date", date\)/);
  assert.match(tracker, /\.eq\("kind", "meal"\)/);
  assert.match(tracker, /\.not\("completed_at", "is", null\)/);
});

test("coach daily tracker shows individual progress and never conflates missing values with zero", () => {
  assert.match(tracker, /water_liters == null \? "Kayıt yok"/);
  assert.match(tracker, /steps == null \? "Kayıt yok"/);
  assert.match(tracker, /normalizeNutrition\(plan\.plan_data, plan\.id\)/);
  assert.match(tracker, /finished: !!row\?\.closed_at/);
});

test("tracker renders only for coach dashboard and links to selected student", () => {
  assert.match(workspace, /\{coach && <details className=\{styles\.coachAccordion\} open>/);
  assert.match(workspace, /<CoachTodayTracker athletes=\{contacts\}/);
  assert.match(workspace, /setSelectedAthlete\(id\); navigate\("progress"\)/);
});

test("collapsed daily tracker skips network requests and invalidates out-of-date replies", () => {
  assert.match(tracker, /const \[expanded, setExpanded\] = useState\(false\)/);
  assert.match(tracker, /if \(!expanded\) return;/);
  assert.match(tracker, /onToggle=\{event => setExpanded\(event\.currentTarget\.open\)\}/);
  assert.match(tracker, /const request = \+\+requestVersion\.current/);
  assert.match(tracker, /if \(request !== requestVersion\.current\) return;/);
  assert.match(tracker, /requestVersion\.current\+\+/);
});

test("avatar header uses supported flex alignment syntax", () => {
  const css = readFileSync("app/dashboard/v2/character.module.css", "utf8");
  assert.match(css, /\.heading\{display:flex;align-items:flex-start;/);
  assert.doesNotMatch(css, /\.heading\{display:flex;align-items:start;/);
});

test("coach command center throttles redundant focus refetches", () => {
  const center = readFileSync("app/dashboard/v2/coach-command-center.tsx", "utf8");
  assert.match(center, /lastFetchStarted=useRef\(0\)/);
  assert.match(center, /lastFetchStarted\.current=Date\.now\(\)/);
  assert.match(center, /Date\.now\(\)-lastFetchStarted\.current>30000/);
});
