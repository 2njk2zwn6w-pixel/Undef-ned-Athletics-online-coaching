/** Coach follow-up indicators. These are record-absence signals, not health or adherence judgments. */
export type FollowUpAthlete = { id: string; status?: string | null; start_date?: string | null };
export type FollowUpInputs = {
  athletes: FollowUpAthlete[];
  completedSessions: { athlete_id: string; completed_at: string | null }[];
  mealLogs: { athlete_id: string; log_date: string; payload: unknown }[];
  activeMealPlans: { athlete_id: string }[];
  checkins: { athlete_id: string; check_in_date: string }[];
  now?: Date;
};
const dayMs = 86400000;
function dateParts(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(date);
  const p = Object.fromEntries(parts.map(item => [item.type, item.value]));
  return p.year + "-" + p.month + "-" + p.day;
}
function dayIndex(isoDate: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return Number.NaN;
  return Date.parse(isoDate + "T00:00:00Z") / dayMs;
}
function isoAt(index: number): string { return new Date(index * dayMs).toISOString().slice(0, 10); }

export function coachFollowUpWindow(now: Date = new Date()) {
  const todayIndex = dayIndex(dateParts(now));
  const threeDayStart = isoAt(todayIndex - 2);
  const weekday = new Date(todayIndex * dayMs).getUTCDay();
  const completedSunday = isoAt(todayIndex - (weekday === 0 ? 7 : weekday));
  return { today: isoAt(todayIndex), threeDayStart, completedSunday };
}
export function deriveCoachFollowUps(input: FollowUpInputs) {
  const { threeDayStart, completedSunday } = coachFollowUpWindow(input.now);
  const active = input.athletes.filter(a => a.status !== "inactive");
  const eligibleForThreeDays = active.filter(a => !a.start_date || a.start_date <= threeDayStart);
  const recentTraining = new Set(input.completedSessions.filter(s => s.completed_at && dateParts(new Date(s.completed_at)) >= threeDayStart).map(s => s.athlete_id));
  const mealPlanOwners = new Set(input.activeMealPlans.map(p => p.athlete_id));
  const mealEntries = new Set(input.mealLogs.filter(l => l.log_date >= threeDayStart && l.payload && typeof l.payload === "object" && !Array.isArray(l.payload) && (l.payload as { done?: boolean }).done === true).map(l => l.athlete_id));
  const sundayCheckins = new Set(input.checkins.filter(c => c.check_in_date >= completedSunday).map(c => c.athlete_id));
  return {
    noTrainingLog: eligibleForThreeDays.filter(a => !recentTraining.has(a.id)).map(a => a.id),
    noMealCompletionLog: eligibleForThreeDays.filter(a => mealPlanOwners.has(a.id) && !mealEntries.has(a.id)).map(a => a.id),
    noSundayCheckin: active.filter(a => (!a.start_date || a.start_date <= completedSunday) && !sundayCheckins.has(a.id)).map(a => a.id),
    completedSunday
  };
}
