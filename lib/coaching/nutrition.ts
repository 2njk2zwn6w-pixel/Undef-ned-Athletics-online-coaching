export type Nutrients = { calories: number; protein_g: number; carbs_g: number; fats_g: number };
export type NutritionPortion = {
  id: string;
  name: string;
  amount: string;
  grams: number | null;
  unit?: "gram" | "adet";
  piece_count?: number | null;
  grams_per_piece?: number | null;
  per100: Nutrients | null;
  source: string;
  library_id?: string;
};
export type NutritionFood = NutritionPortion & { alternatives: NutritionPortion[] };
export type NutritionMeal = {
  id: string;
  meal: string;
  notes: string;
  foods: NutritionFood[];
  legacy_entry?: string;
};
export type LibraryFood = Nutrients & {
  id: string;
  coach_id: string;
  name: string;
  brand: string;
  source: string;
};
export type NutritionSummary = { totals: Nutrients; complete: boolean; known: number; count: number };
export const NUTRIENTS = ["calories", "protein_g", "carbs_g", "fats_g"] as const;
export const NUTRIENT_LABELS: Record<keyof Nutrients, string> = { calories: "Kalori", protein_g: "Protein", carbs_g: "Karbonhidrat", fats_g: "Yağ" };

const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const string = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const finite = (value: unknown): number | null => (typeof value === "number" || typeof value === "string" && value.trim() !== "") && Number.isFinite(Number(value)) ? Number(value) : null;

function parseNutrients(value: unknown): Nutrients | null {
  if (!record(value)) return null;
  const values = NUTRIENTS.map(key => finite(value[key]));
  if (values.some(v => v === null || v < 0)) return null;
  return Object.fromEntries(NUTRIENTS.map((key, index) => [key, values[index]])) as Nutrients;
}

/** Numeric grams are authoritative; preserve only a genuinely descriptive note beside them. */
export function portionNote(food: Pick<NutritionPortion, "grams" | "amount">): string {
  const hasGrams = food.grams !== null && Number.isFinite(food.grams) && food.grams > 0;
  return hasGrams && /^\s*\d+(?:[.,]\d+)?\s*(?:g|gr|gram|grams)\.?\s*$/i.test(food.amount) ? "" : food.amount;
}

export function cleanNutritionAmounts(meals: NutritionMeal[]): NutritionMeal[] {
  return meals.map(meal => ({ ...meal, foods: meal.foods.map(food => ({
    ...food, amount: portionNote(food),
    alternatives: food.alternatives.map(alt => ({ ...alt, amount: portionNote(alt) })),
  })) }));
}

function portion(value: Record<string, unknown>, fallbackId: string): NutritionPortion {
  const grams = finite(value.grams);
  const normalizedGrams = grams !== null && grams > 0 ? grams : null;
  return {
    id: string(value.id, fallbackId), name: string(value.name), amount: portionNote({ grams: normalizedGrams, amount: string(value.amount) }),
    grams: value.unit === "adet" ? effectivePieceGrams({ unit: "adet", piece_count: finite(value.piece_count), grams_per_piece: finite(value.grams_per_piece) }) : normalizedGrams,
    ...(value.unit === "adet" ? { unit: "adet" as const, piece_count: finite(value.piece_count), grams_per_piece: finite(value.grams_per_piece) } : {}),
    per100: parseNutrients(value.per100), source: string(value.source),
    ...(typeof value.library_id === "string" ? { library_id: value.library_id } : {}),
  };
}

/** Legacy quantities remain text until a coach supplies grams and label values. */
export function normalizeNutrition(data: unknown, planId: string): NutritionMeal[] {
  const rows = Array.isArray(data) ? data : record(data) && Array.isArray(data.meals) ? data.meals : [];
  return rows.filter(record).map((meal, index) => ({
    id: string(meal.id, `legacy-meal-${index}`),
    meal: string(meal.meal, string(meal.name, `Öğün ${index + 1}`)),
    notes: string(meal.notes),
    ...(typeof meal.legacy_entry === "string" ? { legacy_entry: meal.legacy_entry } : !meal.id ? { legacy_entry: `${planId}:${index}` } : {}),
    foods: (Array.isArray(meal.foods) ? meal.foods : []).filter(record).map((food, foodIndex) => ({
      ...portion(food, `legacy-food-${index}-${foodIndex}`),
      alternatives: (Array.isArray(food.alternatives) ? food.alternatives : []).filter(record).map((alt, altIndex) => portion(alt, `legacy-alt-${index}-${foodIndex}-${altIndex}`)),
    })),
  }));
}

export function effectivePieceGrams(food: Pick<NutritionPortion, "unit" | "piece_count" | "grams_per_piece">): number | null {
  if (food.unit !== "adet") return null;
  const count = food.piece_count, unitGrams = food.grams_per_piece;
  if (count == null || unitGrams == null || !Number.isInteger(count) || count <= 0 || !Number.isFinite(unitGrams) || unitGrams <= 0) return null;
  const grams = count * unitGrams;
  return Number.isFinite(grams) && grams <= 5000 ? grams : null;
}

export function displayPortionAmount(food: NutritionPortion): string {
  if (food.unit === "adet") return food.piece_count != null && Number.isInteger(food.piece_count) && food.piece_count > 0
    ? `${food.piece_count} adet` : "Adet belirtilmedi";
  return food.grams !== null ? `${formatNutrient(food.grams)} g` : food.amount || "Miktar belirtilmedi";
}

export function portionNutrition(food: NutritionPortion): Nutrients | null {
  const grams = food.unit === "adet" ? effectivePieceGrams(food) : food.grams;
  if (!food.per100 || grams === null || !Number.isFinite(grams) || grams <= 0) return null;
  if (NUTRIENTS.some(key => !Number.isFinite(food.per100![key]) || food.per100![key] < 0)) return null;
  return Object.fromEntries(NUTRIENTS.map(key => [key, food.per100![key] * grams / 100])) as Nutrients;
}

export function selectedPortion(food: NutritionFood, choices: Record<string, string> = {}): NutritionPortion {
  return food.alternatives.find(alt => alt.id === choices[food.id]) ?? food;
}

export function summarizeNutrition(foods: NutritionPortion[]): NutritionSummary {
  const totals: Nutrients = { calories: 0, protein_g: 0, carbs_g: 0, fats_g: 0 };
  let known = 0;
  for (const food of foods) {
    const values = portionNutrition(food);
    if (!values) continue;
    known++;
    NUTRIENTS.forEach(key => { totals[key] += values[key]; });
  }
  return { totals, complete: foods.length > 0 && known === foods.length, known, count: foods.length };
}

export function formatNutrient(value: number): string {
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(value);
}

export function validateNutrition(meals: NutritionMeal[]): string | null {
  if (meals.length < 1 || meals.length > 12) return "1–12 öğün ekle.";
  const ids = new Set<string>();
  for (const meal of meals) {
    if (!meal.id || ids.has(meal.id)) return "Öğün kimliği tekrar ediyor. Programı yeniden aç.";
    ids.add(meal.id);
    if (!meal.meal.trim() || meal.meal.length > 80) return "Her öğün için en fazla 80 karakterlik bir ad gir.";
    if (meal.notes.length > 2000) return "Öğün notu en fazla 2.000 karakter olabilir.";
    if (meal.foods.length < 1 || meal.foods.length > 30) return "Her öğünde 1–30 besin olmalı.";
    for (const food of meal.foods) {
      if (food.alternatives.length > 5) return "Bir besine en fazla 5 alternatif ekleyebilirsin.";
      for (const item of [food, ...food.alternatives]) {
        if (!item.id || ids.has(item.id)) return "Besin kimliği tekrar ediyor. Programı yeniden aç.";
        ids.add(item.id);
        if (!item.name.trim() || item.name.length > 120) return "Besin ve alternatiflerinin adlarını tamamla (en fazla 120 karakter).";
        if (item.unit === "adet" && (effectivePieceGrams(item) === null || item.grams !== effectivePieceGrams(item))) return "Adet sayısını ve bir adet için gram karşılığını doğru gir (toplam en fazla 5.000 g).";
        if (item.unit !== "adet" && item.grams === null && !item.amount.trim()) return "Her besin için gram veya miktar açıklaması gir.";
        if (item.grams !== null && (!Number.isFinite(item.grams) || item.grams <= 0 || item.grams > 5000)) return "Besin miktarı 0'dan büyük, en fazla 5.000 gram olmalı.";
        if (item.amount.length > 160 || item.source.length > 500) return "Miktar en fazla 160, kaynak 500 karakter olabilir.";
        if (item.per100 && (NUTRIENTS.some(key => !Number.isFinite(item.per100![key]) || item.per100![key] < 0) || item.per100.calories > 1000 || [item.per100.protein_g, item.per100.carbs_g, item.per100.fats_g].some(n => n > 100))) return "100 g değerleri geçersiz. Kalori 0–1.000; her makro 0–100 g olmalı.";
        if (item.per100 && !item.source.trim()) return "Makroları girilen her besin için ürün etiketi veya kaynak bilgisini yaz.";
      }
    }
  }
  return null;
}

export function copyNutrition(meals: NutritionMeal[], newId: () => string): NutritionMeal[] {
  return meals.map(({ legacy_entry: _legacy, ...meal }) => ({ ...meal, id: newId(), foods: meal.foods.map(food => ({ ...food, id: newId(), alternatives: food.alternatives.map(alt => ({ ...alt, id: newId() })) })) }));
}
