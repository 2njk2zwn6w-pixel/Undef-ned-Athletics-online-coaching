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
