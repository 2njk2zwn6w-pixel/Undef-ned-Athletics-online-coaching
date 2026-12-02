import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const recovery = url.searchParams.get("next") === "/reset-password";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(recovery ? "/reset-password" : "/dashboard", url.origin));
    }
  }

  return NextResponse.redirect(new URL(recovery ? "/login?recovery=failed" : "/login?confirmation=failed", url.origin));
}
