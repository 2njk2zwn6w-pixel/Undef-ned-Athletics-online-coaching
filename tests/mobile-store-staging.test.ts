import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
const source=(p:string)=>readFileSync(p,"utf8");
test("native payment navigation is disabled without removing web functionality",()=>{const w=source("app/dashboard/v2/workspace.tsx");assert.match(w,/nativeMobile.*\["coaching","pricing","shop"\]/);assert.match(w,/!nativeMobile && !coach && visited.includes\("coaching"\)/);assert.match(w,/!nativeMobile && coach && visited.includes\("pricing"\)/);assert.match(w,/!nativeMobile && <StudentCoachingAdmin\/>/);assert.match(w,/href="\/account-deletion"/);});
test("deletion request is scoped to authenticated owner and cannot execute account deletion",()=>{const s=source("supabase/ua_mobile_account_deletion_requests_staging.sql");assert.match(s,/enable row level security/i);assert.match(s,/grant insert\(user_id\)/i);assert.doesNotMatch(s,/grant\s+(update|delete)/i);assert.match(source("app/account-deletion/request-form.tsx"),/HESABIMI SİL/);});
