import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const route = readFileSync("app/api/health/route.ts", "utf8");
const migration = readFileSync("supabase/health_readiness.sql", "utf8");

test("health endpoint queries the database and fails closed", () => {
  assert.match(route, /rpc\("ua_health_ping"\)/);
  assert.match(route, /status: "degraded"/);
  assert.match(route, /status: 503/);
  assert.match(route, /AbortSignal\.timeout\(5000\)/);
  assert.match(route, /Cache-Control": "no-store"/);
  assert.doesNotMatch(route, /SERVICE_ROLE_KEY|service_role/);
});

test("health ping does not read user tables or use elevated privileges", () => {
  assert.match(migration, /security invoker/i);
  assert.match(migration, /select 1;/);
  assert.match(migration, /grant execute on function public\.ua_health_ping\(\) to anon, authenticated/i);
  assert.doesNotMatch(migration, /security definer/i);
});
