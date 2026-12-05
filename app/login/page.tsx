"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { explainAuthError } from "@/lib/coaching/auth-errors";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [resending, setResending] = useState(false);
  const [confirmationPending, setConfirmationPending] = useState(false);
  const [afterAuth, setAfterAuth] = useState("/dashboard");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") setMode("signup");
    const next = params.get("next") ?? "";
    if (/^\/join\?token=[a-f0-9]{48}$/.test(next)) setAfterAuth(next);
    const status = new URLSearchParams(window.location.search).get("confirmation");
    if (status === "failed" || status === "invalid") setConfirmationPending(true);
    if (status === "failed") setMessage("Doğrulama bağlantısı geçersiz veya süresi dolmuş olabilir. E-postanı girip yeni bağlantı iste.");
    if (status === "invalid") setMessage("Doğrulama bağlantısı eksik. E-postanı girip yeni bağlantı iste.");
    const recovery = new URLSearchParams(window.location.search).get("recovery");
    if (recovery === "failed") setMessage("Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş. Yeni bağlantı iste.");
    if (recovery === "updated") setMessage("Şifren güncellendi. Şimdi yeni şifrenle giriş yapabilirsin.");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(afterAuth);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        setConfirmationPending(!data.session);
        setMessage(data.session ? "Hesabın oluşturuldu. Paneline yönlendiriliyorsun." : "Kayıt isteği alındı. Doğrulama e-postası gelmezse Spam klasörünü kontrol et veya yeniden gönder düğmesini kullan.");
        if (data.session) {
          router.replace(afterAuth);
          router.refresh();
        }
      }
    } catch (error) {
      setMessage(explainAuthError(error instanceof Error ? error : null));
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    if (!email.trim()) {
      setMessage("Önce e-posta adresini yaz.");
      return;
    }
    setResending(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      setConfirmationPending(true);
      setMessage("Doğrulama e-postası gönderim isteği kabul edildi. E-posta ulaşmazsa Spam klasörünü kontrol et; teslimat sorunu devam ederse yöneticiden SMTP ayarlarını kontrol etmesini iste.");
    } catch (error) {
      setMessage(explainAuthError(error instanceof Error ? error : null));
    } finally {
      setResending(false);
    }
  }

  return <main className="auth-shell">
    <Link className="back-link" href="/">← Ana sayfa</Link>
    <section className="auth-card">
      <div className="brand">UNDEFINED<span>.</span></div>
      <div className="eyebrow">ATHLETICS · ONLINE COACHING</div>
      <div className="kicker auth-kicker">YOUR WORK STARTS HERE</div>
      <h1>{mode === "login" ? "Tekrar hoş geldin." : "Aramıza katıl."}</h1>
      <p className="sub">{mode === "login" ? "Koç veya sporcu hesabınla giriş yap." : "Sporcu hesabını oluştur. Koç rolü yönetici tarafından tanımlanır."}</p>
      <form onSubmit={submit} className="auth-form">
        <label>E-posta<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="ornek@email.com" /></label>
        <label>Şifre<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} placeholder="En az 8 karakter" /></label>
        <button className="primary-btn" disabled={busy}>{busy ? "İşleniyor..." : mode === "login" ? "Giriş yap" : "Hesap oluştur"}</button>
      </form>
      {mode === "login" && <Link className="text-btn" href="/forgot-password">Şifremi unuttum</Link>}
      {message && <p className="form-message" role="status">{message}</p>}
      {confirmationPending && <button type="button" className="text-btn" disabled={resending || busy} onClick={resendConfirmation}>
        {resending ? "Gönderiliyor..." : "Doğrulama e-postasını tekrar gönder"}
      </button>}
      <button className="text-btn" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); setConfirmationPending(false); }}>
        {mode === "login" ? "İlk kez mi buradasın? Hesap oluştur" : "Zaten hesabın var mı? Giriş yap"}
      </button>
    </section>
  </main>;
}
