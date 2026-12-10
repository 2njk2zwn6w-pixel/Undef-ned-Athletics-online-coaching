/** Check-in entry window is based on the Europe/Istanbul civil calendar. */
export function istanbulCheckinDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(now);
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

export function isIstanbulSunday(now: Date = new Date()): boolean {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Istanbul", weekday: "short"
  }).format(now) === "Sun";
}

export function canSubmitWeeklyCheckin(date: string, now: Date = new Date()): boolean {
  return isIstanbulSunday(now) && date === istanbulCheckinDate(now);
}
