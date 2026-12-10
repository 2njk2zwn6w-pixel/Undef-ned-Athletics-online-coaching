import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const grants = readFileSync("supabase/notifications_permissions.sql","utf8");
const center = readFileSync("app/dashboard/v2/notifications-center.tsx","utf8");

test("notification permissions are limited to authenticated readers and read-state changes", () => {
  assert.match(grants,/grant select on table public\.notifications to authenticated;/i);
  assert.match(grants,/revoke update on table public\.notifications from authenticated;/i);
  assert.match(grants,/grant update\s*\(read_at\) on table public\.notifications to authenticated;/i);
  assert.doesNotMatch(grants,/grant\s+(?:all|update)\s+on table public\.notifications to (?:anon|authenticated);/i);
});

test("notification center scopes requests to the current account", () => {
  assert.match(center,/\.eq\("user_id", userId\)/);
  assert.match(center,/\.eq\("id", alert\.id\)\.eq\("user_id", userId\)\.is\("read_at", null\)/);
});

test("notification refresh uses realtime and reduces fallback polling to once a minute", () => {
  assert.match(center, /\.on\("postgres_changes", \{ event: "INSERT"/);
  assert.match(center, /\.on\("postgres_changes", \{ event: "UPDATE"/);
  assert.match(center, /window\.setInterval\(\(\) => \{ if \(document\.visibilityState === "visible"\) void refresh\(true\); \}, 60000\)/);
  assert.doesNotMatch(center, /\}, 20000\)/);
});

test("returning to the app does not trigger duplicate rapid notification requests", () => {
  assert.match(center, /const lastRefreshStarted = useRef\(0\)/);
  assert.match(center, /lastRefreshStarted\.current = Date\.now\(\)/);
  assert.match(center, /Date\.now\(\) - lastRefreshStarted\.current >= 30000/);
});
