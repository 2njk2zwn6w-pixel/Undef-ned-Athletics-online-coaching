"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function JoinCoachPage(){
 const router=useRouter();
 const [token,setToken]=useState("");
 const [loading,setLoading]=useState(true);
 const [loggedIn,setLoggedIn]=useState(false);
 const [owner,setOwner]=useState("");
 const [error,setError]=useState("");
 const [joining,setJoining]=useState(false);
 useEffect(()=>{
  let cancelled=false;
  const invite=new URLSearchParams(window.location.search).get("token")?.toLowerCase()??"";
  setToken(invite);
  if(!/^[0-9a-f]{48}$/.test(invite)){setError("Geçersiz koç daveti.");setLoading(false);return;}
  void (async()=>{
   try{
    const db=createClient();
    const {data:{user}}=await db.auth.getUser();
    if(cancelled)return;
    if(!user){setLoggedIn(false);return;}
    setLoggedIn(true);
    const {data,error:rpcError}=await db.rpc("ua_preview_coach_access_invite",{p_token:invite});
    if(rpcError)throw rpcError;
    if(!cancelled)setOwner(typeof data==="string"?data:"Undefined Athletics");
   }catch(e){if(!cancelled)setError(e instanceof Error?e.message:"Koç daveti doğrulanamadı.");}
   finally{if(!cancelled)setLoading(false);}
  })();
  return()=>{cancelled=true;};
 },[]);
 async function accept(){
  if(joining||!owner)return;
  setJoining(true);setError("");
  try{
   const {error:rpcError}=await createClient().rpc("ua_accept_coach_access_invite",{p_token:token});
   if(rpcError)throw rpcError;
   window.location.assign("/dashboard");
  }catch(e){setError(e instanceof Error?e.message:"Koç hesabı etkinleştirilemedi.");setJoining(false);}
 }
 const next="/join-coach?token="+token;
 return <main className="auth-shell">
  <Link className="back-link" href="/">← Ana sayfa</Link>
  <section className="auth-card">
   <div className="brand">UNDEFINED<span>.</span></div>
   <div className="eyebrow">ATHLETICS · COACH INVITATION</div>
   <h1>Koç ekibine katıl.</h1>
   {loading?<p className="sub" role="status">Güvenli davet kontrol ediliyor…</p>:
    error?<p className="form-message" role="alert">{error}</p>:
    !loggedIn?<><p className="sub">Davetini kabul etmek için giriş yap veya e-posta ve şifrenle yeni hesap aç. Koç yetkisi yalnızca daveti kabul ettiğinde verilecek.</p>
     <Link className="primary-link" href={"/login?mode=signup&next="+encodeURIComponent(next)}>Giriş yap / Hesap oluştur</Link></>:
    <><p className="sub"><strong>{owner}</strong> seni Undefined Athletics koçluk ekibine davet etti. Onayladığında kendi sporcuların, programların ve Raid ödüllerin için ayrı bir koç paneli açılır.</p>
     <button type="button" className="primary-btn" onClick={()=>void accept()} disabled={joining}>{joining?"Koç hesabın hazırlanıyor…":"Koç davetini kabul et"}</button></>}
   <p className="sub" style={{marginTop:20}}>Davet tek kullanımlıktır ve 7 gün geçerlidir. Mevcut bir koça bağlı öğrenci hesabını dönüştürmek yerine yeni hesap kullan.</p>
  </section>
 </main>;
}
