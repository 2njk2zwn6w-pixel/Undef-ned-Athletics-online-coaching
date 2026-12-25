import type { NextConfig } from "next";

// Fail closed when the staging build would point browsers to the live athlete database.
// This compares the public Supabase project URL; no service-role key is accessed or logged.
const stagingProject = "jashoktbjmrfjxgpuooz";
if (process.env.RAILWAY_ENVIRONMENT_NAME === "staging") {
  const actual = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (actual !== `https://${stagingProject}.supabase.co`) {
    throw new Error(
      "STAGING_SUPABASE_MISMATCH: staging cannot deploy without its isolated Supabase URL."
    );
  }
}

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: '/exercises/talktofit-v2/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] }];
  },
};
export default nextConfig;
