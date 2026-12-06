"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import styles from "./owner-ai.module.css";

type Message={role:"user"|"assistant";content:string};
export default function OwnerAiPanel(){
 const [authorized,setAuthorized]=useState(false);
 const [messages,setMessages]=useState<Message[]>([]);
 useEffect(()=>{let mounted=true;void createClient().rpc("ua_can_invite_coaches").then(({data,error})=>{if(mounted)setAuthorized(!error&&data===true);});return()=>{mounted=false;};},[]);
 const [draft,setDraft]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(busy||!draft.trim()||!authorized)return;
  const question=draft.trim();
  if(question.length>2400){setError("Mesajın en fazla 2400 karakter olabilir.");return;}
  const next=[...messages,{role:"user" as const,content:question}].slice(-12);
  setMessages(old=>[...old,{role:"user",content:question}]);
  setDraft("");setError("");setBusy(true);
  try{
   const response=await fetch("/api/owner-ai",{
    method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next})
   });
   const data=await response.json() as {answer?:string;error?:string};
   if(!response.ok||!data.answer)throw new Error(data.error??"Asistan yanıt veremedi.");
   setMessages(old=>[...old,{role:"assistant",content:data.answer!}]);
  }catch(cause){setError(cause instanceof Error?cause.message:"Asistan yanıt veremedi.");}
  finally{setBusy(false);}
 }
 if(!authorized)return null;
 return <section className={styles.root} aria-label="Sahibe özel yapay zekâ asistanı">
   <div className={styles.head}><div><span className={styles.eyebrow}>UNDEFINED · OWNER AI</span><h2>Özel AI Asistanım</h2></div><span className={styles.private}>Yalnızca yönetici</span></div>
   <p className={styles.description}>Koçluk, programlama, iş fikirleri ve Undefined Athletics için sorularını buradan sorabilirsin. Diğer koçlar veya sporcular erişemez. Bu sohbet bu sayfadan çıkınca saklanmaz.</p>
   <div className={styles.chat} aria-live="polite" aria-relevant="additions text">
    {messages.length===0&&<div className={styles.welcome}>Hoş geldin! İlk sorunu yazabilirsin. Canlı sporcu kayıtlarına veya başka uygulamalarına kendiliğimden erişimim yok.</div>}
    {messages.map((message,i)=><div key={i} className={message.role==="user"?styles.you:styles.ai}><small>{message.role==="user"?"Sen":"Undefined AI"}</small><p>{message.content}</p></div>)}
    {busy&&<div className={styles.ai} role="status"><small>Undefined AI</small><p>Yanıt hazırlanıyor…</p></div>}
   </div>
   <form className={styles.form} onSubmit={e=>void submit(e)}>
    <label htmlFor="owner-ai-question">Mesajın</label>
    <textarea id="owner-ai-question" className="v2-input" rows={3} maxLength={2400}
     placeholder="Örn. Sporcularım için haftalık kontrol sürecini nasıl iyileştirebilirim?"
     value={draft} onChange={e=>setDraft(e.target.value)} disabled={busy}/>
    <div className={styles.actions}>
      <button type="button" className="v2-button secondary" disabled={busy||!messages.length} onClick={()=>{setMessages([]);setError("");}}>Sohbeti temizle</button>
      <button type="submit" className="v2-button" disabled={busy||!draft.trim()}>{busy?"Yanıtlanıyor…":"Gönder"}</button>
    </div>
   </form>
   {error&&<p className="v2-error" role="alert">{error}</p>}
   <p className={styles.foot}>Günlük kullanım limiti: 30 istek · AI yanıtlarında hata olabilir. Gizli anahtar, parola veya hassas sporcu verisi paylaşma.</p>
 </section>;
}
