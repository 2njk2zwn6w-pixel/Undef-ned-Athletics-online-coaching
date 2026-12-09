import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sunday = readFileSync("supabase/enforce_sunday_athlete_checkin.sql", "utf8");
const realtime = readFileSync("supabase/v1_3_realtime_message_security.sql", "utf8");
const staging = readFileSync("supabase/v1_3_staging_checkin_compat.sql", "utf8");

test("Sunday check-in is enforced on both insert and update at DB level", () => {
  assert.match(sunday, /before insert or update on public\.check_ins/i);
  assert.match(sunday, /at time zone 'Europe\/Istanbul'/i);
  assert.match(sunday, /extract\(isodow from istanbul_today\) <> 7/i);
  assert.match(sunday, /new\.check_in_date <> istanbul_today/i);
  assert.match(sunday, /auth\.uid\(\) = old\.coach_id/i);
  assert.match(sunday, /revoke all on function public\.enforce_sunday_athlete_checkin/i);
});

test("message Realtime publication retains receiver-only read updates", () => {
  assert.match(realtime, /alter publication supabase_realtime add table public\.messages/i);
  assert.match(realtime, /old\.receiver_id/i);
  assert.match(realtime, /new\.body is distinct from old\.body/i);
  assert.match(realtime, /new\.sender_id is distinct from old\.sender_id/i);
  assert.match(realtime, /revoke execute on function public\.rls_auto_enable/i);
});

test("staging check-in viewer function only returns an assigned active coach", () => {
  assert.match(staging, /p\.role = 'coach' and p\.status = 'active'/);
  assert.match(staging, /ac\.athlete_id = c\.athlete_id and ac\.coach_id = viewer/);
  assert.match(staging, /revoke all on function public\.mark_checkin_viewed\(uuid\) from public, anon/);
});
