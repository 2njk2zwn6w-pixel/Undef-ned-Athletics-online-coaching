import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { EXERCISE_GUIDES, ORIGINAL_EXERCISE_GUIDES, findExerciseGuide, normalizeExerciseAlias } from "../lib/coaching/exercise-guides";
import { GET as getExerciseArt } from "../app/api/exercise-art/[id]/route";
import premiumManifest from "../public/exercises/premium/manifest.json";
import production from "../docs/premium-exercise-production.json";

function staticWebPSize(bytes: Buffer): { width: number; height: number } {
  assert.ok(bytes.length >= 30, "image must contain a WebP header and pixel data");
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", "image must use the RIFF container");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP", "image must be a real WebP file");
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, "WebP container must be complete");
  let size: { width: number; height: number } | undefined;
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const type = bytes.toString("ascii", offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    assert.ok(start + length <= bytes.length, `${type} chunk must be complete`);
    assert.ok(type !== "ANIM" && type !== "ANMF", "exercise guides must be static images");
    if (type === "VP8X") {
      assert.ok(length >= 10);
      assert.equal(bytes[start] & 2, 0, "animation flag must be disabled");
      size = { width: bytes.readUIntLE(start + 4, 3) + 1, height: bytes.readUIntLE(start + 7, 3) + 1 };
    } else if (type === "VP8 ") {
      assert.ok(length >= 10);
      assert.equal(bytes.toString("hex", start + 3, start + 6), "9d012a");
      size ??= { width: bytes.readUInt16LE(start + 6) & 0x3fff, height: bytes.readUInt16LE(start + 8) & 0x3fff };
    } else if (type === "VP8L") {
      assert.ok(length >= 5);
      assert.equal(bytes[start], 0x2f);
      const packed = bytes.readUInt32LE(start + 1);
      size ??= { width: (packed & 0x3fff) + 1, height: ((packed >>> 14) & 0x3fff) + 1 };
    }
    offset = start + length + (length % 2);
  }
  assert.ok(size, "WebP must contain image dimensions");
  return size;
}

test("all 173 library exercises resolve to their own distinct guide", () => {
  const names = ["Bench Press", "Incline Dumbbell Press", "Cable Fly", "Shoulder Press", "Lateral Raise", "Lat Pulldown", "Pull Up", "Barbell Row", "Seated Cable Row", "Squat", "Leg Press", "Romanian Deadlift", "Leg Extension", "Leg Curl", "Hip Thrust", "Calf Raise", "Biceps Curl", "Triceps Pushdown", "Plank"];
  assert.equal(ORIGINAL_EXERCISE_GUIDES.length, names.length);
  assert.equal(EXERCISE_GUIDES.length, 173);
  assert.equal(new Set(EXERCISE_GUIDES.map(guide => guide.id)).size, EXERCISE_GUIDES.length);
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
  for (const name of ["Seated Leg Curl","Dumbbell Bench Press","Front Squat","Incline Barbell Press","Hammer Curl"]) assert.ok(findExerciseGuide(name), name + " should have its own variation");
  for (const name of ["Unknown Row", "Bench", "", "Imaginary Machine Curl"]) {
    assert.equal(findExerciseGuide(name), undefined, `${name} must not receive a different exercise image`);
  }
});

test("every catalog image has its own local path and meaningful position metadata", () => {
  const paths = new Set<string>();
  for (const guide of EXERCISE_GUIDES) {
    const premium = premiumManifest.assets.find(asset => asset.id === guide.id);
    const expected = premium
      ? `/exercises/premium/${premium.file}`
      : guide.image.renderMode === "svg-diagram"
        ? `/api/exercise-art/${guide.id}`
        : `/exercises/3d/${guide.id}.webp`;
    assert.equal(guide.image.src, expected);
    assert.ok(!paths.has(guide.image.src), `${guide.name} must not reuse another movement's image path`);
    paths.add(guide.image.src);
    assert.ok(guide.image.alt.includes(guide.name), "image alt text must identify the movement");
    assert.equal(guide.positionLabels.length, 2);
    for (const label of guide.positionLabels) assert.ok(label.trim().length > 3, "position labels must describe the image");
    assert.ok(guide.equipment && guide.variant && guide.cues.length > 0);
  }
  assert.deepEqual(findExerciseGuide("Plank")?.positionLabels, ["Yan görünüm", "Ön çapraz görünüm"]);
  assert.match(findExerciseGuide("Plank")?.variant ?? "", /izometrik/);
  assert.match(findExerciseGuide("Leg Curl")?.variant ?? "", /Yüzüstü/);
});

test("all 19 static WebP assets exist and match their declared intrinsic dimensions", async t => {
  const imageHashes = new Set<string>();
  for (const guide of ORIGINAL_EXERCISE_GUIDES) {
    await t.test(guide.name, () => {
      const bytes = readFileSync(new URL(`../public${guide.image.src}`, import.meta.url));
      const actual = staticWebPSize(bytes);
      assert.deepEqual(actual, { width: guide.image.width, height: guide.image.height }, "intrinsic dimensions must match the shipped asset");
      assert.ok(actual.width >= 640 && actual.width <= 4096, "image width must be suitable for a clear web guide");
      assert.ok(actual.height >= 320 && actual.height <= 4096, "image height must be suitable for a clear web guide");
      const digest = createHash("sha256").update(bytes).digest("hex");
      assert.ok(!imageHashes.has(digest), `${guide.name} must not reuse another movement's pixels`);
      imageHashes.add(digest);
    });
  }
});

test("expanded exercise variations are unique and have valid diagrams", async () => {
 const newGuides=EXERCISE_GUIDES.filter(g=>g.image.renderMode==="svg-diagram");
 assert.equal(newGuides.length, 154 - EXERCISE_GUIDES.filter(g => !ORIGINAL_EXERCISE_GUIDES.includes(g) && g.image.renderMode !== "svg-diagram").length);
 for(const guide of newGuides){
   const response = await getExerciseArt(new Request(`https://example.test${guide.image.src}`), { params: Promise.resolve({ id: guide.id }) });
   assert.equal(response.status, 200);
   assert.match(response.headers.get("content-type") ?? "", /^image\/svg\+xml/);
   const svg = await response.text();
   assert.match(svg, /^<svg /);
   assert.match(svg, /<\/svg>$/);
   assert.ok(svg.includes(guide.name.replace(/&/g, "&amp;").replace(/\x27/g, "&apos;")), "diagram should contain its exercise name");
   assert.ok(guide.positionLabels.length===2);
   assert.ok(guide.cues.length>=3);
 }
});


test("every added premium WebP asset is valid, local and unique", () => {
 const newPremium=EXERCISE_GUIDES.filter(g => !ORIGINAL_EXERCISE_GUIDES.includes(g) && g.image.renderMode !== "svg-diagram");
 const imageHashes=new Set<string>();
 for(const guide of newPremium){
   const bytes=readFileSync(new URL(`../public${guide.image.src}`,import.meta.url));
   assert.deepEqual(staticWebPSize(bytes),{width:guide.image.width,height:guide.image.height});
   const hash=createHash("sha256").update(bytes).digest("hex");
   assert.ok(!imageHashes.has(hash),guide.name+" must have an original distinct image");
   imageHashes.add(hash);
 }
});

test("the premium manifest and production tracker agree with the shipped WebPs", () => {
  assert.equal(production.exercises.length, EXERCISE_GUIDES.length);
  assert.deepEqual(new Set(production.exercises.map(row => row.id)), new Set(EXERCISE_GUIDES.map(guide => guide.id)));
  const completed = production.exercises.filter(row => row.status === "completed");
  assert.deepEqual(completed.map(row => row.id), premiumManifest.assets.map(asset => asset.id));
  const hashes = new Set<string>();
  for (const asset of premiumManifest.assets) {
    const row = completed.find(exercise => exercise.id === asset.id);
    assert.ok(row);
    assert.equal(asset.file, `${row.category}/${asset.id}.webp`);
    const guide = EXERCISE_GUIDES.find(exercise => exercise.id === asset.id);
    assert.deepEqual(guide?.positionLabels, asset.positionLabels);
    assert.equal(guide?.image.renderMode, undefined);
    const file = readFileSync(new URL(`../public/exercises/premium/${asset.file}`, import.meta.url));
    assert.equal(file.length, asset.bytes);
    assert.deepEqual(staticWebPSize(file), { width: 1774, height: 887 });
    const hash = createHash("sha256").update(file).digest("hex");
    assert.equal(hash, asset.sha256);
    assert.ok(!hashes.has(hash), asset.id + " reuses another premium image");
    hashes.add(hash);
  }
});
