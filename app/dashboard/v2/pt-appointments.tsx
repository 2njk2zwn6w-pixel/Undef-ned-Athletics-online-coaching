"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { mergePtPage, PT_PAGE_SIZE, ptHistoryStatus, ptIstanbulIso, ptListFilter, ptUpcomingTransition } from "@/lib/coaching/pt-appointment-list";
import type { PtList, PtStatus } from "@/lib/coaching/pt-appointment-list";

type Person = { id: string; full_name: string | null; email: string | null };
type Appointment = {
 id: string; coach_id: string; athlete_id: string; created_by: string;
 starts_at: string; ends_at: string; status: PtStatus;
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
type AppointmentPage = { rows: Appointment[]; hasMore: boolean; error: string };
const emptyPage = (): AppointmentPage => ({ rows: [], hasMore: false, error: "" });
const listLabel: Record<PtList, string> = { upcoming: "Yaklaşan randevular", history: "Randevu geçmişi" };
const dayLabel = (value: string) => {
 const date = new Date(`${value}T12:00:00Z`);
 return Number.isFinite(date.getTime())
   ? new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date)
   : "Randevu gününü seç";
};
const messageOf = (err: unknown) => (err as {message?: string})?.message || "İşlem başarısız oldu.";

export default function PTAppointments({userId, coach, contacts, active}: {
 userId: string; coach: boolean; contacts: Person[]; active: boolean
}) {
 const [pages, setPages] = useState<Record<PtList, AppointmentPage>>(() => ({ upcoming: emptyPage(), history: emptyPage() }));
 const [cutoff, setCutoff] = useState("");
 const [paging, setPaging] = useState<Partial<Record<PtList, boolean>>>({});
 const pendingPages = useRef(new Set<PtList>());
 const listVersion = useRef(0);
 const [busy, setBusy] = useState(false);
 const [loading, setLoading] = useState(true);
 const [message, setMessage] = useState("");
 const [personId, setPersonId] = useState("");
 const [starts, setStarts] = useState(() => { const tomorrow = dateInput(24).slice(0, 10); return `${tomorrow}T10:00`; });
 const [duration, setDuration] = useState(60);
 const selectedDay = starts.slice(0,10);
 const selectedTime = starts.slice(11,16);
 const [notes, setNotes] = useState("");
 const readPage = useCallback(async (list: PtList, at: string, cursor?: Appointment) => {
   const ascending = list === "upcoming";
   const {data,error} = await createClient().from("ua_pt_appointments")
     .select("id,coach_id,athlete_id,created_by,starts_at,ends_at,status,notes,created_at")
     .eq(coach ? "coach_id" : "athlete_id", userId)
     .or(ptListFilter(list, at, cursor))
     .order("starts_at", { ascending }).order("id", { ascending }).limit(PT_PAGE_SIZE + 1);
   if (error) throw error;
   return (data ?? []) as Appointment[];
 }, [coach,userId]);
 const load = useCallback(async () => {
   const version = ++listVersion.current;
   const at = new Date().toISOString();
   setLoading(true);
   pendingPages.current.clear();
   setPaging({});
   const lists = ["upcoming","history"] as const;
   const results = await Promise.allSettled(lists.map(list => readPage(list, at)));
   if (version !== listVersion.current) return;
   const next = Object.fromEntries(lists.map((list, i) => {
     const result = results[i];
     return [list, result.status === "fulfilled"
       ? { ...mergePtPage([], result.value), error: "" }
       : { ...emptyPage(), error: `${listLabel[list]} yüklenemedi. Yeniden dene.` }];
   })) as Record<PtList, AppointmentPage>;
   setPages(next);
   setCutoff(at);
   setLoading(false);
 }, [readPage]);
 useEffect(() => {
   if (!active) return;
   void load();
   return () => { listVersion.current++; pendingPages.current.clear(); };
 }, [active,load]);

 // Refresh if a visible booking expires; paging itself uses one consistent cutoff.
 useEffect(() => {
   if (!active || loading) return;
   const deadlines = pages.upcoming.rows.flatMap(item => {
     const time = ptUpcomingTransition(item);
     return time === null ? [] : [time];
   });
   if (!deadlines.length) return;
   const next = Math.min(...deadlines);
   const delay = Math.max(60, next - Date.now() + 60);
   if (delay > 2147483647) return;
   const timer = window.setTimeout(() => { void load(); }, delay);
   return () => window.clearTimeout(timer);
 }, [active, loading, load, pages.upcoming.rows]);

 async function loadMore(list: PtList) {
   const page = pages[list];
   const cursor = page.rows[page.rows.length - 1];
   if (busy || loading || !cutoff || !cursor || !page.hasMore || pendingPages.current.has(list)) return;
   const version = listVersion.current;
   pendingPages.current.add(list);
   setPaging(prev => ({ ...prev, [list]: true }));
   setPages(prev => ({ ...prev, [list]: { ...prev[list], error: "" } }));
   try {
     const fetched = await readPage(list, cutoff, cursor);
     if (version !== listVersion.current) return;
     setPages(prev => ({ ...prev, [list]: { ...mergePtPage(prev[list].rows, fetched), error: "" } }));
   } catch {
     if (version !== listVersion.current) return;
     setPages(prev => ({ ...prev, [list]: { ...prev[list], error: "Daha fazla randevu yüklenemedi. Tekrar dene." } }));
   } finally {
     if (version === listVersion.current) {
       pendingPages.current.delete(list);
       setPaging(prev => ({ ...prev, [list]: false }));
     }
   }
 }
 useEffect(() => {
   if (contacts.some(person=>person.id===personId)) return;
   setPersonId(contacts[0]?.id ?? "");
 },[contacts,personId]);

 async function create(event: FormEvent<HTMLFormElement>) {
   event.preventDefault();
   if (!personId || busy) return;
   setMessage("");setBusy(true);
   try {
     const start = ptIstanbulIso(starts);
     const startTime = Date.parse(start);
     if (startTime <= Date.now()) throw new Error("İleri bir tarih ve saat seç.");
     const end = new Date(startTime + duration * 60000).toISOString();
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
 const current = pages.upcoming;
 const history = pages.history;
 return <div style={{display:"grid",gap:18}}>
   <section className="v2-card">
     <p style={{color:"#d4b77c",fontWeight:700,letterSpacing:".13em",fontSize:12}}>UNDEFINED · PERSONAL TRAINING</p>
     <h2>Yüz yüze PT randevuları</h2>
     <p className="v2-muted">{coach ? "Sporcuna doğrudan seans oluştur; gelen talepleri onayla veya reddet." : "Koçundan yüz yüze çalışma için randevu talep et; koçun onayladığında takvimine eklenir."}</p>
     {!contacts.length ? <p className="v2-muted">Henüz bağlı {coach ? "öğrencin" : "koçun"} yok. Randevu oluşturabilmek için önce bağlantı kurulmalı.</p> :
     <form onSubmit={create} style={{display:"grid",gap:14,maxWidth:650}}>
       <label className="v2-field">{coach ? "Öğrenci" : "Koç"}
         <select className="v2-input" value={personId} onChange={e=>setPersonId(e.target.value)} required>
           {contacts.map(p=><option key={p.id} value={p.id}>{p.full_name || p.email || "Üye"}</option>)}
         </select>
       </label>
       <div className="v2-field" style={{display:"grid",gap:8}}>
         <span>Randevu günü (Türkiye saati)</span>
         <div style={{position:"relative",width:"100%",maxWidth:"100%",height:46,border:"1px solid #454955",borderRadius:12,background:"#101217",display:"flex",alignItems:"center",gap:10,padding:"0 14px",boxSizing:"border-box",overflow:"hidden"}}>
           <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d6b778" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg>
           <span aria-hidden="true" style={{color:"#eee9df",fontSize:15,fontWeight:600}}>{dayLabel(selectedDay)}</span>
           <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b9ac93" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft:"auto",flexShrink:0}}><path d="m6 9 6 6 6-6"/></svg>
           <input type="date" min={dateInput(0).slice(0,10)} value={selectedDay} onChange={e=>setStarts(`${e.target.value}T${selectedTime}`)} aria-label="Randevu gününü seç" required style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0,cursor:"pointer",fontSize:16,zIndex:1}}/>
         </div>
       </div>
       <div className="v2-field" style={{display:"grid",gap:8}}>
         <span>Seans saati (Türkiye saati)</span>
         <div style={{position:"relative",width:"100%",height:46,border:"1px solid #454955",borderRadius:12,background:"#101217",display:"flex",alignItems:"center",gap:10,padding:"0 14px",boxSizing:"border-box",overflow:"hidden"}}>
           <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d6b778" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
           <span aria-hidden="true" style={{color:"#eee9df",fontSize:15,fontWeight:600}}>{selectedTime || "Seans saatini seç"}</span>
           <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b9ac93" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft:"auto",flexShrink:0}}><path d="m6 9 6 6 6-6"/></svg>
           <input type="time" value={selectedTime} onChange={e=>setStarts(`${selectedDay}T${e.target.value}`)} aria-label="Seans saatini seç" required style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0,cursor:"pointer",fontSize:16,zIndex:1}}/>
         </div>
       </div>
       <label className="v2-field">Seans süresi
         <select className="v2-input" value={duration} onChange={e=>setDuration(Number(e.target.value))}>
           <option value={30}>30 dakika</option><option value={45}>45 dakika</option>
           <option value={60}>60 dakika</option><option value={90}>90 dakika</option>
           <option value={120}>120 dakika</option>
         </select>
       </label>
       <label className="v2-field">Not (isteğe bağlı)
         <textarea className="v2-input" maxLength={500} rows={2} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Seans hedefi, çalışma alanı veya açıklama"/>
       </label>
       <button type="submit" className="v2-button" disabled={busy||!personId}>{busy?"Kaydediliyor…":coach?"Seans oluştur":"Randevu talebi gönder"}</button>
     </form>}
     {message&&<p role="status" style={{color:"#e6d0a0"}}>{message}</p>}
   </section>
   <section className="v2-card">
     <h2>{coach?"Randevu ve onay yönetimi":"Randevularım"}</h2>
     {loading && <p className="v2-muted" role="status">Randevular yükleniyor…</p>}
     {!loading && current.error && <p className="v2-error" role="alert">{current.error} {!current.rows.length && <button type="button" className="v2-button secondary" onClick={() => void load()}>Tekrar dene</button>}</p>}
     {!loading && !current.error && !current.rows.length && <p className="v2-muted">Yaklaşan veya onay bekleyen randevu bulunmuyor.</p>}
     {!loading && current.rows.map(a => <article key={a.id} style={{borderTop:"1px solid #ffffff22",padding:"16px 0",display:"grid",gap:8}}>
       <strong>{fmt(a.starts_at)} · {Math.round((Date.parse(a.ends_at)-Date.parse(a.starts_at))/60000)} dk</strong>
       <span className="v2-muted">{coach ? personName(a.athlete_id) : personName(a.coach_id)} · {a.status==="pending" ? "Koç onayı bekliyor" : "Onaylandı"}</span>
       {a.notes && <p className="v2-muted">{a.notes}</p>}
       <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
         {coach && a.status === "pending" && <>{Date.parse(a.starts_at) > Date.now() && <button type="button" className="v2-button" disabled={busy} onClick={()=>action(a.id,"approve")}>Onayla</button>}<button type="button" className="v2-button secondary" disabled={busy} onClick={()=>action(a.id,"reject")}>Reddet</button></>}
         {Date.parse(a.starts_at) > Date.now() && <button type="button" className="v2-button secondary" disabled={busy} onClick={()=>action(a.id,"cancel")}>İptal et</button>}
       </div>
     </article>)}
     {!loading && current.hasMore && <button type="button" className="v2-button secondary" disabled={busy || paging.upcoming} onClick={()=>void loadMore("upcoming")}>{paging.upcoming ? "Yükleniyor…" : "Daha fazla yaklaşan randevu"}</button>}
   </section>
   {!loading && <section className="v2-card">
     <h2>Randevu geçmişi</h2>
     {history.error && <p className="v2-error" role="alert">{history.error} {!history.rows.length && <button type="button" className="v2-button secondary" onClick={() => void load()}>Tekrar dene</button>}</p>}
     {!history.error && !history.rows.length && <p className="v2-muted">Geçmiş randevu yok.</p>}
     {history.rows.map(a => <div key={a.id}>
       <p className="v2-muted">{fmt(a.starts_at)} · {coach ? personName(a.athlete_id) : personName(a.coach_id)} · {ptHistoryStatus(a.status)}</p>
       {coach && a.status === "pending" && <button type="button" className="v2-button secondary" disabled={busy} onClick={()=>action(a.id,"reject")}>Talebi reddet</button>}
     </div>)}
     {history.hasMore && <button type="button" className="v2-button secondary" disabled={busy || paging.history} onClick={()=>void loadMore("history")}>{paging.history ? "Yükleniyor…" : "Daha eski randevular"}</button>}
   </section>}
 </div>;
}
