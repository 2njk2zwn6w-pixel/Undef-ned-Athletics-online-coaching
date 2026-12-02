import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/**
 * Deploy-time static contract checks for Arena UI.
 * Live database integrity is checked separately with read-only SQL:
 *  - SELECT count(*), count(distinct set_id) FROM raid_private.hits;
 *  - SELECT * FROM raid_private.raid_scores(<round_number>);
 */
const raid=readFileSync("app/dashboard/v2/raid.tsx","utf8");

test("raid damage is loaded from server authoritative overview",()=>{
 assert.match(raid,/db\.rpc\("raid_overview"\)/);
 assert.match(raid,/db\.auth\.getUser\(\)/);
 assert.match(raid,/auth\.data\.user\?\.id!==userId/);
});

test("only defeated boss can show award-review reward",()=>{
 assert.match(raid,/data\.state==="defeated"/);
 assert.match(raid,/data\.award_state==="approved"/);
 assert.match(raid,/data\.state==="escaped"/);
 assert.match(raid,/ödül incelemesi bekleniyor/);
});

test("coach award actions call server-side authorization and show pending state",()=>{
 assert.match(raid,/if\(!coach\)return/);
 assert.match(raid,/rpc\("raid_review_queue"\)/);
 assert.match(raid,/rpc\("raid_review_award"/);
 assert.match(raid,/disabled=\{reviewing!==null\}/);
});

test("raid UI tracks thresholds and refreshes periodically",()=>{
 assert.match(raid,/\[25,50,75,100\]/);
 assert.match(raid,/setInterval\(\(\)=>\{if\(active&&!document\.hidden\)/);
 assert.match(raid,/countdown\(millis\(data\.ends_at\)-now\)/);
});
