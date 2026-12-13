import test from "node:test";
import assert from "node:assert/strict";
import { coachFollowUpWindow, deriveCoachFollowUps } from "../lib/coaching/coach-followups";

test("latest completed Sunday is the previous week while Sunday is still in progress", () => {
  assert.deepEqual(coachFollowUpWindow(new Date("2026-12-13T12:00:00Z")), {
    today:"2026-12-13",threeDayStart:"2026-12-11",completedSunday:"2026-12-06"
  });
  assert.equal(coachFollowUpWindow(new Date("2026-12-13T21:00:00Z")).completedSunday,"2026-12-13");
});

test("only active eligible athletes are flagged for missing records", () => {
  const now = new Date("2026-12-14T09:00:00Z");
  const result = deriveCoachFollowUps({
    now,
    athletes:[
      {id:"a",status:"active",start_date:"2026-11-01"},
      {id:"b",status:"active",start_date:"2026-11-01"},
      {id:"c",status:"inactive",start_date:"2026-11-01"},
      {id:"new",status:"active",start_date:"2026-12-14"}
    ],
    completedSessions:[{athlete_id:"b",completed_at:"2026-12-13T08:00:00Z"}],
    activeMealPlans:[{athlete_id:"a"},{athlete_id:"b"},{athlete_id:"c"},{athlete_id:"new"}],
    mealLogs:[{athlete_id:"b",log_date:"2026-12-13",payload:{done:true}}],
    checkins:[{athlete_id:"b",check_in_date:"2026-12-13"}]
  });
  assert.deepEqual(result.noTrainingLog,["a"]);
  assert.deepEqual(result.noMealCompletionLog,["a"]);
  assert.deepEqual(result.noSundayCheckin,["a"]);
});

test("inactive or no nutrition plan does not trigger a meal missing indicator", () => {
  const result = deriveCoachFollowUps({
    now:new Date("2026-12-14T09:00:00Z"), athletes:[{id:"a",status:"active",start_date:"2026-11-01"}],
    completedSessions:[], activeMealPlans:[], mealLogs:[], checkins:[]
  });
  assert.deepEqual(result.noMealCompletionLog,[]);
});
