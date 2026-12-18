import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

const sql = readFileSync("supabase/student_manual_coaching_access.sql", "utf8");
const coach = readFileSync("app/dashboard/v2/manual-coaching-access.tsx", "utf8");
const athlete = readFileSync("app/dashboard/v2/online-coaching.tsx", "utf8");
const workspace = readFileSync("app/dashboard/v2/workspace.tsx", "utf8");

test("manual grants use linked membership and are not purchases", () => {
  assert.match(sql, /foreign key \(coach_id, athlete_id\)[\s\S]*references public\.athlete_coaches\(coach_id, athlete_id\)/);
  assert.doesNotMatch(sql, /ua_student_coaching_(requests|enrollments)|amount_try|last_request_id|ends_at/);
});
test("link and active role constraints guard founder grants and updates", () => {
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /from public, anon, authenticated/i);
  assert.match(sql, /for insert to authenticated with check \([\s\S]*coach_id = \(select auth.uid\(\)\) and \(select public.ua_is_platform_admin\(\)\)[\s\S]*l.athlete_id = ua_student_manual_coaching_access.athlete_id/);
  assert.match(sql, /grant update \(coaching_level, is_active\)/i);
});
test("student sees their own active grant without paid renewal messaging", () => {
  assert.match(sql, /athlete_id = \(select auth.uid\(\)\) and is_active/);
  assert.match(athlete, /enrollment && !indefinite \? packageExpiryReminder/);
  assert.match(athlete, /SÜRESİZ/);
  assert.match(athlete, /!indefinite && active/);
  assert.match(athlete, /manual\.error \|\| manual\.data\?\.length !== 1/);
});
test("founder control saves one selected active student and confirms changes", () => {
  assert.match(workspace, /<ManualCoachingAccess coachId=\{profile.id\} athletes=\{contacts\}\/>/);
  assert.match(coach, /access\.data !== true/);
  assert.match(coach, /x.status === "active"/);
  assert.match(coach, /window.confirm/);
  assert.match(coach, /eq\("athlete_id", person\.id\)/);
  assert.match(coach, /write\.data\.is_active !== active/);
});
