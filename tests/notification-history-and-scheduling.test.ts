import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { istanbulScheduledIso } from "../lib/coaching/istanbul-scheduling";
import {
  appendNotificationHistoryPage, emptyNotificationHistory, notificationDestination,
  updateLatestNotificationPage,
} from "../lib/coaching/notification-history";

test("daily motivation scheduling uses Türkiye time independently of the device time zone", () => {
  assert.equal(istanbulScheduledIso("2027-02-02T09:15"), "2027-02-02T06:15:00.000Z");
  assert.equal(istanbulScheduledIso("2027-06-21T09:15"), "2027-06-21T06:15:00.000Z");
  assert.equal(istanbulScheduledIso("2027-01-01T00:12"), "2026-12-31T21:12:00.000Z");
});

test("scheduling rejects invalid or normalized date/time input", () => {
  assert.equal(istanbulScheduledIso("2028-02-29T19:00"), "2028-02-29T16:00:00.000Z");
  for (const invalid of ["2027-02-30T09:00", "2027-02-29T09:00", "2027-02-20T24:08", "2027-02-20T10:66", "2027-02-20T10:00Z", "2027-02-20T10:00+01:00", ""]) {
    assert.throws(() => istanbulScheduledIso(invalid));
  }
});

test("package alert destinations open coaching and unknown tabs fail closed", () => {
  assert.equal(notificationDestination("coaching", false), "coaching");
  assert.equal(notificationDestination("coaching", true), "coaching");
  assert.equal(notificationDestination("billing", false), "progress");
  assert.equal(notificationDestination("billing", true), "athletes");
  assert.equal(notificationDestination("athletes", false), null);
  assert.equal(notificationDestination("https://example.invalid", false), null);
});

const row = (n: number, read = false) => ({ id: String(n), created_at: "2026-12-20T12:00:00+00:00", read });
const page = (top: number, length: number) => Array.from({ length }, (_, i) => row(top - i));

test("pagination keeps exactly one copy of a notification with an equal timestamp", () => {
  const start = updateLatestNotificationPage(emptyNotificationHistory<ReturnType<typeof row>>(), page(50, 21));
  assert.equal(start.rows.length, 20);
  assert.equal(start.hasMore, true);
  assert.equal(start.rows.at(-1)?.id, "31");
  const next = appendNotificationHistoryPage(start, row(31), page(30, 21));
  assert.equal(next.rows.length, 40);
  assert.equal(next.rows.at(-1)?.id, "11");
  assert.equal(next.hasMore, true);
  const done = appendNotificationHistoryPage(next, row(11), page(10, 10));
  assert.equal(done.hasMore, false);
  assert.equal(done.rows.length, 50);
  assert.equal(new Set(done.rows.map(x => x.id)).size, 50);
});

test("refresh retains opened older pages and prefers current read state", () => {
  const first = updateLatestNotificationPage(emptyNotificationHistory<ReturnType<typeof row>>(), page(50, 21));
  const opened = appendNotificationHistoryPage(first, row(31), page(30, 21));
  const updated = updateLatestNotificationPage(opened, [row(51), row(50, true), ...page(49, 19)]);
  assert.deepEqual(updated.rows.slice(0,2), [row(51), row(50,true)]);
  assert.equal(updated.rows.at(-1)?.id, "11");
  assert.equal(updated.rows.length, 41);
});

test("a large gap starts from the new head and skips a stale-cursor result", () => {
  const first = updateLatestNotificationPage(emptyNotificationHistory<ReturnType<typeof row>>(), page(50, 21));
  const opened = appendNotificationHistoryPage(first, row(31), page(30, 21));
  const reset = updateLatestNotificationPage(opened, page(90, 21));
  assert.equal(reset.rows[0].id, "90");
  assert.equal(reset.rows.length, 20);
  assert.equal(reset.hasMore, true);
  assert.equal(appendNotificationHistoryPage(reset, row(11), page(10,10)), reset);
});

test("center reads exact account-scoped unread count, supports older rows and navigates package alerts", () => {
  const source = readFileSync("app/dashboard/v2/notifications-center.tsx","utf8");
  assert.match(source, /select\("id", \{ count: "exact", head: true \}\)\s*\.eq\("user_id", userId\)\.is\("read_at", null\)/);
  assert.match(source, /Okunmamış bildirim sayısı alınamadı/);
  assert.match(source, /Daha eski bildirimler/);
  assert.match(source, /created_at\.lt\.\$\{last\.created_at\},and\(created_at\.eq\.\$\{last\.created_at\},id\.lt\.\$\{last\.id\}\)/);
  assert.match(source, /const target = notificationDestination\(alert\.link_tab, isCoach\);\s*if \(target\) onNavigate\(target\);/);
  const motivation = readFileSync("app/dashboard/v2/daily-motivation.tsx","utf8");
  assert.match(motivation, /date=when\?istanbulScheduledIso\(when\):null/);
  assert.match(motivation, /p_scheduled_at:date/);
  assert.doesNotMatch(motivation, /new Date\(when\)/);
});
