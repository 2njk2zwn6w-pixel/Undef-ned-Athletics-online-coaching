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
