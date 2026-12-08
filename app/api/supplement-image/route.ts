import { NextResponse } from "next/server";

export const revalidate = 86400;

const ORIGINS: Record<string, string> = {
  drsupplement: "https://drsupplement.com.tr",
  detoksfit: "https://detoksfit.com",
};
const IMAGE_HOSTS = new Set([
  "cdn.myikas.com", "drsupplement.com.tr", "www.drsupplement.com.tr",
  "cdn.shopify.com", "detoksfit.com", "www.detoksfit.com",
]);

function safeImageUrl(input: string, origin: string): string | null {
  try {
    const url = new URL(input.replace(/&amp;/g, "&"), origin);
    return url.protocol === "https:" && IMAGE_HOSTS.has(url.hostname) ? url.toString() : null;
  } catch { return null; }
}

function metadata(html: string, property: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const attrs = Object.fromEntries(
      [...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
        .map(m => [m[1].toLowerCase(), m[2] ?? m[3] ?? ""])
    );
    if (attrs.property === property || attrs.name === property) return attrs.content || null;
  }
  return null;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const store = params.get("store") === "detoksfit" ? "detoksfit" : "drsupplement";
  const origin = ORIGINS[store];
  const slug = params.get("slug") || "";
  const valid = store === "detoksfit"
    ? /^\/products\/[a-z0-9-]{3,120}$/.test(slug)
    : /^\/[a-z0-9-]{3,120}$/.test(slug);
  if (!valid) return NextResponse.json({ image: null }, { status: 400 });

  try {
    const response = await fetch(origin + slug, {
      next: { revalidate: 86400 },
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html"))
      return NextResponse.json({ image: null });
    const finalUrl = new URL(response.url);
    if (!new Set([new URL(origin).hostname, "www." + new URL(origin).hostname]).has(finalUrl.hostname))
      return NextResponse.json({ image: null });
    const html = (await response.text()).slice(0, 1200000);
    const image = safeImageUrl(
      metadata(html, "og:image") || metadata(html, "twitter:image") || "",
      origin
    );
    return NextResponse.json({ image }, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    });
  } catch { return NextResponse.json({ image: null }); }
}
