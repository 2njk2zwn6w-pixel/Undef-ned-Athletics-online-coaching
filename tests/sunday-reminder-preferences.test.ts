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

const reminderSql = readFileSync("supabase/reminders_three_hour_interval.sql", "utf8");

test("water and meal reminders run at five three-hour Istanbul slots only", () => {
  const water = reminderSql.match(/select p\.id as user_id,[\s\S]*?union all/);
  const meal = reminderSql.match(/select p\.id, 'meal_'[\s\S]*?union all/);
  assert.ok(water);
  assert.ok(meal);
  for (const section of [water[0], meal[0]]) {
    assert.match(section, /hour_here in \(9,12,15,18,21\)/);
    assert.doesNotMatch(section, /hour_here between 9 and 23/);
  }
  assert.match(notifications, /3 saatte bir su ve öğün hatırlatmaları/);
  assert.match(notifications, /09\.00, 12\.00, 15\.00, 18\.00 ve 21\.00/);
});

test("midnight daily task, training and weekly check-in schedules remain unchanged", () => {
  assert.match(reminderSql, /hour_here in \(9,12,15,18,21\)[\s\S]*?training_enabled/);
  assert.match(reminderSql, /minute_here='00:00'/);
  assert.match(reminderSql, /rp\.checkin_weekday=weekday_here/);
});
