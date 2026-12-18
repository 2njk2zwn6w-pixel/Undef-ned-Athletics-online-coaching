/** Opt-in, forward-effective weekly menu. Date keys are Istanbul calendar dates. */
export type NutritionWeek = [string, string, string, string, string, string, string]; // Mon → Sun
export type WeeklyNutritionRevision = { effectiveOn: string; planIdsByWeekday: NutritionWeek };
type Plan = { id: string; plan_data: unknown; coach_id?: string | null; athlete_id?: string | null; is_active?: boolean };
type WeeklyNutritionResult<P> = { plans: P[]; mode: "legacy" | "weekly" | "unavailable" };
const isRecord = (input: unknown): input is Record<string, unknown> => input !== null && typeof input === "object" && !Array.isArray(input);
const dayIndex = (day: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const parsed = new Date(day + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day ? parsed.getUTCDay() : undefined;
};

function readRevision(input: unknown): WeeklyNutritionRevision | null {
  if (!isRecord(input) || typeof input.effectiveOn !== "string" || dayIndex(input.effectiveOn) == null ||
    !Array.isArray(input.planIdsByWeekday) || input.planIdsByWeekday.length !== 7 ||
    input.planIdsByWeekday.some(id => typeof id !== "string" || !id.trim())) return null;
  if (new Set(input.planIdsByWeekday).size !== 2) return null;
  return { effectiveOn: input.effectiveOn, planIdsByWeekday: input.planIdsByWeekday as NutritionWeek };
}

export function selectDailyNutrition<P extends Plan>(athletePlans: readonly P[], day: string): WeeklyNutritionResult<P> {
  const index = dayIndex(day);
  if (index == null) return { plans: [], mode: "unavailable" };
  const active = athletePlans.filter(plan => plan.is_active !== false);
  const due: { anchor: P; revision: WeeklyNutritionRevision }[] = [];
  for (const anchor of active) {
    if (!isRecord(anchor.plan_data) || !Object.hasOwn(anchor.plan_data, "weeklyMenu")) continue;
    const schedule = anchor.plan_data.weeklyMenu;
    if (!isRecord(schedule) || schedule.version !== 1 || !Array.isArray(schedule.revisions) || !schedule.revisions.length) {
      return { plans: [], mode: "unavailable" };
    }
    for (const raw of schedule.revisions) {
      // A bad future revision cannot affect today's (or any historical) display.
      if (isRecord(raw) && typeof raw.effectiveOn === "string" && dayIndex(raw.effectiveOn) != null && raw.effectiveOn > day) continue;
      const revision = readRevision(raw);
      if (!revision || !revision.planIdsByWeekday.includes(anchor.id)) return { plans: [], mode: "unavailable" };
      due.push({ anchor, revision });
    }
  }
  if (!due.length) return { plans: active, mode: "legacy" };
  // A configuration conflict is visible instead of presenting two menus or choosing one at random.
  const latest = due.reduce((date, item) => item.revision.effectiveOn > date ? item.revision.effectiveOn : date, "");
  const winners = due.filter(item => item.revision.effectiveOn === latest);
  if (winners.length !== 1) return { plans: [], mode: "unavailable" };
  const { anchor, revision } = winners[0];
  const allowed = active.filter(plan => plan.coach_id === anchor.coach_id && plan.athlete_id === anchor.athlete_id);
  if ([...new Set(revision.planIdsByWeekday)].some(id => !allowed.some(plan => plan.id === id))) return { plans: [], mode: "unavailable" };
  const selectedId = revision.planIdsByWeekday[(index + 6) % 7];
  const selected = allowed.find(plan => plan.id === selectedId);
  return selected ? { plans: [selected], mode: "weekly" } : { plans: [], mode: "unavailable" };
}

/** Normal coach edits preserve the explicitly configured weekly program and other envelope data. */
export function replaceNutritionMeals<T>(original: unknown, meals: T[]): T[] | { meals: T[]; [key: string]: unknown } {
  return isRecord(original) ? { ...original, meals } : meals;
}

export function mealWasCompleted(records: ReadonlyMap<string, unknown>, planId: string, meal: { id: string; legacy_entry?: string }) {
  const entry = records.get(planId + ":" + meal.id) ?? (meal.legacy_entry ? records.get(meal.legacy_entry) : null);
  return isRecord(entry) && entry.done === true;
}
