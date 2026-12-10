import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const push = readFileSync("app/dashboard/v2/push-opt-in.tsx", "utf8");
const migration = readFileSync("supabase/web_push.sql", "utf8");

test("push opt-in verifies current user and device endpoint before showing active", () => {
  assert.match(push, /from\("ua_push_subscriptions"\)/);
  assert.match(push, /\.eq\("user_id", userId\)/);
  assert.match(push, /\.eq\("endpoint", sub\.endpoint\)/);
  assert.match(push, /setState\(owned \? "active" : "ready"\)/);
});
test("shared device does not reuse former account subscription", () => {
  assert.match(push, /getSubscription\(\)/);
  assert.match(push, /if \(!owned\)/);
  assert.match(push, /await existing\.unsubscribe\(\)/);
  assert.match(push, /upsert\(\{/);
  assert.match(push, /\.eq\("user_id", userId\)\.eq\("endpoint",sub\.endpoint\)/);
});
test("database push subscription ownership enforced with RLS", () => {
  assert.match(migration, /create policy ua_push_subscriptions_select/i);
  assert.match(migration, /create policy ua_push_subscriptions_insert/i);
  assert.match(migration, /user_id\s*=\s*\(select auth\.uid\(\)\)/i);
});
