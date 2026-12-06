import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const route=readFileSync("app/api/owner-ai/route.ts","utf8");
const sql=readFileSync("supabase/owner_ai_usage_limit.sql","utf8");
const chat=readFileSync("app/dashboard/v2/owner-ai.tsx","utf8");
const env=readFileSync(".env.example","utf8");

test("private AI endpoint validates session and immutable owner before calling the API",()=>{
 assert.match(route,/db\.auth\.getUser\(\)/);
 assert.match(route,/db\.rpc\("ua_can_invite_coaches"\)/);
 assert.match(route,/allowed!==true/);
 assert.match(route,/status:403/);
 assert.match(route,/process\.env\.OPENAI_API_KEY/);
 assert.match(route,/process\.env\.OPENAI_MODEL/);
 assert.doesNotMatch(env,/NEXT_PUBLIC_OPENAI/);
});

test("AI requests are bounded and chat data is not retained through the API",()=>{
 assert.match(route,/const MAX_MESSAGES=12/);
 assert.match(route,/const MAX_CHARS=2400/);
 assert.match(route,/max_output_tokens:850/);
 assert.match(route,/store:false/);
 assert.match(route,/cache:"no-store"/);
 assert.match(route,/db\.rpc\("ua_owner_ai_claim"\)/);
 assert.match(sql,/internal\.ua_coach_invite_owner/);
 assert.match(sql,/request_count<30/);
 assert.match(sql,/ALTER TABLE internal\.ua_owner_ai_usage ENABLE ROW LEVEL SECURITY/);
});

test("other coaches cannot see the owner chat UI",()=>{
 assert.match(chat,/rpc\("ua_can_invite_coaches"\)/);
 assert.match(chat,/if\(!authorized\)return null/);
 assert.match(chat,/fetch\("\/api\/owner-ai"/);
});
