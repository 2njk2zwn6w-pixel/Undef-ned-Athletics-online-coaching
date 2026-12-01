export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json({ status: "ok", version: "2.0.0", release: "workspace-v2" }, { headers: { "Cache-Control": "no-store" } });
}
