import test from "node:test";
import assert from "node:assert/strict";
import { adjustWater, dailyCompletion, istanbulDay } from "../lib/coaching/daily-mission";

test("calendar day switches exactly at Europe/Istanbul midnight", () => {
  assert.equal(istanbulDay(new Date("2026-12-03T20:59:59Z")), "2026-12-03");
  assert.equal(istanbulDay(new Date("2026-12-03T21:00:00Z")), "2026-12-04");
});

test("water quick actions clamp to 0-15L and stay decimal safe", () => {
  assert.equal(adjustWater(1.75, .25), 2);
  assert.equal(adjustWater(1.75, -.25), 1.5);
  assert.equal(adjustWater(0, -.25), 0);
  assert.equal(adjustWater(14.9, .5), 15);
});

test("mission progress does not penalize people without an assigned meal plan", () => {
  assert.deepEqual(dailyCompletion({ water: 2,waterTarget:2,meals:0,eaten:0,sleepHours:7,energy:4 }), {done:3,total:3,percent:100});
  assert.deepEqual(dailyCompletion({ water: 1,waterTarget:2,meals:4,eaten:3,sleepHours:7,energy:null }), {done:1,total:4,percent:25});
});
