import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const notifications = readFileSync("app/dashboard/v2/notifications-center.tsx", "utf8");
const policy = readFileSync("supabase/enforce_sunday_athlete_checkin.sql", "utf8");
const reminderSql = readFileSync("supabase/reminders_three_hour_interval.sql", "utf8");

test("Form Check reminder day is fixed to Sunday", () => {
  assert.match(notifications, /checkin_weekday: 7/);
  assert.match(notifications, /Form Check günü: Pazar \\(sabit\\)/);
  assert.doesNotMatch(notifications, /<option key=\\{i\\} value=\\{i\\+1\\}>/);
});

test("database refuses non-Sunday Form Check submissions", () => {
  assert.match(policy, /extract\\(isodow from istanbul_today\\) <> 7/i);
});

test("water and meal reminders are staggered and capped at two daily slots", () => {
  const water = reminderSql.match(/select p\\.id as user_id,[\\s\\S]*?union all/);
  const meal = reminderSql.match(/select p\\.id, 'meal_'[\\s\\S]*?union all/);
  assert.ok(water);
  assert.ok(meal);
  assert.match(water[0], /hour_here in \\(10,17\\)/);
  assert.match(meal[0], /hour_here in \\(11,19\\)/);
  assert.doesNotMatch(water[0], /hour_here in \\(9,12,15,18,21\\)/);
  assert.match(notifications, /Su: 10\\.00 ve 17\\.00/);
  assert.match(notifications, /Öğün: 11\\.00 ve 19\\.00/);
});

test("training, daytime task and Sunday check-in reminders retain intended schedule", () => {
  const training = reminderSql.match(/select p\\.id, 'training_'[\\s\\S]*?union all/);
  assert.ok(training);
  assert.match(training[0], /hour_here in \\(13,20\\)/);
  assert.match(reminderSql, /minute_here='08:00'/);
  assert.doesNotMatch(reminderSql, /minute_here='00:00'/);
  assert.match(reminderSql, /rp\\.checkin_weekday=weekday_here/);
  assert.match(notifications, /Günlük görev hatırlatması her sabah 08\\.00/);
});
