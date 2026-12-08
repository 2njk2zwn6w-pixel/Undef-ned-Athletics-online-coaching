"use client";
import {useCallback,useEffect,useMemo,useState} from "react";
import {createClient} from "@/utils/supabase/client";

type Athlete={id:string;full_name:string|null;email?:string|null};
type Check={athlete_id:string;id:string;check_in_date:string;status:string};
type Session={athlete_id:string;completed_at:string|null};
type Request={id:string;athlete_id:string;applicant_name:string;amount_try:number;status:string;created_at:string;reviewed_at:string|null;current_ends_at:string|null};
const money=(n:number)=>new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY",maximumFractionDigits:0}).format(n);
const date=(d:string)=>new Date(d).toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul"});
const name=(id:string,athletes:Athlete[])=>athletes.find(a=>a.id===id)?.full_name||athletes.find(a=>a.id===id)?.email||"Sporcu";
export default function CoachCommandCenter({coachId,athletes,onAthlete,onTab,onOpenCheckin}:{coachId:string;athletes:Athlete[];onAthlete:(id:string)=>void;onTab:(tab:"progress"|"formcheck"|"athletes"|"messages")=>void;onOpenCheckin:(athleteId:string,checkinId:string)=>void}){
 const [checks,setChecks]=useState<Check[]>([]);const [sessions,setSessions]=useState<Session[]>([]);const [requests,setRequests]=useState<Request[]>([]);
 const [unread,setUnread]=useState(0);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{
  const db=createClient();
  const since=new Date(Date.now()-30*86400000).toISOString();
  const [c,s,r,m]=await Promise.all([
   db.from("check_ins").select("id,athlete_id,check_in_date,status").eq("coach_id",coachId).eq("status","pending").order("check_in_date",{ascending:false}).limit(100),
   db.from("workout_sessions").select("athlete_id,completed_at").in("athlete_id",athletes.length?athletes.map(a=>a.id):["00000000-0000-0000-0000-000000000000"]).not("completed_at","is",null).gte("completed_at",since).order("completed_at",{ascending:false}).limit(1000),
   db.rpc("ua_admin_student_coaching_queue"),
   db.from("messages").select("id",{count:"exact",head:true}).eq("receiver_id",coachId).is("read_at",null)
  ]);
  if(c.error||s.error||r.error||m.error)throw new Error(c.error?.message||s.error?.message||r.error?.message||m.error?.message||"Komuta Merkezi yüklenemedi.");
  setChecks((c.data||[]) as Check[]);setSessions((s.data||[]) as Session[]);setRequests((r.data||[]) as Request[]);setUnread(m.count||0);
 },[coachId,athletes]);
 useEffect(()=>{let ok=true;setLoading(true);void load().catch(e=>{if(ok)setError(e.message);}).finally(()=>{if(ok)setLoading(false);});return()=>{ok=false};},[load]);
 const seven=Date.now()-7*86400000;const end=Date.now()+7*86400000;
 const completed=new Set(sessions.filter(x=>x.completed_at&&new Date(x.completed_at).getTime()>=seven).map(x=>x.athlete_id));
 const inactive=athletes.filter(a=>!completed.has(a.id));
 const ending=requests.filter(r=>r.current_ends_at&&new Date(r.current_ends_at).getTime()>=Date.now()&&new Date(r.current_ends_at).getTime()<=end&&r.status==="approved");
 const pending=requests.filter(r=>r.status==="pending");
 const paid=requests.filter(r=>r.status==="approved");
 const month=new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Istanbul"}).slice(0,7);
 const monthly=paid.filter(r=>(r.reviewed_at||r.created_at).slice(0,7)===month).reduce((n,r)=>n+Number(r.amount_try||0),0);
 const cards=[["Aktif sporcular",athletes.length,"athletes" as const],["Form kontrolü",checks.length,"formcheck" as const],["Son 7 gün kaydı yok",inactive.length,"athletes" as const],["7 gün içinde paket bitişi",ending.length,"athletes" as const]];
 return <section className="v2-card" aria-label="Koç Komuta Merkezi">
  <div className="v2-section-heading"><div><p style={{color:"#d4b77c",letterSpacing:".13em",fontSize:12}}>UNDEFINED · COACH CONTROL</p><h2>Koç Komuta Merkezi</h2></div><button type="button" className="v2-button secondary" onClick={()=>{setError("");void load().catch(e=>setError(e.message));}}>Yenile</button></div>
  <p className="v2-muted">Yalnızca sana bağlı sporcuların ve kendi koçluk satışların. Antrenman uyarıları son 7 gündeki tamamlanan kayıtları temel alır.</p>
  {loading?<p className="v2-muted">Koç verileri yükleniyor…</p>:<>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10}}>
    {cards.map(([title,count,tab])=><button type="button" key={title} onClick={()=>onTab(tab as "athletes"|"progress"|"formcheck")} style={{background:"#d4b77c12",border:"1px solid #d4b77c35",borderRadius:14,color:"inherit",textAlign:"left",padding:15,display:"grid",gap:8}}><span style={{color:"#c8bca4",fontSize:13}}>{title}</span><strong style={{fontSize:27,color:"#e6d0a0"}}>{count}</strong></button>)}
   </div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:10,marginTop:14}}>
    <div style={{border:"1px solid #ffffff22",borderRadius:12,padding:14}}><span className="v2-muted">Bu ay onaylanan paket tutarı</span><h3>{money(monthly)}</h3><small className="v2-muted">Gelir özeti; banka tahsilatı ve iadeler ayrıca kontrol edilmeli.</small></div>
    <div style={{border:"1px solid #ffffff22",borderRadius:12,padding:14}}><span className="v2-muted">Ödeme bekleyen başvurular</span><h3>{pending.length}</h3><button type="button" className="v2-button secondary" onClick={()=>onTab("athletes")}>Başvuruları yönet</button></div>
    <div style={{border:"1px solid #ffffff22",borderRadius:12,padding:14}}><span className="v2-muted">Okunmamış mesajlar</span><h3>{unread}</h3><button type="button" className="v2-button secondary" onClick={()=>onTab("messages")}>Mesajları aç</button></div>
   </div>
   {!!checks.length&&<div style={{marginTop:18}}><h3>İncelenmeyi bekleyen formlar</h3><p className="v2-muted">Öğrencinin adına dokun, formu aç ve geri bildirimini gönder.</p>{checks.slice(0,6).map(c=><button type="button" key={c.id} onClick={()=>onOpenCheckin(c.athlete_id,c.id)} style={{display:"flex",justifyContent:"space-between",width:"100%",padding:"11px 0",background:"none",color:"inherit",border:"0",borderBottom:"1px solid #ffffff22",textAlign:"left"}}><strong>{name(c.athlete_id,athletes)}</strong><small>{date(c.check_in_date)}</small></button>)}</div>}
   {!!inactive.length&&<div style={{marginTop:18}}><h3>Antrenman kaydı olmayanlar</h3><p className="v2-muted">Son 7 gün. Yeni başlayanlar ve dinlenme dönemleri için uyarı otomatik değerlendirmedir.</p>{inactive.slice(0,8).map(a=><button type="button" key={a.id} className="v2-button secondary" style={{margin:4}} onClick={()=>{onAthlete(a.id);onTab("progress");}}>{a.full_name||"Sporcu"}</button>)}</div>}
  </>}
  {error&&<p className="v2-error" role="alert">{error}</p>}
 </section>;
}
