"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { displayName, type Profile } from "@/lib/coaching/types";
import { supplementDate, isScheduled, normalizeSupplementDraft, validSupplementDraft, type SupplementItem, type SupplementDraft } from "@/lib/coaching/supplement-plan";

type Props = { profile: Profile; athletes: Profile[]; selectedAthlete: string; onSelectAthlete:(id:string)=>void; active:boolean };
const blank=(day:string):SupplementDraft=>({name:"",usage_text:"",timing:"",notes:"",starts_on:day,ends_on:null});
const dateLabel=(day:string)=>day.split("-").reverse().join(".");
export default function SupplementPlan({profile,athletes,selectedAthlete,onSelectAthlete,active}:Props){
 const coach=profile.role==="coach";
 const target=coach?(athletes.find(a=>a.id===selectedAthlete)||athletes[0]):profile;
 return <section aria-label="Supplement planı">
  {coach&&<label className="v2-field">Sporcu seç<select className="v2-input" value={target?.id||""} onChange={e=>onSelectAthlete(e.target.value)} disabled={!athletes.length}><option value="" disabled>Sporcu seç</option>{athletes.map(a=><option key={a.id} value={a.id}>{displayName(a)}{a.status==="inactive"?" · Duraklatıldı":""}</option>)}</select></label>}
  {target?<Plan key={profile.id+":"+target.id} coach={coach} viewerId={profile.id} athleteId={target.id} active={active} inactive={target.status==="inactive"}/>:<div className="v2-empty">Supplement planı hazırlamak için önce bir sporcu bağla.</div>}
 </section>;
}
function Plan({coach,viewerId,athleteId,active,inactive}:{coach:boolean;viewerId:string;athleteId:string;active:boolean;inactive:boolean}){
 const [day,setDay]=useState(supplementDate),[items,setItems]=useState<SupplementItem[]>([]),[checked,setChecked]=useState<string[]>([]);
 const [draft,setDraft]=useState<SupplementDraft>(()=>blank(supplementDate())),[editId,setEditId]=useState<string|null>(null),[editor,setEditor]=useState(false);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const generation=useRef(0),busyRef=useRef(false);
 useEffect(()=>{const tick=()=>setDay(supplementDate());const id=window.setInterval(tick,30000);window.addEventListener("focus",tick);return()=>{window.clearInterval(id);window.removeEventListener("focus",tick)}},[]);
 const refresh=useCallback(async()=>{
  const current=++generation.current;setLoading(true);setError("");
  try{
   const db=createClient();
   let query=db.from("supplement_plan_items").select("*").eq("athlete_id",athleteId).order("created_at",{ascending:true});
   if(coach)query=query.eq("coach_id",viewerId);
   const [a,b]=await Promise.all([query,db.from("supplement_plan_checks").select("item_id").eq("athlete_id",athleteId).eq("check_date",day)]);
   if(a.error||b.error)throw new Error("load");
   if(current===generation.current){setItems((a.data||[]) as SupplementItem[]);setChecked((b.data||[]).map(x=>x.item_id))}
  }catch{if(current===generation.current){setItems([]);setChecked([]);setError("Supplement planı yüklenemedi. Tekrar dene.")}}
  finally{if(current===generation.current)setLoading(false)}
 },[athleteId,coach,viewerId,day]);
 useEffect(()=>{if(active)void refresh();return()=>{generation.current++}},[active,refresh]);
 const today=items.filter(i=>isScheduled(i,day));
 const completed=today.filter(i=>checked.includes(i.id)).length;
 const write=async(action:()=>Promise<void>,success:string)=>{
  if(busyRef.current||inactive)return;busyRef.current=true;setBusy(true);setError("");setMessage("");
  try{await action();setMessage(success);await refresh()}catch{setError("İşlem kaydedilemedi. Bağlantını kontrol edip tekrar dene.")}
  finally{busyRef.current=false;setBusy(false)}
 };
 const edit=(i?:SupplementItem)=>{setDraft(i?{name:i.name,usage_text:i.usage_text,timing:i.timing,notes:i.notes,starts_on:i.starts_on,ends_on:i.ends_on}:blank(day));setEditId(i?.id||null);setEditor(true);setMessage("");setError("")};
 const submit=async()=>{if(!coach||!validSupplementDraft(draft))return;const payload=normalizeSupplementDraft(draft);
  await write(async()=>{const db=createClient();const result=editId?await db.from("supplement_plan_items").update(payload).eq("id",editId).eq("coach_id",viewerId).eq("athlete_id",athleteId).select("id").single():await db.from("supplement_plan_items").insert({...payload,coach_id:viewerId,athlete_id:athleteId}).select("id").single();if(result.error||!result.data)throw new Error("save");setEditor(false);setEditId(null);setDraft(blank(day))}, "Plan kaydedildi.");
 };
 const toggleActive=(i:SupplementItem)=>write(async()=>{const {data,error}=await createClient().from("supplement_plan_items").update({is_active:!i.is_active}).eq("id",i.id).eq("coach_id",viewerId).eq("athlete_id",athleteId).select("id").single();if(error||!data)throw new Error("update")},i.is_active?"Plan satırı arşivlendi.":"Plan satırı yeniden etkinleştirildi.");
 const mark=(i:SupplementItem)=>{if(coach||!isScheduled(i,day))return;const done=checked.includes(i.id);return write(async()=>{const db=createClient();if(done){const {error}=await db.from("supplement_plan_checks").delete().eq("item_id",i.id).eq("athlete_id",athleteId).eq("check_date",day);if(error)throw error}else{const {error}=await db.from("supplement_plan_checks").insert({item_id:i.id,athlete_id:athleteId,check_date:day});if(error)throw error}},done?"Bugünkü işaret kaldırıldı.":"Bugünkü kullanım kaydedildi.")};
 const fields=(key:keyof SupplementDraft,value:string)=>setDraft(p=>({...p,[key]:key==="ends_on"?(value||null):value}));
 return <div style={{display:"grid",gap:12}}>
  <div className="v2-card">
   <div className="v2-section-heading"><div><h2>{coach?"Supplement planı":"Supplementlerim"}</h2><p className="sub">{dateLabel(day)} · {coach?"Sporcunun bugün işaretlediği kullanım":"Koçunun tanımladığı günlük kullanım"}</p></div>{coach&&<button className="v2-button" disabled={busy||inactive} onClick={()=>edit()}>+ Takviye ekle</button>}</div>
   <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}><strong style={{fontSize:26,color:"var(--gold)"}}>{completed}/{today.length}</strong><span>Bugün tamamlanan</span></div>
   <progress aria-label="Bugünkü tamamlanma" value={completed} max={Math.max(1,today.length)} style={{width:"100%",accentColor:"var(--gold)"}}/>
   <p className="sub">Takip amaçlıdır; otomatik doz önermez. Etiket talimatları ve sağlık uzmanının onayı esas alınmalıdır.</p>
   {inactive&&<p role="status">Sporcunun üyeliği duraklatılmıştır.</p>}
   {error&&<div role="alert"><p>{error}</p><button className="v2-button secondary" disabled={busy} onClick={()=>void refresh()}>Tekrar yükle</button></div>}
   {message&&<p role="status">{message}</p>}
  </div>
  {coach&&editor&&<form className="v2-card" onSubmit={e=>{e.preventDefault();void submit()}}>
   <h2>{editId?"Takviyeyi düzenle":"Yeni takviye"}</h2>
   <div style={{display:"grid",gap:10,gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))"}}>
    <label className="v2-field">Ürün / takviye adı<input className="v2-input" required maxLength={120} value={draft.name} onChange={e=>fields("name",e.target.value)}/></label>
    <label className="v2-field">Onaylanmış kullanım bilgisi<input className="v2-input" required maxLength={160} value={draft.usage_text} onChange={e=>fields("usage_text",e.target.value)} placeholder="Etikette veya uzman tarafından belirtilen kullanım"/></label>
    <label className="v2-field">Zamanlama<input className="v2-input" required maxLength={120} value={draft.timing} onChange={e=>fields("timing",e.target.value)} placeholder="Örn. kahvaltı ile"/></label>
    <label className="v2-field">Başlangıç<input className="v2-input" type="date" required value={draft.starts_on} onChange={e=>fields("starts_on",e.target.value)}/></label>
    <label className="v2-field">Bitiş (isteğe bağlı)<input className="v2-input" type="date" min={draft.starts_on} value={draft.ends_on||""} onChange={e=>fields("ends_on",e.target.value)}/></label>
    <label className="v2-field">Not<textarea className="v2-input" rows={3} maxLength={1000} value={draft.notes} onChange={e=>fields("notes",e.target.value)}/></label>
   </div>
   <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}><button className="v2-button" type="submit" disabled={busy||inactive||!validSupplementDraft(draft)}>Kaydet</button><button className="v2-button secondary" type="button" disabled={busy} onClick={()=>{setEditor(false);setEditId(null)}}>Vazgeç</button></div>
  </form>}
  {loading?<div className="v2-empty">Plan yükleniyor…</div>:!error&&!(coach?items:today).length?<div className="v2-empty">{coach?"Bu sporcuya henüz takviye eklenmedi.":"Bugün için tanımlanmış supplement planın yok."}</div>:null}
  {!loading&&(coach?items:today).map(i=>{
   const scheduled=isScheduled(i,day),done=checked.includes(i.id);
   return <article key={i.id} className="v2-card" style={{display:"grid",gap:8}}>
    <div className="v2-section-heading"><h3>{i.name}</h3><span style={{color:done?"var(--gold)":"var(--muted)"}}>{!i.is_active?"Arşiv":!scheduled?"Planlı":done?"Tamamlandı":"Bekliyor"}</span></div>
    <div style={{display:"flex",gap:12,flexWrap:"wrap"}}><strong>{i.usage_text}</strong><span>{i.timing}</span></div>
    {i.notes&&<p style={{whiteSpace:"pre-wrap"}}>{i.notes}</p>}
    <small>{dateLabel(i.starts_on)}{i.ends_on?" – "+dateLabel(i.ends_on):" · Süresiz"}</small>
    {coach?<div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="v2-button secondary" disabled={busy||inactive} onClick={()=>edit(i)}>Düzenle</button><button className="v2-button secondary" disabled={busy||inactive} onClick={()=>void toggleActive(i)}>{i.is_active?"Arşivle":"Aktifleştir"}</button></div>:<button className={done?"v2-button secondary":"v2-button"} disabled={busy||inactive} aria-pressed={done} onClick={()=>void mark(i)}>{done?"✓ Tamamlandı · geri al":"Kullandım"}</button>}
   </article>
  })}
 </div>;
}
