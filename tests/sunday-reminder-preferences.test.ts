import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const notifications = readFileSync("app/dashboard/v2/notifications-center.tsx", "utf8");
const policy = readFileSync("supabase/enforce_sunday_athlete_checkin.sql", "utf8");

test("Form Check reminder day is fixed to Sunday", () => {
  assert.match(notifications, /checkin_weekday: 7/);
  assert.match(notifications, /Form Check günü: Pazar \(sabit\)/);
  assert.doesNotMatch(notifications, /<option key=\{i\} value=\{i\+1\}>/);
});

test("database refuses non-Sunday Form Check submissions", () => {
  assert.match(policy, /extract\(isodow from istanbul_today\) <> 7/i);
});
