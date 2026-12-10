import test from "node:test";
import assert from "node:assert/strict";
import { daysUntilPackageExpiry, packageExpiryReminder } from "../lib/coaching/package-reminder";

test("shows reminders exactly 7, 3, 1 days before expiry", () => {
  const now = new Date("2026-12-10T06:00:00Z");
  assert.match(packageExpiryReminder("2026-12-17T10:00:00+03:00", now) ?? "", /7 gün/);
  assert.match(packageExpiryReminder("2026-12-13T10:00:00+03:00", now) ?? "", /3 gün/);
  assert.match(packageExpiryReminder("2026-12-11T10:00:00+03:00", now) ?? "", /1 gün/);
  assert.equal(packageExpiryReminder("2026-12-15T10:00:00+03:00", now), null);
});

test("uses Istanbul calendar boundaries and handles expired plans", () => {
  const justBeforeMidnight = new Date("2026-12-10T20:59:59Z");
  const afterMidnight = new Date("2026-12-10T21:00:00Z");
  const expiry = "2026-12-11T10:00:00+03:00";
  assert.equal(daysUntilPackageExpiry(expiry, justBeforeMidnight), 1);
  assert.equal(daysUntilPackageExpiry(expiry, afterMidnight), 0);
  assert.match(packageExpiryReminder(expiry, afterMidnight) ?? "", /son günü/);
  assert.match(packageExpiryReminder("2026-12-09T10:00:00+03:00", afterMidnight) ?? "", /sona erdi/);
  assert.equal(packageExpiryReminder("not-a-date", afterMidnight), null);
});
