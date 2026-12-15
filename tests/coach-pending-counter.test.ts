import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workspace = readFileSync("app/dashboard/v2/workspace.tsx", "utf8");
const command = readFileSync("app/dashboard/v2/coach-command-center.tsx", "utf8");

test("coach overview counts only unviewed pending check-ins", () => {
  assert.match(workspace, /\.eq\("coach_id", profile\.id\)\.eq\("status", "pending"\)\.is\("coach_viewed_at", null\)/);
  assert.match(command, /\.eq\("coach_id",coachId\)\.eq\("status","pending"\)\.is\("coach_viewed_at",null\)/);
});

test("athlete overview retains pending-status count without coach-view filter", () => {
  assert.match(workspace, /\.eq\("athlete_id", profile\.id\)\.eq\("status", "pending"\)\)\)/);
});
