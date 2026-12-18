import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { istanbulDay } from "../lib/coaching/daily-mission";
import { normalizeNutrition } from "../lib/coaching/nutrition";
import { mealWasCompleted, replaceNutritionMeals, selectDailyNutrition, type WeeklyNutritionRevision } from "../lib/coaching/weekly-nutrition";

const fixture = (id: string) => ({ id, is_active: true, coach_id: "coach", athlete_id: "athlete", plan_data: [{ id: id+"-meal", meal: "Öğün", foods: [] }] as unknown });
const high = fixture("high");
const low = fixture("low");
const revision: WeeklyNutritionRevision = { effectiveOn: "2026-12-21", planIdsByWeekday: ["low","high","low","low","low","high","low"] };
const scheduled = (revisions = [revision]) => ({...high, plan_data: {meals: high.plan_data, weeklyMenu: {version: 1, revisions} }});
const plans = [scheduled(), low];

test("Tuesday and Saturday show exactly High, Thursday and Sunday show exactly Low", () => {
  for (const [date, plan] of [["2026-12-22","high"],["2026-12-26","high"],["2026-12-24","low"],["2026-12-27","low"]]) {
    const result = selectDailyNutrition(plans, date);
    assert.equal(result.mode, "weekly");
    assert.deepEqual(result.plans.map(p => p.id), [plan]);
  }
});
test("Istanbul turns Monday into Tuesday before UTC midnight", () => {
  for (const [instant, plan] of [["2026-12-21T20:59:59.000Z","low"],["2026-12-21T21:00:00.000Z","high"]]) {
    assert.deepEqual(selectDailyNutrition(plans, istanbulDay(new Date(instant))).plans.map(p=>p.id), [plan]);
  }
});
test("plain legacy plans retain old active-plan behavior; future opt-in does not reach back", () => {
  const legacy = [high, low, {...fixture("old"),is_active:false}];
  assert.deepEqual(selectDailyNutrition(legacy, "2026-12-22"), {plans:[high,low],mode:"legacy"});
  assert.deepEqual(selectDailyNutrition(plans, "2026-12-19"), {plans,mode:"legacy"});
});
test("append-only new schedule uses only its own start date onward; no title guesses", () => {
  const next: WeeklyNutritionRevision = {effectiveOn:"2026-12-28",planIdsByWeekday:["high","low","low","low","low","high","low"]};
  const revised = [scheduled([revision,next]), {...low,title:"High title does not override schedule"}];
  assert.equal(selectDailyNutrition(revised,"2026-12-22").plans[0].id,"high");
  assert.equal(selectDailyNutrition(revised,"2026-12-29").plans[0].id,"low");
  assert.equal(selectDailyNutrition([...revised].reverse(),"2026-12-29").plans[0].id,"low");
});
test("invalid, conflicting or inaccessible schedules cannot accidentally display two menus", () => {
  const other = {...low,plan_data:{meals:low.plan_data,weeklyMenu:{version:1,revisions:[revision]}}};
  for (const input of [[...plans,other], [scheduled(), {...low,is_active:false}], [scheduled(), {...low,coach_id:"other"}], [scheduled(), {...low,athlete_id:"other"}]]) {
    assert.deepEqual(selectDailyNutrition(input,"2026-12-22"),{plans:[],mode:"unavailable"});
  }
  assert.equal(selectDailyNutrition(plans,"2026-02-30").mode,"unavailable");
});
test("existing meal log IDs and payloads are not rewritten, and replacement of meals preserves schedule metadata", () => {
  const selected=selectDailyNutrition(plans,"2026-12-22").plans[0];
  const meal=normalizeNutrition(selected.plan_data,selected.id)[0];
  const logs=new Map([["high:high-meal",{done:true}], ["low:low-meal",{done:false}]]);
  assert.equal(mealWasCompleted(logs,selected.id,meal), true);
  assert.equal(mealWasCompleted(new Map([["old",{done:true}]]),"high",{id:"new",legacy_entry:"old"}),true);
  assert.equal(mealWasCompleted(new Map([["old",{done:true}],["high:new",{done:false}]]),"high",{id:"new",legacy_entry:"old"}),false);
  const original=structuredClone(selected.plan_data);
  assert.deepEqual(replaceNutritionMeals(selected.plan_data,[meal]),{...(original as object),meals:[meal]});
  assert.deepEqual(selected.plan_data,original);
  assert.equal(logs.size,2);
});
test("all four daily consumers use the shared selector, and normal editing preserves the opt-in envelope", () => {
  const source = (name: string) => readFileSync(new URL("../app/dashboard/v2/"+name+".tsx", import.meta.url), "utf8");
  for (const [view, day] of [["nutrition","date"],["daily-mission","date"],["coach-today-tracker","day"],["athlete-activity","today"]]) {
    assert.match(source(view),new RegExp("selectDailyNutrition\\([^\\n]+,\\s*"+day+"\\)"));
  }
  assert.match(source("programs"),/plan_data: replaceNutritionMeals\(draft\.nutritionEnvelope/);
});
