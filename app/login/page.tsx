"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { explainAuthError } from "@/lib/coaching/auth-errors";
import { assessPassword } from "@/lib/coaching/password-security";
import "./auth-cinematic.css";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<"athlete" | "coach">("athlete");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const redirecting = useRef(false);
  const [message, setMessage] = useState("");
  const [resending, setResending] = useState(false);
  const [confirmationPending, setConfirmationPending] = useState(false);
  const [afterAuth, setAfterAuth] = useState("/dashboard");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") setMode("signup");
    if (params.get("role") === "coach") setRole("coach");
    const next = params.get("next") ?? "";
    if (/^\/(?:join|join-coach)\?token=[a-f0-9]{48}$/.test(next)) setAfterAuth(next);
    if (next === "/account-deletion") setAfterAuth(next);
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
    if (submitting.current || redirecting.current) return;
    submitting.current = true;
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        redirecting.current = true;
        setMessage("Giriş başarılı. Panelin açılıyor…");
        // A document navigation makes the SSR dashboard read the newly issued auth cookies.
        window.location.assign(afterAuth);
      } else {
        const assessment = assessPassword(password);
        if (!assessment.valid) { setMessage(assessment.message); return; }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        setConfirmationPending(!data.session);
        setMessage(data.session ? "Hesabın oluşturuldu. Paneline yönlendiriliyorsun." : "Kayıt isteği alındı. Doğrulama e-postası gelmezse Spam klasörünü kontrol et veya yeniden gönder düğmesini kullan.");
        if (data.session) {
          redirecting.current = true;
          window.location.assign(afterAuth);
        }
      }
    } catch (error) {
      setMessage(explainAuthError(error instanceof Error ? error : null));
    } finally {
      submitting.current = false;
      if (!redirecting.current) setBusy(false);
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

  const signup = mode === "signup";
  const coach = role === "coach" && !signup;
  const heading = signup ? "Gücüne güç kat." : coach ? "Liderliğe devam et." : "Sınırlarını aşmaya devam.";
  const caption = signup ? "YOLCULUĞUN BURADA BAŞLIYOR" : coach ? "COACH COMMAND CENTER" : "ATHLETE PERFORMANCE HUB";

  return <main className="cinematic-auth">
    <div className="cinematic-auth__photo" aria-hidden="true" />
    <div className="cinematic-auth__vignette" aria-hidden="true" />
    <div className="cinematic-auth__beam" aria-hidden="true" />
    <Link className="cinematic-auth__back" href="/">← Ana sayfaya dön</Link>
    <section className="cinematic-auth__layout" aria-label="Undefined Athletics hesap işlemleri">
      <div className="cinematic-auth__story">
        <div className="cinematic-auth__symbol" aria-hidden="true">◢◤</div>
        <div className="cinematic-auth__brand">UNDEFINED<span>.</span></div>
        <div className="cinematic-auth__caption">ATHLETICS · ONLINE COACHING</div>
        <p className="cinematic-auth__statement">NO LIMITS.<br /><span>JUST PROGRESS.</span></p>
        <div className="cinematic-auth__rule" />
        <p className="cinematic-auth__story-note">Daha güçlü bir sen için. Her tekrar, her adım, her gün.</p>
      </div>
      <div className="cinematic-auth__panel">
        <div className="cinematic-auth__panel-top"><span className="cinematic-auth__pulse" /> {caption}</div>
        <div className="cinematic-auth__switch" aria-label="Giriş türünü seç">
          <Link aria-current={!signup && !coach ? "page" : undefined} className={!signup && !coach ? "selected" : ""} href="/login?role=athlete" onClick={() => { setRole("athlete"); setMode("login"); setMessage(""); setConfirmationPending(false); }}>Sporcu</Link>
          <Link aria-current={!signup && coach ? "page" : undefined} className={!signup && coach ? "selected" : ""} href="/login?role=coach" onClick={() => { setRole("coach"); setMode("login"); setMessage(""); setConfirmationPending(false); }}>Koç</Link>
          <Link aria-current={signup ? "page" : undefined} className={signup ? "selected" : ""} href="/login?mode=signup" onClick={() => { setMode("signup"); setRole("athlete"); setMessage(""); setConfirmationPending(false); }}>Kayıt Ol</Link>
        </div>
        <div className="cinematic-auth__eyebrow">UNDEFINED / {signup ? "NEW ACCOUNT" : coach ? "COACH LOGIN" : "ATHLETE LOGIN"}</div>
        <h1>{heading}</h1>
        <p className="cinematic-auth__sub">{signup ? "Sporcu hesabını oluştur ve yeni seviyene adım at. Koç yetkisi yönetici tarafından tanımlanır." : coach ? "Koç hesabınla güvenle giriş yap, sporcularını ve planlarını yönet." : "Sporcu hesabınla giriş yap, antrenmanına kaldığın yerden devam et."}</p>
        {signup && <p className="cinematic-auth__sub">Güçlü şifre: en az 12 karakter, büyük/küçük harf, rakam ve özel karakter.</p>}
        <form onSubmit={submit} className="cinematic-auth__form">
          <label htmlFor="auth-email">E-POSTA ADRESİN</label>
          <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="ornek@email.com" />
          <div className="cinematic-auth__field-row"><label htmlFor="auth-password">ŞİFREN</label>{!signup && <Link href="/forgot-password">Şifremi unuttum</Link>}</div>
          <div className="cinematic-auth__password">
            <input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 12 : 8} required value={password} onChange={e => setPassword(e.target.value)} placeholder={signup ? "12+ karakter · büyük/küçük harf, rakam, sembol" : "Şifreni gir"} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}>{showPassword ? "Gizle" : "Göster"}</button>
          </div>
          <button className="cinematic-auth__submit" disabled={busy} aria-busy={busy}>{busy ? (redirecting.current ? "PANELİN AÇILIYOR…" : signup ? "HESAP OLUŞTURULUYOR…" : "GİRİŞ YAPILIYOR…") : signup ? "HESABIMI OLUŞTUR  ↗" : coach ? "KOÇ PANELİNE GİR  ↗" : "SPORCU PANELİNE GİR  ↗"}</button>
        </form>
        {message && <p className="cinematic-auth__message" role="status" aria-live="polite">{message}</p>}
        {confirmationPending && <button type="button" className="cinematic-auth__link-button" disabled={resending || busy} onClick={resendConfirmation}>{resending ? "Gönderiliyor..." : "Doğrulama e-postasını tekrar gönder"}</button>}
        <div className="cinematic-auth__bottom">{signup ? "Zaten bir hesabın var mı?" : "Henüz bir hesabın yok mu?"} <button type="button" onClick={() => { setMode(signup ? "login" : "signup"); setRole("athlete"); setMessage(""); setConfirmationPending(false); }}>{signup ? "Giriş yap" : "Hesap oluştur"}</button></div>
        <p className="cinematic-auth__security">◈ SECURE ACCESS · UNDEFINED ATHLETICS</p>
      </div>
    </section>
  </main>;
}
