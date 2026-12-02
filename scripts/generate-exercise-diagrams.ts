/** Generates standalone SVG files for all 154 additional exercise variants.
 * Run before Next.js dev/build/test so /public contains files that can be served
 * without a database, remote image host, or per-request drawing endpoint.
 */
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { EXTRA_MOVEMENTS } from "../lib/coaching/exercise-catalog-extra";
import { renderExerciseSvg } from "../lib/coaching/exercise-svg";

async function main() {
const outputDir = resolve(process.cwd(), "public", "exercises", "diagrams");
if (EXTRA_MOVEMENTS.length !== 154) throw new Error(`Expected 154 new exercises, found ${EXTRA_MOVEMENTS.length}`);
const paths = new Set<string>();
await mkdir(outputDir, { recursive: true });
for (const movement of EXTRA_MOVEMENTS) {
  if (!/^[a-z0-9-]+$/.test(movement.id)) throw new Error(`Unsafe asset ID: ${movement.id}`);
  const filename = movement.id + ".svg";
  if (paths.has(filename)) throw new Error(`Duplicate SVG path: ${filename}`);
  paths.add(filename);
  const svg = renderExerciseSvg(movement.name, movement.category, movement.motion);
  if (!svg.startsWith("<svg ") || !svg.endsWith("</svg>") || svg.length < 900) throw new Error(`Invalid generated SVG: ${movement.name}`);
  await writeFile(join(outputDir, filename), svg, "utf8");
}
const present = new Set(await readdir(outputDir));
for (const filename of paths) if (!present.has(filename)) throw new Error(`Missing SVG: ${filename}`);
console.log(`Generated ${paths.size} standalone exercise SVGs into public/exercises/diagrams`);

}

void main().catch(error => { console.error(error); process.exitCode = 1; });
