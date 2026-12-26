"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {useWebLanguage,WebLanguageSwitch} from "@/lib/coaching/web-language";
import { createClient } from "@/utils/supabase/client";
import { explainAuthError } from "@/lib/coaching/auth-errors";

export default function ForgotPasswordPage() {
  const {language,t}=useWebLanguage();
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
      setMessage(t("Bu adres sistemde kayıtlıysa şifre sıfırlama bağlantısı gönderilir. Gelen kutunu ve Spam klasörünü kontrol et.","If the address is registered, a password reset link will be sent. Check your inbox and spam folder."));
    } catch (error) {
      setMessage(language==="en"?"We could not complete the request. Check the details and try again.":explainAuthError(error instanceof Error ? error : null));
    } finally {
      setBusy(false);
    }
  }

  return <main lang={language} className="auth-shell">
    <Link className="back-link" href="/login">{t("← Giriş ekranına dön","← Back to sign in")}</Link>
    <section className="auth-card"><WebLanguageSwitch/>
      <div className="brand">UNDEFINED<span>.</span></div>
      <div className="eyebrow">ATHLETICS · ACCOUNT RECOVERY</div>
      <h1>{t("Şifreni sıfırla.","Reset your password.")}</h1>
      <p className="sub">{t("Hesabınla ilişkili e-posta adresini yaz. Güvenli sıfırlama bağlantısını göndereceğiz.","Enter the email associated with your account. We will send a secure reset link.")}</p>
      <form onSubmit={submit} className="auth-form">
        <label>{t("E-posta","Email")}<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder={t("ornek@email.com","example@email.com")}/></label>
        <button className="primary-btn" type="submit" disabled={busy}>{busy?t("İşleniyor…","Processing…"):t("Sıfırlama bağlantısı gönder","Send reset link")}</button>
      </form>
      {message&&<p className="form-message" role="status">{message}</p>}
    </section>
  </main>;
}

