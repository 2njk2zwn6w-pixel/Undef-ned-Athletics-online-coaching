import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const sql=readFileSync("supabase/ua_v1_2_training_templates.sql","utf8");
const programs=readFileSync("app/dashboard/v2/programs.tsx","utf8");
const records=readFileSync("app/dashboard/v2/personal-records.tsx","utf8");
const command=readFileSync("app/dashboard/v2/coach-command-center.tsx","utf8");
const workspace=readFileSync("app/dashboard/v2/workspace.tsx","utf8");

test("template storage isolates every coach with RLS",()=>{
 assert.match(sql,/ua_training_templates ENABLE ROW LEVEL SECURITY/);
 assert.match(sql,/coach_id=\(SELECT auth\.uid\(\)\)/);
 assert.match(sql,/CREATE POLICY ua_training_templates_insert/);
 assert.match(sql,/CREATE POLICY ua_training_templates_update/);
 assert.match(sql,/CREATE POLICY ua_training_templates_delete/);
 assert.match(programs,/\.from\("ua_training_templates"\)/);
 assert.match(programs,/\.eq\("coach_id",coachId\)/);
});

test("program templates assign independent new IDs",()=>{
 assert.match(programs,/function fromTemplate/);
 assert.match(programs,/id:newId\(\),exercises:day\.exercises\.map/);
 assert.match(programs,/exercise,id:newId\(\)/);
 assert.match(programs,/Şablondan ata/);
 assert.match(programs,/Şablon kaydet/);
});

test("personal records only count completed sessions and valid sets",()=>{
 assert.match(records,/\.not\("completed_at","is",null\)/);
 assert.match(records,/\.eq\("completed",true\)/);
 assert.match(records,/const completed=new Map/);
 assert.match(records,/oneRm/);
 assert.match(workspace,/<PersonalRecords/);
});

test("command center scopes requests to own coach and limits results",()=>{
 assert.match(command,/\.eq\("coach_id",coachId\)/);
 assert.match(command,/rpc\("ua_admin_student_coaching_queue"\)/);
 assert.match(command,/\.eq\("receiver_id",coachId\)/);
 assert.match(command,/\.limit\(1000\)/);
 assert.match(workspace,/<CoachCommandCenter/);
});
