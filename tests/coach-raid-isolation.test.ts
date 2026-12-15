import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql=readFileSync("supabase/coach_isolated_raid_season.sql","utf8");
const raid=readFileSync("app/dashboard/v2/raid.tsx","utf8");
const workspace=readFileSync("app/dashboard/v2/workspace.tsx","utf8");

test("new coach raid scores are tied to coach and independent season",()=>{
 assert.match(sql,/raid_private\.coach_hits/);
 assert.match(sql,/raid_private\.coach_rounds/);
 assert.match(sql,/raid_private\.coach_scores\(cid,idx\)/);
 assert.match(sql,/WHERE coach_id=cid AND round_no=idx/);
 assert.match(sql,/FOR cid IN/);
 assert.doesNotMatch(sql,/DELETE FROM raid_private\.hits/i);
 assert.doesNotMatch(sql,/TRUNCATE/i);
});

test("first round is scheduled by existing ensure_coach_round for Monday Istanbul 08:00",()=>{
 // Pre-existing ensure_coach_round uses 2026-12-07 05:00 UTC.
 assert.match(sql,/raid_private\.ensure_coach_round\(cid,now_at\)/);
 assert.match(sql,/now_at < rnd\.starts_at/);
 assert.match(raid,/data\.state==="scheduled"/);
 assert.match(raid,/BOSS BAŞLAMASINA KALAN/);
});

test("coach can set gifts only for their own raids and pending rounds",()=>{
 assert.match(sql,/FUNCTION public\.raid_set_reward/);
 assert.match(sql,/cid uuid:=\(SELECT auth\.uid\(\)\)/);
 assert.match(sql,/WHERE coach_id=cid AND boss_id=p_boss_id AND state='scheduled'/);
 assert.match(sql,/FUNCTION public\.raid_coach_rewards/);
 assert.match(raid,/rpc\("raid_set_reward"/);
 assert.match(raid,/rpc\("raid_coach_rewards"/);
 assert.match(workspace, /<GamePanel/);
 assert.match(workspace, /"game", "notifications", "profile"/);
});

test("award approvals are scoped to the authenticated coach",()=>{
 assert.match(sql,/FUNCTION raid_private\.coach_review_award/);
 assert.match(sql,/WHERE coach_id=cid AND round_no=p_round FOR UPDATE/);
 assert.match(sql,/FUNCTION raid_private\.coach_review_queue/);
 assert.match(sql,/r\.coach_id=\(SELECT auth\.uid\(\)\)/);
});
