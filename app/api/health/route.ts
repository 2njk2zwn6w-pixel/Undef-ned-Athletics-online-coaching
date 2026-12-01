export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json({ status: "ok", version: "2.1.0", release: "premium-workspace-v2" }, { headers: { "Cache-Control": "no-store" } });
}
