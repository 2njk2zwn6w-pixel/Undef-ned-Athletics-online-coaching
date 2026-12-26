"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {useWebLanguage,WebLanguageSwitch} from "@/lib/coaching/web-language";
import { createClient } from "@/utils/supabase/client";
import { explainAuthError } from "@/lib/coaching/auth-errors";
import { assessPassword } from "@/lib/coaching/password-security";

export default function ResetPasswordPage() {
  const {language,t}=useWebLanguage();
  const router = useRouter();
  const [password,setPassword] = useState("");
  const [confirmation,setConfirmation] = useState("");
  const [allowed,setAllowed] = useState(false);
  const [checking,setChecking] = useState(true);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");

  useEffect(()=>{
    let mounted = true;
    void createClient().auth.getUser().then(({data,error})=>{
      if(!mounted)return;
      setAllowed(!error && !!data.user);
      setChecking(false);
    }).catch(()=>{
      if(mounted){setAllowed(false);setChecking(false);}
    });
    return ()=>{mounted=false;};
  },[]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const assessment = assessPassword(password);
    if (!assessment.valid) { setMessage(language==="en"?"Use at least 12 characters with upper and lower case letters, a number and a symbol.":assessment.message); return; }
    if(password!==confirmation){setMessage(t("İki şifre aynı değil.","Passwords do not match."));return;}
    setBusy(true);setMessage("");
    try{
      const supabase=createClient();
      const {data,error:sessionError}=await supabase.auth.getUser();
      if(sessionError||!data.user)throw new Error(t("Oturum doğrulanamadı. Yeni bir sıfırlama bağlantısı iste.","Session could not be verified. Request a new reset link."));
      const {error}=await supabase.auth.updateUser({password});
      if(error)throw error;
      setMessage(t("Şifren güncellendi. Giriş ekranına yönlendiriliyorsun.","Your password was updated. Redirecting to sign in."));
      await supabase.auth.signOut();
      router.replace("/login?recovery=updated");
      router.refresh();
    }catch(error){
      setMessage(language==="en"?"We could not complete the request. Check the details and try again.":explainAuthError(error instanceof Error ? error : null));
    }finally{setBusy(false);}
  }

  return <main lang={language} className="auth-shell">
    <Link className="back-link" href="/login">{t("← Giriş ekranına dön","← Back to sign in")}</Link>
    <section className="auth-card"><WebLanguageSwitch/>
      <div className="brand">UNDEFINED<span>.</span></div>
      <div className="eyebrow">ATHLETICS · SECURE RECOVERY</div>
      <h1>{t("Yeni şifreni belirle.","Set your new password.")}</h1>
      {checking?<p className="sub" role="status">{t("Bağlantı doğrulanıyor…","Verifying link…")}</p>:!allowed?<><p className="sub" role="alert">{t("Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı iste.","The link is invalid or expired. Request a new one.")}</p><Link className="primary-link" href="/forgot-password">{t("Yeni bağlantı iste","Request a new link")}</Link></>:<>
        <p className="sub">{t("Şifren en az 12 karakter olmalı; büyük/küçük harf, rakam ve özel karakter içermeli.","Your password must have at least 12 characters, upper and lower case letters, a number and a symbol.")}</p>
        <form className="auth-form" onSubmit={submit}>
          <label>{t("Yeni şifre","New password")}<input type="password" autoComplete="new-password" required minLength={12} value={password} onChange={e=>setPassword(e.target.value)}/></label>
          <label>{t("Yeni şifre (tekrar)","Confirm new password")}<input type="password" autoComplete="new-password" required minLength={8} value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></label>
          <button className="primary-btn" type="submit" disabled={busy}>{busy?t("Kaydediliyor…","Saving…"):t("Yeni şifremi kaydet","Save new password")}</button>
        </form>
      </>}
      {message&&<p className="form-message" role="status">{message}</p>}
    </section>
  </main>;
}

