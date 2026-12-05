"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { explainAuthError } from "@/lib/coaching/auth-errors";
import { assessPassword } from "@/lib/coaching/password-security";

export default function ResetPasswordPage() {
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
    if (!assessment.valid) { setMessage(assessment.message); return; }
    if(password!==confirmation){setMessage("İki şifre aynı değil.");return;}
    setBusy(true);setMessage("");
    try{
      const supabase=createClient();
      const {data,error:sessionError}=await supabase.auth.getUser();
      if(sessionError||!data.user)throw new Error("Oturum doğrulanamadı. Yeni bir sıfırlama bağlantısı iste.");
      const {error}=await supabase.auth.updateUser({password});
      if(error)throw error;
      setMessage("Şifren güncellendi. Giriş ekranına yönlendiriliyorsun.");
      await supabase.auth.signOut();
      router.replace("/login?recovery=updated");
      router.refresh();
    }catch(error){
      setMessage(explainAuthError(error instanceof Error ? error : null));
    }finally{setBusy(false);}
  }

  return <main className="auth-shell">
    <Link className="back-link" href="/login">← Giriş ekranına dön</Link>
    <section className="auth-card">
      <div className="brand">UNDEFINED<span>.</span></div>
      <div className="eyebrow">ATHLETICS · SECURE RECOVERY</div>
      <h1>Yeni şifreni belirle.</h1>
      {checking?<p className="sub" role="status">Bağlantı doğrulanıyor…</p>:!allowed?<><p className="sub" role="alert">Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı iste.</p><Link className="primary-link" href="/forgot-password">Yeni bağlantı iste</Link></>:<>
        <p className="sub">Şifren en az 12 karakter olmalı; büyük/küçük harf, rakam ve özel karakter içermeli.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>Yeni şifre<input type="password" autoComplete="new-password" required minLength={12} value={password} onChange={e=>setPassword(e.target.value)}/></label>
          <label>Yeni şifre (tekrar)<input type="password" autoComplete="new-password" required minLength={8} value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></label>
          <button className="primary-btn" type="submit" disabled={busy}>{busy?"Kaydediliyor…":"Yeni şifremi kaydet"}</button>
        </form>
      </>}
      {message&&<p className="form-message" role="status">{message}</p>}
    </section>
  </main>;
}
