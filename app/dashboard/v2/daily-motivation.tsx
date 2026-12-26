"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";
import {useCallback,useEffect,useState} from "react";
import {createClient} from "@/utils/supabase/client";
type Entry={id:string;title:string;body:string;scheduled_at:string;sent_at:string|null};
export default function DailyMotivation(){
 const ui=useUiLanguage();

 const [allowed,setAllowed]=useState(false),[title,setTitle]=useState("Günlük Motivasyon"),[body,setBody]=useState(""),[when,setWhen]=useState(""),[items,setItems]=useState<Entry[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const refresh=useCallback(async()=>{
  const db=createClient();const {data:ok}=await db.rpc("ua_can_invite_coaches");
  if(ok!==true){setAllowed(false);return;}setAllowed(true);
  const {data,error:e}=await db.rpc("ua_daily_motivation_list");
  if(e)throw e;setItems(Array.isArray(data)?data as Entry[]:[]);
 },[]);
 useEffect(()=>{void refresh().catch(e=>setError(e.message));},[refresh]);
 async function send(){
  if(busy||!body.trim())return;
  if(!window.confirm(when?"Mesaj belirtilen tarihe planlansın mı?":"Bu mesaj yalnızca aktif öğrencilerinize gönderilmek üzere kuyruğa alınsın mı?"))return;
  setBusy(true);setError("");setNotice("");
  try{
   const date=when?new Date(when).toISOString():null;
   const {error:e}=await createClient().rpc("ua_daily_motivation_create",{p_title:title,p_body:body,p_scheduled_at:date});
   if(e)throw e;
   setBody("");setWhen("");setNotice("Mesaj kaydedildi. Gönderim zamanında sunucu görevi çalıştığında dağıtılacak.");await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Mesaj kaydedilemedi.");}
  finally{setBusy(false);}
 }
 async function cancel(id:string){
  if(!window.confirm("Planlanan mesaj iptal edilsin mi?"))return;
  setBusy(true);setError("");
  try{const {data,error:e}=await createClient().rpc("ua_daily_motivation_cancel",{p_id:id});if(e)throw e;if(!data)throw Error("Mesaj iptal edilemedi.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"İptal başarısız.");}finally{setBusy(false);}
 }
 if(!allowed)return null;
 return <section className="v2-card" aria-label={ui("Günlük Motivasyon")}>
  <div className="v2-section-heading"><div><h2>{""+ui("UNDEFINED · Günlük Motivasyon")+""}</h2><p className="v2-muted">{""+ui("Yalnızca sana bağlı aktif paketli öğrenciler")+""}</p></div></div>
  <label className="v2-field">{""+ui("Başlık")+""}<input className="v2-input" maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label>
  <label className="v2-field">{""+ui("Mesaj")+""}<textarea className="v2-input" rows={4} maxLength={1500} value={body} onChange={e=>setBody(e.target.value)} placeholder={ui("Bugünün motivasyon mesajını yaz...")}/></label>
  <label className="v2-field">{""+ui("İleri tarih (isteğe bağlı, Türkiye saati)")+""}<input className="v2-input" type="datetime-local" value={when} onChange={e=>setWhen(e.target.value)}/></label>
  <div className="v2-card" style={{margin:"12px 0",whiteSpace:"pre-wrap"}}><strong>{title||"Günlük Motivasyon"}</strong><p>{body||"Mesaj önizlemesi burada görünecek."}</p></div>
  <button type="button" className="v2-button" disabled={busy||title.trim().length<3||body.trim().length<5} onClick={()=>void send()}>{busy?ui("Kaydediliyor…"):when?ui("Mesajı planla"):ui("Gönderim kuyruğuna ekle")}</button>
  {notice&&<p role="status" className="v2-muted">{ui(notice)}</p>}{error&&<p role="alert" className="v2-error">{ui(error)}</p>}
  <h3 style={{marginTop:18}}>{""+ui("Mesaj geçmişi")+""}</h3>
  {items.map(x=><div key={x.id} style={{padding:12,borderBottom:"1px solid #ffffff20"}}>
   <strong>{x.title}</strong><p style={{whiteSpace:"pre-wrap"}}>{x.body}</p>
   <small className="v2-muted">{x.sent_at?ui("Gönderildi: "):ui("Planlandı: ")}{new Date(x.sent_at||x.scheduled_at).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})}</small>
   {!x.sent_at&&<button type="button" className="v2-button secondary" disabled={busy} onClick={()=>void cancel(x.id)}>{""+ui("İptal et")+""}</button>}
  </div>)}
 </section>;
}

