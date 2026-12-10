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

    // No service_role key or user data is needed: RLS permits an empty anon result.
    // This checks the REST gateway and actual database query execution.
    const { error } = await db.from("profiles").select("id").limit(1);
    if (error) throw error;

    return Response.json(
      { status: "ok", version: "3.0.0", release: "visual-library-v3", checks: { database: "ok" } },
      { headers },
    );
  } catch (error) {
    console.error("Health readiness check failed", error instanceof Error ? error.message : "unknown");
    // Do not leak database connection strings, SQL details or API keys.
    return Response.json(
      { status: "degraded", version: "3.0.0", checks: { database: "unavailable" } },
      { status: 503, headers },
    );
  }
}
