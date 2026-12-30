import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { coachTodayLoadPhase, coachTodayLoadScope, coachTodaySummary } from "../lib/coaching/coach-today-status";

const day = "2026-12-20";
test("tracker shows no zero or stale count before a scoped result, during loading or after failure", () => {
  const scope = coachTodayLoadScope(day, "a,b");
  assert.equal(coachTodaySummary(coachTodayLoadPhase(null, scope), 0, 2), "Kayıtlar henüz yüklenmedi");
  assert.equal(coachTodaySummary(coachTodayLoadPhase({ scope, status: "loading" }, scope), 0, 2), "Yükleniyor…");
  assert.equal(coachTodaySummary(coachTodayLoadPhase({ scope, status: "error" }, scope), 1, 2), "Kayıtlar yüklenemedi");
  assert.equal(coachTodayLoadPhase({ scope, status: "ready" }, coachTodayLoadScope("2026-12-21", "a,b")), "idle");
  assert.equal(coachTodayLoadPhase({ scope, status: "ready" }, coachTodayLoadScope(day, "a,c")), "idle");
});

test("tracker distinguishes a measured zero, empty roster and day-end declarations", () => {
  const scope = coachTodayLoadScope(day, "a,b");
  const phase = coachTodayLoadPhase({ scope, status: "ready" }, scope);
  assert.equal(coachTodaySummary(phase, 0, 2), "0/2 gün sonu bildirildi");
  assert.equal(coachTodaySummary(phase, 1, 2), "1/2 gün sonu bildirildi");
  assert.equal(coachTodaySummary("idle", 0, 0), "Aktif öğrenci yok");
});

test("coach-only Form Check mounts the existing read-only PhotoPanel and preserves the separate photo tab", () => {
  const source = readFileSync("app/dashboard/v2/progress.tsx", "utf8");
  assert.match(source, /!self && initialTab === "checkins" && <PhotoPanel .*self=\{false\}.*visible=\{tab === "checkins"\}/);
  assert.match(source, /<div hidden=\{tab !== "photos"\}><PhotoPanel .*visible=\{tab === "photos"\}/);
  assert.match(source, /if \(!self \|\| operation\.current\) return;/);
});

test("the tracker renders metrics only from the current successful snapshot and distinguishes day-end activity", () => {
  const source = readFileSync("app/dashboard/v2/coach-today-tracker.tsx", "utf8");
  assert.match(source, /const snapshot = load\?\.scope === scope && load.status === "ready" \? load : null/);
  assert.match(source, /\{snapshot && <div className=\{styles\.overview\}/);
  assert.match(source, /\{snapshot && <div className=\{styles\.cards\}/);
  assert.match(source, /Gün sonu bildirimi, öğün veya antrenman kayıtlarından ayrıdır/);
});
