/** Calendar-day package expiry reminders for Europe/Istanbul. */
export function istanbulCalendarDay(instant: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(instant);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)) / 86400000;
}

export function daysUntilPackageExpiry(endsAt: string, now: Date = new Date()): number | null {
  const end = new Date(endsAt);
  if (!Number.isFinite(end.getTime())) return null;
  return istanbulCalendarDay(end) - istanbulCalendarDay(now);
}

export function packageExpiryReminder(endsAt: string, now: Date = new Date()): string | null {
  const days = daysUntilPackageExpiry(endsAt, now);
  if (days === null) return null;
  if (days < 0) return "Koçluk paketin sona erdi. Yenileme için koçunla iletişime geçebilirsin.";
  if (days === 0) return "Koçluk paketinin son günü. Yeni paket talebini WhatsApp üzerinden iletebilirsin.";
  if ([1, 3, 7].includes(days)) return `Koçluk paketinin bitmesine ${days} gün kaldı. Süreni uzatmak için yeni paket talebi bırakabilirsin.`;
  return null;
}
