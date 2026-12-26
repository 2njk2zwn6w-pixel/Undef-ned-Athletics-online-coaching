"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";

type Person = { id: string; full_name: string | null; email: string | null };
type Appointment = {
 id: string; coach_id: string; athlete_id: string; created_by: string;
 starts_at: string; ends_at: string; status: "pending"|"approved"|"rejected"|"cancelled"|"completed";
 notes: string; created_at: string;
};
const fmt = (iso: string) => new Intl.DateTimeFormat("tr-TR", {
 dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul"
}).format(new Date(iso));
const dateInput = (offset = 1) => {
 const date = new Date(Date.now() + offset * 3600000);
 const parts = new Intl.DateTimeFormat("sv-SE", {
   timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit",
   day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
 }).formatToParts(date);
 const pick = (type: string) => parts.find(p => p.type === type)?.value ?? "00";
 return `${pick("year")}-${pick("month")}-${pick("day")}T${pick("hour")}:${pick("minute")}`;
};
const istanbulISO = (local: string) => new Date(`${local}:00+03:00`).toISOString();
const messageOf = (err: unknown) => (err as {message?: string})?.message || "İşlem başarısız oldu.";

export default function PTAppointments({userId, coach, contacts, active}: {
 userId: string; coach: boolean; contacts: Person[]; active: boolean
}) {
 const ui=useUiLanguage();

 const [appointments, setAppointments] = useState<Appointment[]>([]);
 const [busy, setBusy] = useState(false);
 const [loading, setLoading] = useState(true);
 const [message, setMessage] = useState("");
 const [personId, setPersonId] = useState("");
 const [starts, setStarts] = useState(() => { const tomorrow = dateInput(24).slice(0, 10); return `${tomorrow}T10:00`; });
 const [duration, setDuration] = useState(60);
 const selectedDay = starts.slice(0,10);
 const selectedTime = starts.slice(11,16);
 const [notes, setNotes] = useState("");
 const load = useCallback(async () => {
   const {data,error} = await createClient().from("ua_pt_appointments")
     .select("id,coach_id,athlete_id,created_by,starts_at,ends_at,status,notes,created_at")
     .eq(coach ? "coach_id" : "athlete_id", userId).order("starts_at", {ascending: true}).limit(200);
   if (error) throw error;
   setAppointments((data ?? []) as Appointment[]);
 }, [coach,userId]);
 useEffect(() => {
   if (!active) return;
   let live = true;
   setLoading(true);
   load().catch(e => {if(live) setMessage(messageOf(e));})
     .finally(() => {if(live) setLoading(false);});
   return () => {live=false;};
 },[active,load]);
 useEffect(() => {
   if (contacts.some(person=>person.id===personId)) return;
   setPersonId(contacts[0]?.id ?? "");
 },[contacts,personId]);

 async function create(event: FormEvent<HTMLFormElement>) {
   event.preventDefault();
   if (!personId || busy) return;
   setMessage("");setBusy(true);
   try {
     const start = istanbulISO(starts);
     const end = new Date(new Date(start).getTime()+duration*60000).toISOString();
     if (!Number.isFinite(Date.parse(start)) || new Date(start).getTime() < Date.now()) throw new Error("İleri bir tarih ve saat seç.");
     const {error} = await createClient().rpc("ua_pt_book",{
       p_coach: coach ? userId : personId,
       p_athlete: coach ? personId : userId,
       p_start:start,p_end:end,p_notes:notes.trim()
     });
     if(error) throw error;
     await load();
     setNotes("");
     setMessage(coach ? "PT seansı takvime onaylı olarak eklendi." : "Randevu talebin koçuna gönderildi. Onayını bekliyor.");
   } catch(e) {setMessage(messageOf(e));}
   finally {setBusy(false);}
 }
 async function action(id: string, kind: "approve"|"reject"|"cancel") {
   if(busy) return;
   setBusy(true);setMessage("");
   try {
     const response = kind==="cancel"
       ? await createClient().rpc("ua_pt_cancel",{p_id:id})
       : await createClient().rpc("ua_pt_review",{p_id:id,p_approve:kind==="approve"});
     if(response.error) throw response.error;
     await load();
     setMessage(kind==="approve" ? "Randevu onaylandı." : kind==="reject" ? "Talep reddedildi." : "Randevu iptal edildi.");
   } catch(e){setMessage(messageOf(e));} finally {setBusy(false);}
 }
 const personName = (id: string) => contacts.find(p=>p.id===id)?.full_name || "Üye";
 const current = appointments.filter(a=>a.status==="pending" || a.status==="approved");
 const history = appointments.filter(a=>a.status!=="pending" && a.status!=="approved");
 return <div style={{display:"grid",gap:18}}>
   <section className="v2-card">
     <p style={{color:"#d4b77c",fontWeight:700,letterSpacing:".13em",fontSize:12}}>UNDEFINED · PERSONAL TRAINING</p>
     <h2>{""+ui("Yüz yüze PT randevuları")+""}</h2>
     <p className="v2-muted">{coach ? ui("Sporcuna doğrudan seans oluştur; gelen talepleri onayla veya reddet.") : ui("Koçundan yüz yüze çalışma için randevu talep et; koçun onayladığında takvimine eklenir.")}</p>
     {!contacts.length ? <p className="v2-muted">{""+ui("Henüz bağlı")+" "}{coach ? ui("öğrencin") : ui("koçun")}{" "+ui("yok. Randevu oluşturabilmek için önce bağlantı kurulmalı.")+""}</p> :
     <form onSubmit={create} style={{display:"grid",gap:14,maxWidth:650}}>
       <label className="v2-field">{coach ? ui("Öğrenci") : ui("Koç")}
         <select className="v2-input" value={personId} onChange={e=>setPersonId(e.target.value)} required>
           {contacts.map(p=><option key={p.id} value={p.id}>{p.full_name || p.email || "Üye"}</option>)}
         </select>
       </label>
       <div className="v2-field" style={{display:"grid",gap:8}}>
         <span>{""+ui("Randevu günü (Türkiye saati)")+""}</span>
         <div style={{position:"relative",width:"100%",maxWidth:"100%",height:46,border:"1px solid #454955",borderRadius:12,background:"#101217",display:"flex",alignItems:"center",gap:10,padding:"0 14px",boxSizing:"border-box",overflow:"hidden"}}>
           <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d6b778" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg>
           <span aria-hidden="true" style={{color:"#eee9df",fontSize:15,fontWeight:600}}>{new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(`${selectedDay}T12:00:00Z`))}</span>
           <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b9ac93" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft:"auto",flexShrink:0}}><path d="m6 9 6 6 6-6"/></svg>
           <input type="date" min={dateInput(0).slice(0,10)} value={selectedDay} onChange={e=>setStarts(`${e.target.value}T${selectedTime}`)} aria-label={ui("Randevu gününü seç")} required style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0,cursor:"pointer",fontSize:16,zIndex:1}}/>
         </div>
       </div>
       <div className="v2-field" style={{display:"grid",gap:8}}>
         <span>{""+ui("Seans saati (Türkiye saati)")+""}</span>
         <div style={{position:"relative",width:"100%",height:46,border:"1px solid #454955",borderRadius:12,background:"#101217",display:"flex",alignItems:"center",gap:10,padding:"0 14px",boxSizing:"border-box",overflow:"hidden"}}>
           <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d6b778" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
           <span aria-hidden="true" style={{color:"#eee9df",fontSize:15,fontWeight:600}}>{selectedTime}</span>
           <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b9ac93" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft:"auto",flexShrink:0}}><path d="m6 9 6 6 6-6"/></svg>
           <input type="time" value={selectedTime} onChange={e=>setStarts(`${selectedDay}T${e.target.value}`)} aria-label={ui("Seans saatini seç")} required style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0,cursor:"pointer",fontSize:16,zIndex:1}}/>
         </div>
       </div>
       <label className="v2-field">{""+ui("Seans süresi")+""}<select className="v2-input" value={duration} onChange={e=>setDuration(Number(e.target.value))}>
           <option value={30}>{""+ui("30 dakika")+""}</option><option value={45}>{""+ui("45 dakika")+""}</option>
           <option value={60}>{""+ui("60 dakika")+""}</option><option value={90}>{""+ui("90 dakika")+""}</option>
           <option value={120}>{""+ui("120 dakika")+""}</option>
         </select>
       </label>
       <label className="v2-field">{""+ui("Not (isteğe bağlı)")+""}<textarea className="v2-input" maxLength={500} rows={2} value={notes} onChange={e=>setNotes(e.target.value)} placeholder={ui("Seans hedefi, çalışma alanı veya açıklama")}/>
       </label>
       <button type="submit" className="v2-button" disabled={busy||!personId}>{busy?ui("Kaydediliyor…"):coach?ui("Seans oluştur"):ui("Randevu talebi gönder")}</button>
     </form>}
     {message&&<p role="status" style={{color:"#e6d0a0"}}>{message}</p>}
   </section>
   <section className="v2-card">
     <h2>{coach?ui("Randevu ve onay yönetimi"):ui("Randevularım")}</h2>
     {loading?<p className="v2-muted">{""+ui("Randevular yükleniyor…")+""}</p>:!current.length?<p className="v2-muted">{""+ui("Aktif veya bekleyen randevu bulunmuyor.")+""}</p>:null}
     {current.map(a=><article key={a.id} style={{borderTop:"1px solid #ffffff22",padding:"16px 0",display:"grid",gap:8}}>
       <strong>{fmt(a.starts_at)} · {Math.round((new Date(a.ends_at).getTime()-new Date(a.starts_at).getTime())/60000)}{" "+ui("dk")+""}</strong>
       <span className="v2-muted">{coach?personName(a.athlete_id):personName(a.coach_id)} · {a.status==="pending"?ui("Koç onayı bekliyor"):ui("Onaylandı")}</span>
       {a.notes&&<p className="v2-muted">{a.notes}</p>}
       <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
         {coach&&a.status==="pending"&&<><button type="button" className="v2-button" disabled={busy} onClick={()=>action(a.id,"approve")}>{""+ui("Onayla")+""}</button><button type="button" className="v2-button secondary" disabled={busy} onClick={()=>action(a.id,"reject")}>{""+ui("Reddet")+""}</button></>}
         {new Date(a.starts_at).getTime()>Date.now()&&<button type="button" className="v2-button secondary" disabled={busy} onClick={()=>action(a.id,"cancel")}>{""+ui("İptal et")+""}</button>}
       </div>
     </article>)}
   </section>
   {!!history.length&&<section className="v2-card"><h2>{""+ui("Geçmiş işlemler")+""}</h2>{history.slice(-20).reverse().map(a=>
     <p key={a.id} className="v2-muted">{fmt(a.starts_at)} · {coach?personName(a.athlete_id):personName(a.coach_id)} · {a.status==="rejected"?ui("Reddedildi"):a.status==="cancelled"?ui("İptal edildi"):ui("Tamamlandı")}</p>
   )}</section>}
 </div>;
}

