import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { searchUsda } from "@/lib/coaching/usda";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
  const { data: profile, error: roleError } = await db.from("profiles").select("role").eq("id", user.id).single();
  if (roleError || profile?.role !== "coach") return NextResponse.json({ error: "Yalnızca koçlar besin arayabilir." }, { status: 403 });
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 100) return NextResponse.json({ error: "2–100 karakterlik besin adı gir." }, { status: 400 });
  try {
    const foods = await searchUsda(query);
    return NextResponse.json({ foods }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("USDA search failed", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "USDA bağlantısı şu anda kullanılamıyor. API yapılandırmasını kontrol et." }, { status: 502 });
  }
}
