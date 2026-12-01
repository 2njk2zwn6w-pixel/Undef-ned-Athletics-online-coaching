export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json({ status: "ok", version: "3.0.0", release: "visual-library-v3" }, { headers: { "Cache-Control": "no-store" } });
}
