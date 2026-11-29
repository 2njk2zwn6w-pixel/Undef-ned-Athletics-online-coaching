export type SupabasePublicConfig = { url: string; key: string };

function cleanEnvValue(value: string | undefined): string {
  if (!value) return "";
  let cleaned = value.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned.replace(/\/+$/, "");
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
  const url = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = cleanEnvValue(
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (!url || !key) {
    throw new Error(
      "Supabase ayarları eksik. NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY değişkenlerini kontrol edin."
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      "Supabase URL geçersiz. Adres https://<proje-ref>.supabase.co biçiminde olmalıdır."
    );
  }

  if (
    (parsed.protocol !== "https:" && parsed.protocol !== "http:") ||
    !parsed.hostname
  ) {
    throw new Error(
      "Supabase URL geçersiz. Adres http:// veya https:// ile başlamalıdır."
    );
  }

  return { url: parsed.toString().replace(/\/+$/, ""), key };
}
