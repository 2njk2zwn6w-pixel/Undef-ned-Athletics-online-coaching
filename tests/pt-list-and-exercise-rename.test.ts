import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mergePtPage, ptHistoryStatus, ptIstanbulIso, ptListFilter, ptUpcomingTransition } from "../lib/coaching/pt-appointment-list";
import { renameExercise } from "../lib/coaching/exercise-rename";

const cutoff = "2026-12-20T09:00:00.000Z";
const cursor = { id: "c000042", starts_at: "2026-12-20T09:30:00.000Z" };
test("PT query separates future requests or ongoing approved sessions from history", () => {
  assert.equal(ptListFilter("upcoming", cutoff),
    `and(status.eq.pending,starts_at.gt.${cutoff}),and(status.eq.approved,ends_at.gt.${cutoff})`);
  assert.equal(ptListFilter("history", cutoff),
    `status.in.(rejected,cancelled,completed),and(status.eq.pending,starts_at.lte.${cutoff}),and(status.eq.approved,ends_at.lte.${cutoff})`);
  assert.match(ptListFilter("upcoming", cutoff, cursor), /and\(or\(.+\),or\(starts_at\.gt\..+,and\(starts_at\.eq\..+,id\.gt\.c000042\)\)\)$/);
  assert.match(ptListFilter("history", cutoff, cursor), /and\(or\(.+\),or\(starts_at\.lt\..+,and\(starts_at\.eq\..+,id\.lt\.c000042\)\)\)$/);
});

test("PT pagination keeps ties separate by ID and does not duplicate fetched records", () => {
  const row = (id: number) => ({ starts_at: cursor.starts_at, id: String(id) });
  const first = mergePtPage([], Array.from({ length: 21 }, (_, i) => row(i + 1)));
  assert.equal(first.rows.length, 20);
  assert.equal(first.hasMore, true);
  const next = mergePtPage(first.rows, [row(20), row(21), row(22)]);
  assert.deepEqual(next.rows.slice(-3).map(item => item.id), ["20", "21", "22"]);
  assert.equal(next.hasMore, false);
});

test("historical approved or pending records never claim that the workout happened", () => {
  assert.equal(ptHistoryStatus("approved"), "Onaylı · tarihi geçti");
  assert.equal(ptHistoryStatus("pending"), "Onay verilmeden tarihi geçti");
  assert.equal(ptHistoryStatus("completed"), "Tamamlandı");
  assert.equal(ptUpcomingTransition({ ...cursor, ends_at: "2026-12-20T10:30:00Z", status: "pending" }), Date.parse(cursor.starts_at));
  assert.equal(ptUpcomingTransition({ ...cursor, ends_at: "2026-12-20T10:30:00Z", status: "approved" }), Date.parse("2026-12-20T10:30:00Z"));
  assert.equal(ptUpcomingTransition({ ...cursor, ends_at: "2026-12-20T10:30:00Z", status: "rejected" }), null);
});

test("PT booking validates its local inputs and always sends the Türkiye time", () => {
  assert.equal(ptIstanbulIso("2027-01-01T00:12"), "2026-12-31T21:12:00.000Z");
  assert.equal(ptIstanbulIso("2027-07-01T10:00"), "2027-07-01T07:00:00.000Z");
  for (const bad of ["", "T10:30", "2027-01-01T", "2027-02-30T10:00", "2027-07-01T24:03", "2027-07-01T10:00Z"]) {
    assert.throws(() => ptIstanbulIso(bad));
  }
});

const bench = {
  name: "Bench Press",
  imageUrl: "https://images.example.invalid/bench.png",
  video_url: "https://media.example.invalid/bench.mp4",
  notes: "Controlled reps",
};

test("a known alias and cosmetic changes preserve original exercise attachments", () => {
  assert.deepEqual(renameExercise(bench, "Barbell Bench Press"), { ...bench, name: "Barbell Bench Press" });
  assert.deepEqual(renameExercise(bench, "Düz Sehpa Halter Press"), { ...bench, name: "Düz Sehpa Halter Press" });
  assert.deepEqual(renameExercise(bench, " bench-press "), { ...bench, name: " bench-press " });
  const custom = { ...bench, name: "Özel Tempo" };
  assert.deepEqual(renameExercise(custom, "özel-tempo"), { ...custom, name: "özel-tempo" });
});

test("actual replacement clears media and notes for typed, unknown, and picker paths", () => {
  const clear = (name: string) => ({ name, imageUrl: undefined, video_url: undefined, notes: "" });
  assert.deepEqual(renameExercise(bench, "Incline Dumbbell Press"), clear("Incline Dumbbell Press"));
  assert.deepEqual(renameExercise(bench, "custom home variant"), clear("custom home variant"));
  assert.deepEqual(renameExercise(bench, "Squat", "squat"), clear("Squat"));
  assert.deepEqual(renameExercise({ ...bench, name: "Flat Bench Press" }, "Bench Press", "bench-press"), bench);
  // Transient name input is evaluated against the original row, not the previous keystroke's edits.
  assert.deepEqual(renameExercise(bench, "Barb"), clear("Barb"));
  assert.deepEqual(renameExercise(bench, "Barbell Bench Press"), { ...bench, name: "Barbell Bench Press" });
});

test("wired editor and PT UI keep role scope and unchanged booking decision endpoints", () => {
  const editor = readFileSync("app/dashboard/v2/programs.tsx", "utf8");
  assert.match(editor, /onFocus=\{\(\) => \{ original.current = exercise; \}\}/);
  assert.match(editor, /renameExercise\(original.current \?\? exercise, e.target.value\)/);
  assert.match(editor, /renameExercise\(exercise, guide.name, guide.id\)/);
  const pt = readFileSync("app/dashboard/v2/pt-appointments.tsx", "utf8");
  assert.match(pt, /\.eq\(coach \? "coach_id" : "athlete_id", userId\)\s*\.or\(ptListFilter/);
  assert.match(pt, /\.order\("starts_at", \{ ascending \}\)\.order\("id", \{ ascending \}\)/);
  assert.match(pt, /"ua_pt_book"/);
  assert.match(pt, /"ua_pt_review"/);
  assert.match(pt, /"ua_pt_cancel"/);
  assert.match(pt, /loadMore\("upcoming"\)/);
  assert.match(pt, /loadMore\("history"\)/);
});
