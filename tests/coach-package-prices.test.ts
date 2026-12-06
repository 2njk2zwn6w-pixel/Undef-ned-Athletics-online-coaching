import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const sql=readFileSync("supabase/coach_specific_package_prices.sql","utf8");
const athlete=readFileSync("app/dashboard/v2/online-coaching.tsx","utf8");
const coach=readFileSync("app/dashboard/v2/coach-package-prices.tsx","utf8");
const workspace=readFileSync("app/dashboard/v2/workspace.tsx","utf8");

test("each coach owns one protected price list",()=>{
 assert.match(sql,/PRIMARY KEY\(coach_id,plan_code,coaching_level\)/);
 assert.match(sql,/ua_coach_package_prices ENABLE ROW LEVEL SECURITY/);
 assert.match(sql,/REVOKE ALL ON public.ua_coach_package_prices FROM PUBLIC,anon,authenticated/);
 assert.match(sql,/auth.uid\(\).*role='coach'/);
 assert.match(sql,/ON CONFLICT\(coach_id,plan_code,coaching_level\)/);
 assert.match(sql,/p_coach<>actor/);
});
test("the shown price and charged application amount have the same coach-specific source",()=>{
 assert.match(athlete,/rpc\("ua_coach_price_catalog"\)/);
 assert.match(athlete,/p_coach: catalog.coach_id/);
 assert.match(athlete,/priceFor\(catalog,selected, level\)/);
 assert.match(sql,/SELECT cp.amount_try INTO price/);
 assert.match(sql,/VALUES\(actor,chosen,p_plan,p_level,months,price/);
 assert.match(sql,/DROP CONSTRAINT IF EXISTS ua_personal_coaching_tier_price/);
});
test("requests and payment confirmation belong to the signed-in coach",()=>{
 assert.match(sql,/WHERE r.coach_id=\(SELECT auth.uid\(\)\)/);
 assert.match(sql,/WHERE id=p_request AND coach_id=\(SELECT auth.uid\(\)\) FOR UPDATE/);
 assert.match(sql,/REVOKE EXECUTE ON FUNCTION public.ua_request_student_coaching\(text,text,text,text,text\)/);
 assert.match(coach,/rpc\("ua_set_coach_package_price"/);
 assert.match(workspace,/<CoachPackagePrices\/>/);
});
