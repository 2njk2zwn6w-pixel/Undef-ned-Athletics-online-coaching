"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { explainAuthError } from "@/lib/coaching/auth-errors";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      if (error) throw error;
      // Deliberately do not disclose whether an account exists for this address.
      setMessage("Bu adres sistemde kayıtlıysa şifre sıfırlama bağlantısı gönderilir. Gelen kutunu ve Spam klasörünü kontrol et.");
    } catch (error) {
      setMessage(explainAuthError(error instanceof Error ? error : null));
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-shell">
    <Link className="back-link" href="/login">← Giriş ekranına dön</Link>
    <section className="auth-card">
      <div className="brand">UNDEFINED<span>.</span></div>
      <div className="eyebrow">ATHLETICS · ACCOUNT RECOVERY</div>
      <h1>Şifreni sıfırla.</h1>
      <p className="sub">Hesabınla ilişkili e-posta adresini yaz. Güvenli sıfırlama bağlantısını göndereceğiz.</p>
      <form onSubmit={submit} className="auth-form">
        <label>E-posta<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="ornek@email.com"/></label>
        <button className="primary-btn" type="submit" disabled={busy}>{busy?"İşleniyor…":"Sıfırlama bağlantısı gönder"}</button>
      </form>
      {message&&<p className="form-message" role="status">{message}</p>}
    </section>
  </main>;
}
