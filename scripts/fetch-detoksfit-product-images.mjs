import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const products = [
  ["vegetable-mix", "vegetable-mix"],
  ["d-green-bitkisel-efervesan", "d-green"],
  ["detoksfit-saset", "detoksfit-saset"],
  ["detoksfit-tablet", "detoksfit-tablet"],
];
const targetDir = join(process.cwd(), "public", "supplements");
await mkdir(targetDir, { recursive: true });

for (const [slug, file] of products) {
  try {
    const response = await fetch(`https://detoksfit.com/products/${slug}.js`, {
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; UndefinedAthleticsProductCatalog/1.0)" },
    });
    if (!response.ok) throw new Error(`Product API returned ${response.status}`);
    const product = await response.json();
    const raw = product.featured_image || product.images?.[0];
    if (!raw) throw new Error("Product has no image");
    const imageUrl = new URL(raw.startsWith("//") ? "https:" + raw : raw);
    if (!["cdn.shopify.com", "detoksfit.com", "www.detoksfit.com"].includes(imageUrl.hostname))
      throw new Error("Unexpected image host");
    imageUrl.searchParams.set("width", "900");
    imageUrl.searchParams.set("format", "jpg");
    const image = await fetch(imageUrl, {
      signal: AbortSignal.timeout(20000),
      headers: { "Accept": "image/jpeg" },
    });
    if (!image.ok) throw new Error(`Image returned ${image.status}`);
    const bytes = Buffer.from(await image.arrayBuffer());
    if (bytes.length < 1000 || bytes.length > 5000000 || bytes[0] !== 0xff || bytes[1] !== 0xd8)
      throw new Error("Downloaded image is not a valid JPEG");
    await writeFile(join(targetDir, file + ".jpg"), bytes);
    console.log(`Saved ${file}.jpg (${bytes.length} bytes)`);
  } catch (error) {
    console.warn(`Cannot fetch official image for ${slug}:`, error.message);
  }
}
