"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import styles from "./announcement.module.css";

type Notice={id:string;title:string;body:string;is_active:boolean;pinned:boolean;ticker:boolean;published_at:string;expires_at:string|null};
const empty=()=>({title:"",body:"",pinned:false,ticker:true,expires_at:""});
function errorOf(e:unknown){return e instanceof Error?e.message:(e as {message?:string})?.message||"İşlem başarısız.";}
export function AnnouncementBoard({isCoach}:{isCoach:boolean}){
 const ui=useUiLanguage();

 const [notices,setNotices]=useState<Notice[]>([]);
 const [admin,setAdmin]=useState(false);
 const [form,setForm]=useState(empty);
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [selected,setSelected]=useState<Notice|null>(null);
 const load=useCallback(async()=>{
  const db=createClient();
  const result=await Promise.all([
   db.from("ua_announcements").select("id,title,body,is_active,pinned,ticker,published_at,expires_at").order("published_at",{ascending:false}).limit(25),
   isCoach?db.rpc("ua_is_platform_admin"):Promise.resolve({data:false,error:null})
  ]);
  if(result[0].error)throw result[0].error;
  if(result[1].error)throw result[1].error;
  setNotices((result[0].data||[]) as Notice[]);
  setAdmin(result[1].data===true);
 },[isCoach]);
 useEffect(()=>{void load().catch(e=>setMessage(errorOf(e)));},[load]);
 useEffect(()=>{
  const handler=()=>{if(!document.hidden)void load().catch(()=>{});};
  document.addEventListener("visibilitychange",handler);
  return()=>document.removeEventListener("visibilitychange",handler);
 },[load]);
 const now=Date.now();
 const visible=notices.filter(n=>n.is_active&&Date.parse(n.published_at)<=now&&(!n.expires_at||Date.parse(n.expires_at)>now));
 const pinned=visible.filter(n=>n.pinned);
 const rolling=visible.filter(n=>!n.pinned);
 async function publish(e:FormEvent){
  e.preventDefault();
  if(!admin||busy)return;
  setBusy(true);setMessage("");
  try{
   const payload={title:form.title.trim(),body:form.body.trim(),pinned:form.pinned,ticker:form.ticker,
      expires_at:form.expires_at?new Date(form.expires_at+"T23:59:59+03:00").toISOString():null};
   if(payload.title.length<3||payload.body.length<5)throw new Error("Başlık ve duyuru metnini doldur.");
   const db=createClient();
   const u=await db.auth.getUser();if(u.error||!u.data.user)throw new Error("Oturum doğrulanamadı.");
   const r=await db.from("ua_announcements").insert({...payload,author_id:u.data.user.id}).select("id").single();
   if(r.error)throw r.error;
   setForm(empty());setOpen(false);setMessage("Duyuru yayınlandı.");await load();
  }catch(e){setMessage(errorOf(e));}finally{setBusy(false);}
 }
 async function toggle(n:Notice){
  if(!admin||busy)return;
  setBusy(true);setMessage("");
  try{
   const r=await createClient().from("ua_announcements").update({is_active:!n.is_active,updated_at:new Date().toISOString()}).eq("id",n.id);
   if(r.error)throw r.error;await load();
  }catch(e){setMessage(errorOf(e));}finally{setBusy(false);}
 }
 return <section className={styles.board} aria-label={ui("Undefined Athletics duyuruları")}>
   {(pinned.length>0||rolling.length>0)&&<div className={styles.noticeBar}>
     <span className={styles.prefix}>UA <span>•</span>{" "+ui("DUYURU")+""}</span>
     <div className={styles.ticker}>
       {pinned.length>0&&<strong className={styles.pinned}>{pinned[0].title}</strong>}
       {rolling.length>0&&<button type="button" onClick={()=>setSelected(rolling[0])}
        className={styles.marquee}><span className={styles.marqueeText}>{rolling.map(n=>n.title).join("  ✦  ")}</span> <span>{""+ui("Detaylar")+""}</span></button>}
       {pinned.length>0&&rolling.length===0&&<button type="button" className={styles.detail} onClick={()=>setSelected(pinned[0])}>{""+ui("Görüntüle")+""}</button>}
     </div>
     <button type="button" className={styles.all} onClick={()=>setSelected(visible[0])}>{""+ui("Aç")+""}</button>
   </div>}
   {admin&&<div className={styles.admin}>
     <div className={styles.adminTitle}><div><small>{""+ui("PLATFORM YÖNETİMİ")+""}</small><strong>{""+ui("Duyuru merkezi")+""}</strong><span>{""+ui("Yalnızca sen paylaşabilirsin.")+""}</span></div>
       <button type="button" className="v2-button secondary" onClick={()=>setOpen(v=>!v)}>{open?ui("Kapat"):ui("+ Yeni duyuru")}</button></div>
     {open&&<form className={styles.form} onSubmit={publish}>
       <label className="v2-field">{""+ui("Başlık")+""}<input className="v2-input" required maxLength={90} minLength={3} value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/></label>
       <label className="v2-field">{""+ui("Duyuru metni")+""}<textarea className="v2-input" required rows={3} maxLength={700} value={form.body} onChange={e=>setForm(f=>({...f,body:e.target.value}))}/></label>
       <label className="v2-field">{""+ui("Son görünme tarihi (isteğe bağlı)")+""}<input className="v2-input" type="date" value={form.expires_at} min={new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())} onChange={e=>setForm(f=>({...f,expires_at:e.target.value}))}/></label>
       <div className={styles.options}><label><input type="checkbox" checked={form.pinned} onChange={e=>setForm(f=>({...f,pinned:e.target.checked}))}/>{" "+ui("Öne sabitle")+""}</label><label><input type="checkbox" checked={form.ticker} onChange={e=>setForm(f=>({...f,ticker:e.target.checked}))}/>{" "+ui("Kayan başlık")+""}</label></div>
       <button className="v2-button" disabled={busy} type="submit">{busy?ui("Paylaşılıyor…"):ui("Yayınla")}</button>
     </form>}
     {notices.length>0&&<div className={styles.history}>{notices.slice(0,6).map(n=><div key={n.id}><span><b>{n.title}</b><small>{n.is_active?ui("Aktif"):ui("Pasif")} · {n.pinned?ui("Sabit"):ui("Normal")}</small></span><button type="button" disabled={busy} onClick={()=>void toggle(n)}>{n.is_active?ui("Kapat"):ui("Yayınla")}</button></div>)}</div>}
     {message&&<p role="status" className={styles.status}>{message}</p>}
   </div>}
   {selected&&<div className={styles.modalOverlay} role="presentation" onClick={()=>setSelected(null)}><div className={styles.modal} role="dialog" aria-modal="true" aria-label={selected.title} onClick={e=>e.stopPropagation()}>
     <small>{""+ui("UNDEFINED ATHLETICS · DUYURU")+""}</small><h2>{selected.title}</h2><p>{selected.body}</p><button className="v2-button" onClick={()=>setSelected(null)}>{""+ui("Kapat")+""}</button>
   </div></div>}
 </section>;
}
