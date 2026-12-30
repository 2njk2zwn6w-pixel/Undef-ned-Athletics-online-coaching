import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  canSaveDailyMission, dailyMissionCalendar, dailyMissionLoadPhase, dailyMissionLoadScope,
  selectDailyMissionDate, syncDailyMissionCalendar,
} from "../lib/coaching/daily-mission";

const before = new Date("2026-12-20T20:59:59.999Z");
const after = new Date("2026-12-20T21:00:00.000Z");
const initial = dailyMissionCalendar(before);
const day = "2026-12-20";
const nextDay = "2026-12-21";

test("only a successful result for the learner, selected date and retry can be edited", () => {
  const scope = dailyMissionLoadScope("student-a", day, 0);
  const ready = { scope, phase: "ready" } as const;
  assert.equal(canSaveDailyMission(null, scope, day, before), false);
  assert.equal(canSaveDailyMission({ scope, phase: "loading" }, scope, day, before), false);
  assert.equal(canSaveDailyMission({ scope, phase: "error" }, scope, day, before), false);
  assert.equal(canSaveDailyMission(ready, scope, day, before), true);
  for (const other of [
    dailyMissionLoadScope("student-b", day, 0),
    dailyMissionLoadScope("student-a", nextDay, 1),
    dailyMissionLoadScope("student-a", day, 1),
  ]) {
    assert.equal(dailyMissionLoadPhase(ready, other), "loading");
    assert.equal(canSaveDailyMission(ready, other, day, before), false);
  }
});

test("Istanbul midnight blocks saving old values before the client calendar ticker catches up", () => {
  const scope = dailyMissionLoadScope("student-a", day, 0);
  assert.equal(canSaveDailyMission({ scope, phase: "ready" }, scope, day, after), false);
  const next = syncDailyMissionCalendar(initial, after);
  assert.deepEqual(next, { today: nextDay, date: nextDay, revision: 1 });
  const nextScope = dailyMissionLoadScope("student-a", next.date, next.revision);
  assert.equal(canSaveDailyMission({ scope: nextScope, phase: "ready" }, nextScope, nextDay, after), true);
});

test("selected historical days remain readable across midnight without opening saves", () => {
  const past = selectDailyMissionDate(initial, "2026-12-19");
  const next = syncDailyMissionCalendar(past, after);
  assert.deepEqual(next, { today: nextDay, date: "2026-12-19", revision: 1 });
  const scope = dailyMissionLoadScope("student-a", next.date, next.revision);
  assert.equal(canSaveDailyMission({ scope, phase: "ready" }, scope, next.date, after), false);
  const back = selectDailyMissionDate(next, nextDay);
  assert.equal(back.revision, 2);
  assert.equal(back.date, nextDay);
});

test("date input ignores blank, invalid, normalized and future values", () => {
  for (const bad of ["", "2026-2-3", "2026-12-32", "2026-02-30", nextDay]) {
    assert.equal(selectDailyMissionDate(initial, bad), initial);
  }
  assert.equal(selectDailyMissionDate(initial, "2024-02-29").date, "2024-02-29");
});

test("Daily Mission derives visible values and writes only from a scoped success", () => {
  const source = readFileSync("app/dashboard/v2/daily-mission.tsx", "utf8");
  assert.match(source, /load\?\.scope === scope && load\.phase === "ready" \? load : null/);
  assert.match(source, /const draft = snapshot\?\.draft \?\? empty\(\)/);
  assert.match(source, /const canEdit=editable && snapshot!==null && !busy/);
  assert.match(source, /if\(seq!==version\.current\)return/);
  assert.match(source, /phase: "error", message: "Günlük kayıtlar yüklenemedi/);
  assert.match(source, /if\(!canSaveDailyMission\(snapshot,scope,date,now\)\)\{\s*setCalendar\(current=>syncDailyMissionCalendar\(current,now\)\);\s*return;/);
  assert.match(source, /log_date:date,\.\.\.values/);
  assert.match(source, /current\?\.scope===scope && current\.phase==="ready" \? \{\.\.\.current,closedAt:updatedClosedAt\}/);
});
