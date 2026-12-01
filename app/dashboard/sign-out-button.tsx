"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
export default function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setBusy(true); setError("");
    try {
      const { error } = await createClient().auth.signOut();
      if (error) throw error;
      router.replace("/login"); router.refresh();
    } catch { setError("Çıkış yapılamadı. Tekrar dene."); setBusy(false); }
  }
  return <div><button className="lang" onClick={signOut} disabled={busy}>{busy ? "Çıkılıyor…" : "Çıkış yap"}</button>{error && <p className="form-message error" role="alert">{error}</p>}</div>;
}
