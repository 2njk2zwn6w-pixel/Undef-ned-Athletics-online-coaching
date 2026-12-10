import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/utils/supabase/env";

export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET() {
  try {
    const { url, key } = getSupabasePublicConfig();
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            cache: "no-store",
            signal: AbortSignal.timeout(5000),
          }),
      },
    });

    // Narrow, anonymous, read-only SQL ping. Never expose user tables or privileged keys.
    const { data, error } = await db.rpc("ua_health_ping");
    if (error || data !== 1) throw error ?? new Error("Database readiness check failed");

    return Response.json(
      { status: "ok", version: "3.0.0", release: "visual-library-v3", checks: { database: "ok" } },
      { headers },
    );
  } catch (error) {
    console.error("Health readiness check failed", error instanceof Error ? error.message : "unknown");
    return Response.json(
      { status: "degraded", version: "3.0.0", checks: { database: "unavailable" } },
      { status: 503, headers },
    );
  }
}
