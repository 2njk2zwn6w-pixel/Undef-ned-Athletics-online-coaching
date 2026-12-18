/** Client-safe daily mission calculations; all dates are Istanbul calendar days. */
export function istanbulDay(instant = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(instant);
  const p = Object.fromEntries(parts.map(item => [item.type, item.value]));
  return p.year + "-" + p.month + "-" + p.day;
}

export function adjustWater(liters: number, changeLiters: number): number {
  const a = Number.isFinite(liters) ? liters : 0;
  return Math.max(0, Math.min(15, Math.round((a + changeLiters) * 100) / 100));
}

export function dailyCompletion(input: {
  water: number; waterTarget: number;
  meals: number; eaten: number;
  sleepHours: number; energy: number | null;
}): { done: number; total: number; percent: number } {
  const tasks = [
    input.waterTarget > 0 ? input.water >= input.waterTarget : input.water > 0,
    input.sleepHours > 0,
    input.energy !== null && Number.isInteger(input.energy) && input.energy >= 1 && input.energy <= 5,
    ...(input.meals > 0 ? [input.eaten >= input.meals] : [])
  ];
  const done = tasks.filter(Boolean).length;
  return { done, total: tasks.length, percent: Math.round(done / tasks.length * 100) };
}

export type DailyMissionCalendar = { today: string; date: string; revision: number };
export type DailyMissionLoadPhase = "loading" | "ready" | "error";
export type DailyMissionLoadStamp = { scope: string; phase: DailyMissionLoadPhase } | null;

export function dailyMissionCalendar(now = new Date()): DailyMissionCalendar {
  const today = istanbulDay(now);
  return { today, date: today, revision: 0 };
}

export function syncDailyMissionCalendar(current: DailyMissionCalendar, now = new Date()): DailyMissionCalendar {
  const today = istanbulDay(now);
  if (current.today === today) return current;
  // An explicit historic selection stays pinned when the day rolls over.
  const date = current.date === current.today || current.date > today ? today : current.date;
  return { today, date, revision: current.revision + (date === current.date ? 0 : 1) };
}

export function selectDailyMissionDate(current: DailyMissionCalendar, value: string): DailyMissionCalendar {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value > current.today || value === current.date) return current;
  const instant = new Date(value + "T12:00:00Z");
  if (!Number.isFinite(instant.getTime()) || instant.toISOString().slice(0, 10) !== value) return current;
  return { ...current, date: value, revision: current.revision + 1 };
}

export function dailyMissionLoadScope(athleteId: string, date: string, revision: number): string {
  return JSON.stringify([athleteId, date, revision]);
}

export function dailyMissionLoadPhase(stamp: DailyMissionLoadStamp, scope: string): DailyMissionLoadPhase {
  return stamp?.scope === scope ? stamp.phase : "loading";
}

export function canSaveDailyMission(stamp: DailyMissionLoadStamp, scope: string, date: string, now = new Date()): boolean {
  return dailyMissionLoadPhase(stamp, scope) === "ready" && date === istanbulDay(now);
}
