import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISE_GUIDES, canAnimateGuide, exercisePose, findExerciseGuide, normalizeExerciseAlias, repetitionAmount, type GuidePoint } from "../lib/coaching/exercise-guides";

test("all 19 current library exercises resolve to their own distinct guide", () => {
  const names = ["Bench Press", "Incline Dumbbell Press", "Cable Fly", "Shoulder Press", "Lateral Raise", "Lat Pulldown", "Pull Up", "Barbell Row", "Seated Cable Row", "Squat", "Leg Press", "Romanian Deadlift", "Leg Extension", "Leg Curl", "Hip Thrust", "Calf Raise", "Biceps Curl", "Triceps Pushdown", "Plank"];
  assert.equal(EXERCISE_GUIDES.length, names.length);
  assert.equal(new Set(EXERCISE_GUIDES.map(guide => guide.pattern)).size, names.length);
  for (const name of names) assert.equal(findExerciseGuide(name)?.name, name);
  const seen = new Map<string, string>();
  for (const guide of EXERCISE_GUIDES) for (const name of [guide.name, ...guide.aliases]) {
    const alias = normalizeExerciseAlias(name);
    assert.ok(!seen.has(alias) || seen.get(alias) === guide.id, `${alias} must not map to two exercises`);
    seen.set(alias, guide.id);
  }
});

test("Turkish accents and common names match while unknown variants stay unmatched", () => {
  assert.equal(findExerciseGuide("  EĞİMLİ   DAMBIL PRESS  ")?.id, "incline-dumbbell-press");
  assert.equal(findExerciseGuide("Lat Pull-down")?.id, "lat-pulldown");
  assert.equal(findExerciseGuide("ÖN KOL PLANK")?.id, "plank");
  for (const name of ["Seated Leg Curl", "Dumbbell Bench Press", "Front Squat", "Incline Barbell Press", "Hammer Curl", "Unknown Row", "Bench", ""]) {
    assert.equal(findExerciseGuide(name), undefined, `${name} must not receive a different exercise demo`);
  }
});

test("all joint and equipment coordinates stay finite and in the drawing throughout a repetition", () => {
  for (const guide of EXERCISE_GUIDES) for (let frame = 0; frame <= 40; frame++) {
    const pose = exercisePose(guide.pattern, frame / 40);
    const points: GuidePoint[] = [pose.shoulder, pose.hip, pose.head, ...pose.limbs.flatMap(limb => [...limb.points]), ...pose.feet.flatMap(segment => segment), ...pose.props.flatMap(prop => prop.b ? [prop.a, prop.b] : [prop.a])];
    for (const [x, y] of points) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `${guide.name} frame ${frame}: finite coordinate`);
      assert.ok(x >= 0 && x <= 400 && y >= 0 && y <= 280, `${guide.name} frame ${frame}: ${x}, ${y} within viewBox`);
    }
  }
});

test("dynamic exercises move joints, while the plank remains a true isometric hold", () => {
  for (const guide of EXERCISE_GUIDES) {
    const start = exercisePose(guide.pattern, 0), end = exercisePose(guide.pattern, 1);
    if (guide.pattern === "plank") assert.deepEqual(end, start);
    else assert.notDeepEqual(end.limbs, start.limbs, guide.name);
  }
  const squatTop = exercisePose("squat", 0), squatBottom = exercisePose("squat", 1);
  assert.deepEqual(squatTop.feet, squatBottom.feet);
  assert.ok(squatBottom.hip[1] > squatTop.hip[1]);
  for (const row of ["barbell-row", "cable-row"] as const) {
    assert.deepEqual(exercisePose(row, 0).shoulder, exercisePose(row, 1).shoulder);
    assert.deepEqual(exercisePose(row, 0).hip, exercisePose(row, 1).hip);
  }
  assert.equal(findExerciseGuide("Leg Curl")?.pattern, "curl-leg");
  assert.match(findExerciseGuide("Leg Curl")?.variant ?? "", /Yüzüstü/);
});

test("animation cycle is continuous and reduced motion, hidden or closed guides never auto-play", () => {
  assert.equal(repetitionAmount(0), 0);
  assert.equal(repetitionAmount(.5), 1);
  assert.equal(repetitionAmount(1), 0);
  assert.equal(repetitionAmount(NaN), 0);
  assert.equal(canAnimateGuide(true, true, true, false), true);
  for (const [open, playing, visible, reduced] of [[false, true, true, false], [true, false, true, false], [true, true, false, false], [true, true, true, true]]) {
    assert.equal(canAnimateGuide(open, playing, visible, reduced), false);
  }
  for (const guide of EXERCISE_GUIDES) assert.deepEqual(exercisePose(guide.pattern, NaN), exercisePose(guide.pattern, 0));
});
