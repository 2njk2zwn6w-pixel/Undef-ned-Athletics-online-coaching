/** Convert the future scheduling field's Türkiye wall-clock time, not the browser's. */
export function istanbulScheduledIso(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    throw new Error("Türkiye saatine göre geçerli bir tarih ve saat seç.");
  }
  // Türkiye's current official time for future appointments is UTC+03:00.
  const instant = new Date(`${value}:00+03:00`);
  if (!Number.isFinite(instant.getTime()) ||
      new Date(instant.getTime() + 3 * 3600000).toISOString().slice(0, 16) !== value) {
    throw new Error("Türkiye saatine göre geçerli bir tarih ve saat seç.");
  }
  return instant.toISOString();
}
