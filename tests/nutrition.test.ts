import assert from "node:assert/strict";
import test from "node:test";
import { cleanNutritionAmounts, copyNutrition, displayPortionAmount, effectivePieceGrams, normalizeNutrition, portionNote, portionNutrition, selectedPortion, summarizeNutrition, validateNutrition, type NutritionFood, type NutritionMeal } from "../lib/coaching/nutrition";

const food = (id = "food-a"): NutritionFood => ({
  id, name: "Etiketli besin", amount: "pişmiş ağırlık", grams: 150,
  per100: { calories: 120, protein_g: 10, carbs_g: 15, fats_g: 2 }, source: "Test ürün etiketi", alternatives: [],
});

test("gram-based nutrients scale each label value without early rounding", () => {
  assert.deepEqual(portionNutrition(food()), { calories: 180, protein_g: 15, carbs_g: 22.5, fats_g: 3 });
  const halfGram = { ...food(), grams: 0.5 };
  assert.equal(portionNutrition(halfGram)?.calories, 0.6);
});

test("unknown legacy macros are unknown and never completed as zero", () => {
  const meals = normalizeNutrition([{ meal: "Kahvaltı", foods: [{ name: "Yumurta", amount: "2 adet" }] }], "plan-a");
  assert.equal(meals[0].foods[0].grams, null);
  assert.equal(meals[0].foods[0].per100, null);
  assert.equal(meals[0].foods[0].amount, "2 adet");
  const summary = summarizeNutrition([food(), meals[0].foods[0]]);
  assert.equal(summary.complete, false);
  assert.equal(summary.known, 1);
  assert.equal(summary.count, 2);
  assert.equal(summary.totals.calories, 180);
});

test("alternative replaces the main portion instead of adding both", () => {
  const base = food();
  base.alternatives = [{ ...food("alternative-a"), name: "Alternatif", grams: 80 }];
  const selected = selectedPortion(base, { [base.id]: "alternative-a" });
  assert.equal(selected.id, "alternative-a");
  assert.equal(summarizeNutrition([selected]).totals.calories, 96);
  assert.equal(selectedPortion(base, { [base.id]: "removed-alternative" }).id, base.id);
});

test("stable meal identities preserve legacy completion key after reorder", () => {
  const original = normalizeNutrition([{ meal: "Sabah", foods: [{ name: "A", amount: "1 adet" }] }, { meal: "Akşam", foods: [{ name: "B", amount: "1 adet" }] }], "old-plan");
  const reopened = normalizeNutrition([original[1], original[0]], "old-plan");
  assert.equal(reopened[0].id, original[1].id);
  assert.equal(reopened[0].legacy_entry, "old-plan:1");
});

test("copied meals and food alternatives receive new identities and no old tracking link", () => {
  const original: NutritionMeal[] = [{ id: "meal-a", meal: "Öğün", notes: "", legacy_entry: "old-plan:0", foods: [{ ...food(), alternatives: [{ ...food("alt"), name: "Alternatif" }] }] }];
  let sequence = 0;
  const copied = copyNutrition(original, () => `new-${++sequence}`);
  assert.notEqual(copied[0].id, original[0].id);
  assert.notEqual(copied[0].foods[0].id, original[0].foods[0].id);
  assert.notEqual(copied[0].foods[0].alternatives[0].id, "alt");
  assert.equal(copied[0].legacy_entry, undefined);
  assert.equal(normalizeNutrition(copied, "new-plan")[0].legacy_entry, undefined);
  assert.equal(original[0].legacy_entry, "old-plan:0");
});

test("validation rejects missing source, duplicate IDs, and impossible nutrient values", () => {
  const meal: NutritionMeal = { id: "meal", meal: "Öğün", notes: "", foods: [food()] };
  assert.equal(validateNutrition([meal]), null);
  assert.match(validateNutrition([{ ...meal, foods: [{ ...food(), source: "" }] }]) ?? "", /kaynak/);
  assert.match(validateNutrition([{ ...meal, foods: [food(), food()] }]) ?? "", /kimliği/);
  assert.match(validateNutrition([{ ...meal, foods: [{ ...food(), per100: { calories: 120, protein_g: 101, carbs_g: 10, fats_g: 0 } }] }]) ?? "", /geçersiz/);
  assert.equal(portionNutrition({ ...food(), grams: NaN }), null);
});

test("canonical grams suppress only redundant gram quantities and preserve portion notes", () => {
  for (const amount of ["80 g", "80g", "80,5 gram", "80.5 GR.", " 80 grams "]) {
    assert.equal(portionNote({ grams: 160, amount }), "");
    assert.equal(portionNote({ grams: null, amount }), amount);
  }
  for (const amount of ["pişmiş ağırlık", "2 adet", "pişmiş ağırlık / 2 adet"]) {
    assert.equal(portionNote({ grams: 160, amount }), amount);
  }
});

test("changing grams cleans main and alternative legacy quantities on save and reload", () => {
  const meals: NutritionMeal[] = [{ id: "meal-a", meal: "Öğün", notes: "", foods: [{
    ...food(), grams: 160, amount: "80 g",
    alternatives: [{ ...food("alt-a"), grams: 200, amount: "100 g" }, { ...food("alt-b"), grams: 50, amount: "2 adet" }],
  }] }];
  const cleaned = cleanNutritionAmounts(meals);
  const reopened = normalizeNutrition(meals, "plan-a");
  for (const result of [cleaned, reopened]) {
    assert.equal(result[0].foods[0].grams, 160);
    assert.equal(result[0].foods[0].amount, "");
    assert.equal(result[0].foods[0].alternatives[0].amount, "");
    assert.equal(result[0].foods[0].alternatives[1].amount, "2 adet");
  }
  assert.equal(meals[0].foods[0].amount, "80 g", "cleanup does not mutate the original draft");
});

test("piece quantities render as adet and convert to grams for macros", () => {
  const base = food();
  const eggs = { ...base, name: "Tam yumurta", unit: "adet" as const, piece_count: 3, grams_per_piece: 50, grams: 150,
    per100: { calories: 143, protein_g: 12.6, carbs_g: 0.7, fats_g: 9.5 } };
  assert.equal(displayPortionAmount(eggs), "3 adet");
  assert.equal(effectivePieceGrams(eggs), 150);
  assert.deepEqual(portionNutrition(eggs), { calories: 214.5, protein_g: 18.9, carbs_g: 1.0499999999999998, fats_g: 14.25 });
  const meals: NutritionMeal[] = [{ id: "eggs-meal", meal: "Kahvaltı", notes: "", foods: [{...eggs, alternatives: []}] }];
  assert.equal(validateNutrition(meals), null);
  const reloaded = normalizeNutrition(cleanNutritionAmounts(meals), "plan-a")[0].foods[0];
  assert.equal(displayPortionAmount(reloaded), "3 adet");
  assert.equal(portionNutrition(reloaded)?.calories, 214.5);
});

test("piece portions refuse missing, fractional or inconsistent quantities", () => {
  const base = food();
  const invalid = { ...base, unit: "adet" as const, piece_count: 2, grams_per_piece: 50, grams: 70 };
  assert.equal(portionNutrition(invalid)?.calories, 120);
  const meals: NutritionMeal[] = [{ id: "piece-meal", meal: "Öğün", notes: "", foods: [{ ...invalid, alternatives: [] }] }];
  assert.match(validateNutrition(meals) ?? "", /Adet/);
  assert.equal(effectivePieceGrams({...invalid, piece_count: 1.5}), null);
  assert.equal(effectivePieceGrams({...invalid, grams_per_piece: null}), null);
  assert.equal(displayPortionAmount(base), "150 g");
});
