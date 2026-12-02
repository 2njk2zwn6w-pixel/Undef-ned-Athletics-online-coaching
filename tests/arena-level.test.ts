import test from "node:test";
import assert from "node:assert/strict";
import { arenaLevelFromWorkouts, ARENA_LEVEL_XP, ARENA_WORKOUT_XP } from "../lib/coaching/arena-level";

test("arena levels start at 1 and gain 100 XP per completed workout", () => {
  assert.deepEqual(arenaLevelFromWorkouts(0), {level: 1,totalXp: 0,currentXp: 0,targetXp: ARENA_LEVEL_XP,remainingWorkouts: 5});
  assert.deepEqual(arenaLevelFromWorkouts(2), {level: 1,totalXp: 2*ARENA_WORKOUT_XP,currentXp: 200,targetXp: 500,remainingWorkouts: 3});
});

test("exact milestones advance level without double-counting progress", () => {
  assert.deepEqual(arenaLevelFromWorkouts(4), {level:1,totalXp:400,currentXp:400,targetXp:500,remainingWorkouts:1});
  assert.deepEqual(arenaLevelFromWorkouts(5), {level:2,totalXp:500,currentXp:0,targetXp:500,remainingWorkouts:5});
  assert.deepEqual(arenaLevelFromWorkouts(12), {level:3,totalXp:1200,currentXp:200,targetXp:500,remainingWorkouts:3});
});

test("invalid, negative and fractional workout counts cannot yield extra XP", () => {
  for(const invalid of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1, -0.1]) {
    assert.equal(arenaLevelFromWorkouts(invalid).totalXp, 0);
  }
  assert.equal(arenaLevelFromWorkouts(4.99).totalXp, 400);
  assert.equal(arenaLevelFromWorkouts(5.99).level, 2);
});
