import { findExtraMovement } from "@/lib/coaching/exercise-catalog-extra";
import { renderExerciseSvg } from "@/lib/coaching/exercise-svg";
export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Backwards-compatible dynamic endpoint; shipped UI uses prebuilt static SVGs. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9-]{3,90}$/.test(id)) return new Response("Not found", { status: 404 });
  const movement = findExtraMovement(id);
  if (!movement) return new Response("Not found", { status: 404 });
  return new Response(renderExerciseSvg(movement.name, movement.category, movement.motion), {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
