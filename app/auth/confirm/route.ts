import { authRedirect } from "@/lib/coaching/auth-redirect";
import { createClient } from "@/utils/supabase/server";

/**
 * Used by the Supabase "Confirm signup" email template:
 * {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
 * Do not accept arbitrary redirect URLs from query parameters.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");

  if (!tokenHash || !["email", "signup", "recovery"].includes(type ?? "")) {
    return authRedirect("/login?confirmation=invalid");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: type as "email" | "signup" | "recovery",
  });

  if (error) {
    return authRedirect("/login?confirmation=failed");
  }

  return authRedirect(type === "recovery" ? "/reset-password" : "/dashboard");
}
