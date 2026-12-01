import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateSets, decodeLegacySet, durationLabel, elapsedSeconds,
  normalizeTraining, parseSetValues, safeVideoUrl,
} from "../lib/coaching/workouts";

test("legacy programs retain previous tracking keys when edited and reordered", () => {
  const days = normalizeTraining([
    { day: "Göğüs", exercises: [{ name: "Bench Press", sets: 3, reps: "8–12", rir: 2 }] },
    { day: "Sırt", exercises: [{ name: "Row", sets: 4, reps: "10", rir: 1 }] },
  ], "plan-a");
  assert.equal(days[0].exercises[0].legacy_entry, JSON.stringify(["plan-a", 0, 0, "Bench Press"]));
  const reordered = normalizeTraining([days[1], days[0]], "plan-a");
  assert.equal(reordered[1].id, days[0].id);
  assert.equal(reordered[1].exercises[0].id, days[0].exercises[0].id);
  assert.equal(reordered[1].exercises[0].legacy_entry, days[0].exercises[0].legacy_entry);
});

test("new program copies do not link their sets to the original legacy program", () => {
  const copied = normalizeTraining([{ id: "new-day", day: "Yeni gün", exercises: [{ id: "new-exercise", name: "Bench Press", sets: 3, reps: "8" }] }], "new-plan");
  assert.equal(copied[0].exercises[0].legacy_entry, undefined);
  const first = normalizeTraining([{ day: "Gün", exercises: [{ name: "Bench Press", sets: 3 }] }], "first-plan");
  const other = normalizeTraining([{ day: "Gün", exercises: [{ name: "Squat", sets: 3 }] }], "other-plan");
  assert.notEqual(first[0].exercises[0].id, other[0].exercises[0].id);
});

test("malformed legacy rows and out-of-range set counts cannot crash a workout", () => {
  assert.deepEqual(normalizeTraining(null, "p"), []);
  assert.deepEqual(normalizeTraining([null, false, {}], "p"), []);
  const rows = normalizeTraining([{ day: "Gün", exercises: [null, { name: "Squat", sets: 10000, rest_seconds: -5 }, { name: "Row", sets: "bad" }] }], "p");
  assert.equal(rows[0].exercises.length, 2);
  assert.equal(rows[0].exercises[0].sets, 30);
  assert.equal(rows[0].exercises[0].rest_seconds, 0);
  assert.equal(rows[0].exercises[1].sets, 1);
});

test("actual set values support decimal comma and bodyweight while rejecting blank/invalid input", () => {
  assert.deepEqual(parseSetValues("62,5", "12"), { weight: 62.5, reps: 12 });
  assert.deepEqual(parseSetValues("0", "10"), { weight: 0, reps: 10 });
  for (const [weight, reps] of [["", "12"], ["60", ""], ["-1", "10"], ["1e3", "8"], ["60", "2.5"], ["60", "0"], ["2001", "10"], ["60", "1001"], ["60,25,1", "10"]]) {
    assert.equal(parseSetValues(weight, reps), null, `${weight} kg / ${reps} reps must be rejected`);
  }
});

test("only saved completed sets count toward volume and completion", () => {
  assert.deepEqual(aggregateSets([
    { completed: true, weight_kg: 62.5, reps: 12 },
    { completed: true, weight_kg: 60, reps: 10 },
    { completed: false, weight_kg: 100, reps: 10 },
    { completed: true, weight_kg: 0, reps: 15 },
    { completed: true, weight_kg: NaN, reps: 10 },
  ]), { completedSets: 3, totalVolume: 1350 });
});

test("legacy set key decoder supports exercise names containing punctuation", () => {
  const entry = JSON.stringify(["plan-id", 0, 2, "Tempo: Bench Press"]);
  assert.deepEqual(decodeLegacySet({ entry_key: `${entry}:1`, log_date: "2026-12-02", payload: { done: true, kg: 70, reps: 8 } }), {
    planId: "plan-id", name: "Tempo: Bench Press", index: 1, weight: 70, reps: 8, date: "2026-12-02", entry,
  });
  assert.equal(decodeLegacySet({ entry_key: `${entry}:1`, log_date: "2026-12-02", payload: { done: false, kg: 70, reps: 8 } }), null);
  assert.equal(decodeLegacySet({ entry_key: "broken", log_date: "2026-12-02", payload: {} }), null);
});

test("elapsed workout time uses timestamps and remains correct across midnight", () => {
  assert.equal(elapsedSeconds("2026-12-01T23:50:00+03:00", "2026-12-02T00:20:00+03:00"), 1800);
  assert.equal(durationLabel(1800), "30:00");
  assert.equal(durationLabel(4000), "1 sa 6 dk");
  assert.equal(elapsedSeconds("invalid", Date.now()), 0);
});

test("exercise videos permit HTTPS only", () => {
  assert.equal(safeVideoUrl("https://www.youtube.com/watch?v=123"), "https://www.youtube.com/watch?v=123");
  assert.equal(safeVideoUrl("javascript:alert(1)"), undefined);
  assert.equal(safeVideoUrl("data:text/html,test"), undefined);
  assert.equal(safeVideoUrl("http://example.com"), undefined);
});
