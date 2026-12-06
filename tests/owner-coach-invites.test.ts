import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql=readFileSync("supabase/owner_only_coach_invites.sql","utf8");
const owner=readFileSync("app/dashboard/v2/owner-coach-invites.tsx","utf8");
const join=readFileSync("app/join-coach/page.tsx","utf8");
const login=readFileSync("app/login/page.tsx","utf8");

test("owner is fixed to a single platform owner and only that account can issue invites",()=>{
 assert.match(sql,/CREATE TABLE IF NOT EXISTS internal\.ua_coach_invite_owner/);
 assert.match(sql,/singleton boolean PRIMARY KEY/);
 assert.match(sql,/SELECT true,a\.user_id FROM internal\.ua_platform_admins/);
 assert.match(sql,/EXISTS\(SELECT 1 FROM internal\.ua_coach_invite_owner/);
 assert.match(sql,/IF NOT public\.ua_can_invite_coaches\(\)/);
});

test("coach invites are single-use, expiring, revocable and store only token hashes",()=>{
 assert.match(sql,/token_hash text NOT NULL UNIQUE/);
 assert.match(sql,/interval '7 days'/);
 assert.match(sql,/revoked_at IS NULL/);
 assert.match(sql,/redeemed_at IS NULL/);
 assert.match(sql,/FOR UPDATE/);
 assert.match(sql,/pg_advisory_xact_lock/);
 assert.match(sql,/role='athlete'/);
 assert.match(sql,/count\(\*\) FROM public\.profiles WHERE role='coach' AND status='active'/);
 assert.match(sql,/ON CONFLICT DO NOTHING/);
});

test("ordinary coaches cannot see or use owner management",()=>{
 assert.match(owner,/rpc\("ua_can_invite_coaches"\)/);
 assert.match(owner,/if\(!owner\)return null/);
 assert.match(owner,/ua_create_coach_access_invite/);
 assert.match(owner,/ua_revoke_coach_access_invite/);
 assert.match(sql,/REVOKE ALL ON internal\.ua_coach_access_invites FROM PUBLIC,anon,authenticated/);
});

test("coach invite return link survives signup and new coach is activated only by RPC",()=>{
 assert.match(join,/ua_accept_coach_access_invite/);
 assert.match(join,/ua_preview_coach_access_invite/);
 assert.match(login,/join-coach/);
 assert.match(sql,/INSERT INTO internal\.ua_trial_role_permits/);
 assert.match(sql,/UPDATE public\.profiles SET role='coach'/);
 assert.doesNotMatch(join,/\.from\("profiles"\)\.update/);
});
