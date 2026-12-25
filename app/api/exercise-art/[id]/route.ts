// Retired legacy diagram endpoint. The staging library serves only Talktofit v2.
export const dynamic = "force-dynamic";
export const revalidate = 0;
export async function GET() {
  return new Response("Not found", { status: 404 });
}
