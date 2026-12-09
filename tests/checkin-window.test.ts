import test from "node:test";
import assert from "node:assert/strict";
import { canSubmitWeeklyCheckin, isIstanbulSunday, istanbulCheckinDate } from "../lib/coaching/checkin-window";

test("Istanbul weekly check-in unlocks only on Sunday", () => {
  assert.equal(canSubmitWeeklyCheckin("2026-12-13", new Date("2026-12-12T20:59:59Z")), false);
  assert.equal(canSubmitWeeklyCheckin("2026-12-13", new Date("2026-12-12T21:00:00Z")), true);
  assert.equal(canSubmitWeeklyCheckin("2026-12-13", new Date("2026-12-13T20:59:59Z")), true);
  assert.equal(canSubmitWeeklyCheckin("2026-12-13", new Date("2026-12-13T21:00:00Z")), false);
});

test("a past Sunday cannot be used to bypass this week's window", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  assert.equal(isIstanbulSunday(now), true);
  assert.equal(istanbulCheckinDate(now), "2026-12-20");
  assert.equal(canSubmitWeeklyCheckin("2026-12-13", now), false);
  assert.equal(canSubmitWeeklyCheckin("2026-12-20", now), true);
});
