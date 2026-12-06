import { strict as assert } from "node:assert";
import { test } from "node:test";
import { trendValues, validPastDate, validateMeasurements, validateProgressPhoto, validateWeeklyCheckin, adherenceScoreForForm } from "../lib/coaching/progress";
import type { ProgressPoint } from "../lib/coaching/progress";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

test("measurements accept Turkish decimal commas without substituting missing dimensions", () => {
  assert.deepEqual(validateMeasurements(form({ body_weight_kg: "82,6", waist_cm: "91.5" })), {
    body_weight_kg: 82.6, waist_cm: 91.5, chest_cm: null, arm_cm: null, leg_cm: null,
  });
});

test("measurement values reject empty required weight, nonfinite values and out-of-range dimensions", () => {
  for (const value of ["", "NaN", "Infinity", "-1", "0", "500.1", "80kg"]) {
    assert.throws(() => validateMeasurements(form({ body_weight_kg: value })));
  }
  assert.throws(() => validateMeasurements(form({ body_weight_kg: "80", arm_cm: "151" })));
});

test("check-ins require real adherence answers and accept zero hours without coercing missing sleep", () => {
  const base = { body_weight_kg: "80", training_adherence: "4", nutrition_adherence: "5", sleep_hours_avg: "0", notes: "  Bu hafta düzenliydim.  " };
  const result = validateWeeklyCheckin(form(base));
  assert.equal(result.sleep_hours_avg, 0);
  assert.equal(result.notes, "Bu hafta düzenliydim.");
  assert.equal(result.body_weight, 80);
  assert.equal(result.training_adherence, 4);
  assert.equal(result.nutrition_adherence, 5);
  for (const value of ["", "0", "6", "11", "8.5"]) assert.throws(() => validateWeeklyCheckin(form({ ...base, training_adherence: value })));
  assert.throws(() => validateWeeklyCheckin(form({ ...base, sleep_hours_avg: "" })));
  assert.throws(() => validateWeeklyCheckin(form({ ...base, sleep_hours_avg: "25" })));
});

test("dates reject future days and impossible calendar dates", () => {
  assert.equal(validPastDate("2024-02-29", "2026-12-02"), "2024-02-29");
  assert.throws(() => validPastDate("2025-02-29", "2026-12-02"));
  assert.throws(() => validPastDate("2026-12-03", "2026-12-02"));
  assert.throws(() => validPastDate("2026-04-31", "2026-12-02"));
});

test("trend uses explicit latest measurements per date while retaining legacy history", () => {
  const point = (id: string, date: string, source: ProgressPoint["source"], weight: number | null): ProgressPoint => ({
    id, date, source, body_weight_kg: weight, waist_cm: null, chest_cm: null, arm_cm: null, leg_cm: null,
  });
  const values = trendValues([
    point("latest", "2026-12-02", "measurement", 82),
    point("earlier", "2026-12-02", "measurement", 83),
    point("check", "2026-12-02", "checkin", 84),
    point("old", "2026-11-20", "legacy", 85),
    point("missing", "2026-11-21", "checkin", null),
  ], "body_weight_kg");
  assert.deepEqual(values, [{ date: "2026-11-20", value: 85 }, { date: "2026-12-02", value: 82 }]);
});

test("trend does not turn an unrecorded dimension into a zero data point", () => {
  assert.deepEqual(trendValues([{ id: "x", date: "2026-12-02", source: "measurement", body_weight_kg: 80, waist_cm: null, chest_cm: null, arm_cm: null, leg_cm: null }], "waist_cm"), []);
});

test("private photo uploads permit the bucket's three image formats within its size limit", () => {
  assert.equal(validateProgressPhoto({ type: "image/jpeg", size: 5 * 1024 * 1024 }), "jpg");
  assert.equal(validateProgressPhoto({ type: "image/png", size: 12 }), "png");
  assert.equal(validateProgressPhoto({ type: "image/webp", size: 12 }), "webp");
  assert.throws(() => validateProgressPhoto({ type: "image/svg+xml", size: 12 }));
  assert.throws(() => validateProgressPhoto({ type: "image/jpeg", size: 5 * 1024 * 1024 + 1 }));
  assert.throws(() => validateProgressPhoto({ type: "image/png", size: 0 }));
});


test("historic /10 scores remain readable while editing uses the /5 scale", () => {
  assert.equal(adherenceScoreForForm(9, 10), 5);
  assert.equal(adherenceScoreForForm(7, 10), 4);
  assert.equal(adherenceScoreForForm(1, 10), 1);
  assert.equal(adherenceScoreForForm(4, 5), 4);
  assert.throws(() => validateWeeklyCheckin(form({body_weight_kg:"80",training_adherence:"6",nutrition_adherence:"5",sleep_hours_avg:"7"})));
});
