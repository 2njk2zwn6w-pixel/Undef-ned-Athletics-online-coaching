"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import {useWebLanguage,WebLanguageSwitch} from "@/lib/coaching/web-language";
import { createClient } from "@/utils/supabase/client";
import { explainAuthError } from "@/lib/coaching/auth-errors";
import { assessPassword } from "@/lib/coaching/password-security";
import "./auth-cinematic.css";

export default function LoginPage() {
  const {language,t}=useWebLanguage();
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
    if (status === "failed") setMessage(t("Doğrulama bağlantısı geçersiz veya süresi dolmuş olabilir. E-postanı girip yeni bağlantı iste.","Your verification link may be invalid or expired. Enter your email to request a new link."));
    if (status === "invalid") setMessage(t("Doğrulama bağlantısı eksik. E-postanı girip yeni bağlantı iste.","The verification link is incomplete. Enter your email to request a new link."));
    const recovery = new URLSearchParams(window.location.search).get("recovery");
    if (recovery === "failed") setMessage(t("Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş. Yeni bağlantı iste.","Password reset link is invalid or expired. Request a new one."));
    if (recovery === "updated") setMessage(t("Şifren güncellendi. Şimdi yeni şifrenle giriş yapabilirsin.","Your password was updated. You can sign in with your new password."));
  }, [language]);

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
        setMessage(t("Giriş başarılı. Panelin açılıyor…","Signed in. Opening your dashboard…"));
        // A document navigation makes the SSR dashboard read the newly issued auth cookies.
        window.location.assign(afterAuth);
      } else {
        const assessment = assessPassword(password);
        if (!assessment.valid) { setMessage(language==="en"?"Use at least 12 characters with upper and lower case letters, a number and a symbol.":assessment.message); return; }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        setConfirmationPending(!data.session);
        setMessage(data.session ? t("Hesabın oluşturuldu. Paneline yönlendiriliyorsun.","Account created. Redirecting to your dashboard.") : t("Kayıt isteği alındı. Doğrulama e-postası gelmezse Spam klasörünü kontrol et veya yeniden gönder düğmesini kullan.","Registration received. If the verification email does not arrive, check spam or request another email."));
        if (data.session) {
          redirecting.current = true;
          window.location.assign(afterAuth);
        }
      }
    } catch (error) {
      setMessage(language==="en"?"We could not complete the request. Check the details and try again.":explainAuthError(error instanceof Error ? error : null));
    } finally {
      submitting.current = false;
      if (!redirecting.current) setBusy(false);
    }
  }

  async function resendConfirmation() {
    if (!email.trim()) {
      setMessage(t("Önce e-posta adresini yaz.","Enter your email address first."));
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
      setMessage(t("Doğrulama e-postası gönderim isteği kabul edildi. E-posta ulaşmazsa Spam klasörünü kontrol et; teslimat sorunu devam ederse yöneticiden SMTP ayarlarını kontrol etmesini iste.","Verification email request accepted. Check your spam folder; if delivery fails, ask the administrator to check email settings."));
    } catch (error) {
      setMessage(language==="en"?"We could not complete the request. Check the details and try again.":explainAuthError(error instanceof Error ? error : null));
    } finally {
      setResending(false);
    }
  }

  const signup = mode === "signup";
  const coach = role === "coach" && !signup;
  const heading = signup ? t("Gücüne güç kat.","Build your strength.") : coach ? t("Liderliğe devam et.","Keep leading.") : t("Sınırlarını aşmaya devam.","Keep pushing your limits.");
  const caption = signup ? t("YOLCULUĞUN BURADA BAŞLIYOR","YOUR JOURNEY STARTS HERE") : coach ? "COACH COMMAND CENTER" : "ATHLETE PERFORMANCE HUB";

  return <main lang={language} className="cinematic-auth">
    <div className="cinematic-auth__photo" aria-hidden="true" />
    <div className="cinematic-auth__vignette" aria-hidden="true" />
    <div className="cinematic-auth__beam" aria-hidden="true" />
    <Link className="cinematic-auth__back" href="/">{t("← Ana sayfaya dön","← Back to home")}</Link>
    <section className="cinematic-auth__layout" aria-label={t("Undefined Athletics hesap işlemleri","Undefined Athletics account access")}>
      <div className="cinematic-auth__story">
        <div className="cinematic-auth__symbol" aria-hidden="true">◢◤</div>
        <div className="cinematic-auth__brand">UNDEFINED<span>.</span></div>
        <div className="cinematic-auth__caption">ATHLETICS · ONLINE COACHING</div>
        <p className="cinematic-auth__statement">NO LIMITS.<br /><span>JUST PROGRESS.</span></p>
        <div className="cinematic-auth__rule" />
        <p className="cinematic-auth__story-note">{t("Daha güçlü bir sen için. Her tekrar, her adım, her gün.","For a stronger you. Every rep, every step, every day.")}</p>
      </div>
      <div className="cinematic-auth__panel"><WebLanguageSwitch/>
        <div className="cinematic-auth__panel-top"><span className="cinematic-auth__pulse" /> {caption}</div>
        <div className="cinematic-auth__switch" aria-label={t("Giriş türünü seç","Select sign-in type")}>
          <Link aria-current={!signup && !coach ? "page" : undefined} className={!signup && !coach ? "selected" : ""} href="/login?role=athlete" onClick={() => { setRole("athlete"); setMode("login"); setMessage(""); setConfirmationPending(false); }}>{t("Sporcu","Athlete")}</Link>
          <Link aria-current={!signup && coach ? "page" : undefined} className={!signup && coach ? "selected" : ""} href="/login?role=coach" onClick={() => { setRole("coach"); setMode("login"); setMessage(""); setConfirmationPending(false); }}>{t("Koç","Coach")}</Link>
          <Link aria-current={signup ? "page" : undefined} className={signup ? "selected" : ""} href="/login?mode=signup" onClick={() => { setMode("signup"); setRole("athlete"); setMessage(""); setConfirmationPending(false); }}>{t("Kayıt Ol","Sign up")}</Link>
        </div>
        <div className="cinematic-auth__eyebrow">UNDEFINED / {signup ? "NEW ACCOUNT" : coach ? "COACH LOGIN" : "ATHLETE LOGIN"}</div>
        <h1>{heading}</h1>
        <p className="cinematic-auth__sub">{signup ? t("Sporcu hesabını oluştur ve yeni seviyene adım at. Koç yetkisi yönetici tarafından tanımlanır.","Create an athlete account and take the next step. Coach access is assigned by an administrator.") : coach ? t("Koç hesabınla güvenle giriş yap, sporcularını ve planlarını yönet.","Sign in securely to manage your athletes and plans.") : t("Sporcu hesabınla giriş yap, antrenmanına kaldığın yerden devam et.","Sign in to continue your training.")}</p>
        {signup && <p className="cinematic-auth__sub">{t("Güçlü şifre: en az 12 karakter, büyük/küçük harf, rakam ve özel karakter.","Strong password: at least 12 characters, upper and lower case letters, a number and a symbol.")}</p>}
        <form onSubmit={submit} className="cinematic-auth__form">
          <label htmlFor="auth-email">{t("E-POSTA ADRESİN","EMAIL ADDRESS")}</label>
          <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder={t("ornek@email.com","example@email.com")} />
          <div className="cinematic-auth__field-row"><label htmlFor="auth-password">{t("ŞİFREN","PASSWORD")}</label>{!signup && <Link href="/forgot-password">{t("Şifremi unuttum","Forgot password")}</Link>}</div>
          <div className="cinematic-auth__password">
            <input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 12 : 8} required value={password} onChange={e => setPassword(e.target.value)} placeholder={signup ? t("12+ karakter · büyük/küçük harf, rakam, sembol","12+ characters · upper/lowercase, number, symbol") : t("Şifreni gir","Enter password")} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? t("Şifreyi gizle","Hide password") : t("Şifreyi göster","Show password")}>{showPassword ? t("Gizle","Hide") : t("Göster","Show")}</button>
          </div>
          <button className="cinematic-auth__submit" disabled={busy} aria-busy={busy}>{busy ? (redirecting.current ? t("PANELİN AÇILIYOR…","OPENING DASHBOARD…") : signup ? t("HESAP OLUŞTURULUYOR…","CREATING ACCOUNT…") : t("GİRİŞ YAPILIYOR…","SIGNING IN…")) : signup ? t("HESABIMI OLUŞTUR  ↗","CREATE MY ACCOUNT  ↗") : coach ? t("KOÇ PANELİNE GİR  ↗","OPEN COACH DASHBOARD  ↗") : t("SPORCU PANELİNE GİR  ↗","OPEN ATHLETE DASHBOARD  ↗")}</button>
        </form>
        {message && <p className="cinematic-auth__message" role="status" aria-live="polite">{message}</p>}
        {confirmationPending && <button type="button" className="cinematic-auth__link-button" disabled={resending || busy} onClick={resendConfirmation}>{resending ? t("Gönderiliyor...","Sending...") : t("Doğrulama e-postasını tekrar gönder","Resend verification email")}</button>}
        <div className="cinematic-auth__bottom">{signup ? t("Zaten bir hesabın var mı?","Already have an account?") : t("Henüz bir hesabın yok mu?","Do not have an account yet?")} <button type="button" onClick={() => { setMode(signup ? "login" : "signup"); setRole("athlete"); setMessage(""); setConfirmationPending(false); }}>{signup ? t("Giriş yap","Sign in") : t("Hesap oluştur","Create account")}</button></div>
        <p className="cinematic-auth__security">◈ SECURE ACCESS · UNDEFINED ATHLETICS</p>
      </div>
    </section>
  </main>;
}

