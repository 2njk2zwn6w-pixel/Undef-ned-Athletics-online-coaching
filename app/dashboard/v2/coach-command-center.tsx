"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";
import {useCallback,useEffect,useRef,useState} from "react";
import {createClient} from "@/utils/supabase/client";
import {coachFollowUpWindow,deriveCoachFollowUps} from "@/lib/coaching/coach-followups";

type Athlete={id:string;full_name:string|null;email?:string|null;status?:string|null;start_date?:string|null};
type MealLog={athlete_id:string;log_date:string;payload:unknown};
type WeeklyCheck={athlete_id:string;check_in_date:string};
type NutritionPlan={athlete_id:string;is_active:boolean};
type Check={athlete_id:string;id:string;check_in_date:string;status:string;coach_viewed_at:string|null};
type Session={athlete_id:string;completed_at:string|null};
type Request={id:string;athlete_id:string;applicant_name:string;amount_try:number;status:string;created_at:string;reviewed_at:string|null;current_ends_at:string|null};
const money=(n:number)=>new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY",maximumFractionDigits:0}).format(n);
const date=(d:string)=>new Date(d).toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul"});
const name=(id:string,athletes:Athlete[])=>athletes.find(a=>a.id===id)?.full_name||athletes.find(a=>a.id===id)?.email||"Sporcu";
export default function CoachCommandCenter({coachId,athletes,nutritionPlans,onAthlete,onTab,onOpenCheckin}:{coachId:string;athletes:Athlete[];nutritionPlans:NutritionPlan[];onAthlete:(id:string)=>void;onTab:(tab:"progress"|"formcheck"|"athletes"|"messages")=>void;onOpenCheckin:(athleteId:string,checkinId:string)=>void}){
 const ui=useUiLanguage();

 const [checks,setChecks]=useState<Check[]>([]);const [sessions,setSessions]=useState<Session[]>([]);const [requests,setRequests]=useState<Request[]>([]);
 const [unread,setUnread]=useState(0);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const [markingId,setMarkingId]=useState<string|null>(null);
 const [mealLogs,setMealLogs]=useState<MealLog[]>([]);const [weeklyChecks,setWeeklyChecks]=useState<WeeklyCheck[]>([]);
 const [followUpError,setFollowUpError]=useState("");
 const [showPendingChecks,setShowPendingChecks]=useState(true);
 const lastFetchStarted=useRef(0);
 const load=useCallback(async()=>{
  lastFetchStarted.current=Date.now();
  const db=createClient();
  const since=new Date(Date.now()-30*86400000).toISOString();
  const [c,s,r,m]=await Promise.all([
   db.from("check_ins").select("id,athlete_id,check_in_date,status,coach_viewed_at").eq("coach_id",coachId).eq("status","pending").is("coach_viewed_at",null).order("check_in_date",{ascending:false}).limit(100),
   db.from("workout_sessions").select("athlete_id,completed_at").in("athlete_id",athletes.length?athletes.map(a=>a.id):["00000000-0000-0000-0000-000000000000"]).not("completed_at","is",null).gte("completed_at",since).order("completed_at",{ascending:false}).limit(1000),
   db.rpc("ua_admin_student_coaching_queue"),
   db.from("messages").select("id",{count:"exact",head:true}).eq("receiver_id",coachId).is("read_at",null)
  ]);
  if(c.error||s.error||r.error||m.error)throw new Error(c.error?.message||s.error?.message||r.error?.message||m.error?.message||"Komuta Merkezi yüklenemedi.");
  setChecks((c.data||[]) as Check[]);setSessions((s.data||[]) as Session[]);setRequests((r.data||[]) as Request[]);setUnread(m.count||0);
  // Non-critical follow-up telemetry must never block the main command center.
  const ids=athletes.filter(a=>a.status!=="inactive").map(a=>a.id);
  const window=coachFollowUpWindow();
  const hasPlans=nutritionPlans.some(p=>p.is_active&&ids.includes(p.athlete_id));
  if(!ids.length){setMealLogs([]);setWeeklyChecks([]);setFollowUpError("");return;}
  const [meals,weekly]=await Promise.all([
    hasPlans?db.from("ua_v2_logs").select("athlete_id,log_date,payload")
      .in("athlete_id",ids).eq("kind","meal").gte("log_date",window.threeDayStart).limit(2000)
      :Promise.resolve({data:[] as MealLog[],error:null}),
    db.from("check_ins").select("athlete_id,check_in_date")
      .eq("coach_id",coachId).gte("check_in_date",window.completedSunday).limit(2000)
  ]);
  if(meals.error||weekly.error){setFollowUpError("Öğrenci takip sinyalleri alınamadı.");setMealLogs([]);setWeeklyChecks([]);}
  else{setFollowUpError("");setMealLogs((meals.data||[]) as MealLog[]);setWeeklyChecks((weekly.data||[]) as WeeklyCheck[]);}
 },[coachId,athletes,nutritionPlans]);
 useEffect(()=>{let ok=true;setLoading(true);void load().catch(e=>{if(ok)setError(e.message);}).finally(()=>{if(ok)setLoading(false);});return()=>{ok=false};},[load]);
 useEffect(()=>{
  const refresh=()=>{if(document.visibilityState==="visible" && Date.now()-lastFetchStarted.current>30000)void load().catch(e=>setError(e.message));};
  window.addEventListener("focus",refresh);
  return()=>window.removeEventListener("focus",refresh);
 },[load]);
 async function markViewed(check:Check){
  if(markingId||check.coach_viewed_at)return;
  setMarkingId(check.id);setError("");
  const {data,error:failure}=await createClient().rpc("mark_checkin_viewed",{p_checkin_id:check.id});
  if(failure||!data){
   setError("Form görüntülendi olarak işaretlenemedi: "+(failure?.message||"Kayıt doğrulanamadı."));
  }else{
   setChecks(old=>old.filter(item=>item.id!==check.id));
  }
  setMarkingId(null);
 }
 const seven=Date.now()-7*86400000;const end=Date.now()+7*86400000;
 const completed=new Set(sessions.filter(x=>x.completed_at&&new Date(x.completed_at).getTime()>=seven).map(x=>x.athlete_id));
 const inactive=athletes.filter(a=>!completed.has(a.id));
 const ending=requests.filter(r=>r.current_ends_at&&new Date(r.current_ends_at).getTime()>=Date.now()&&new Date(r.current_ends_at).getTime()<=end&&r.status==="approved");
 const pending=requests.filter(r=>r.status==="pending");
 const paid=requests.filter(r=>r.status==="approved");
 const month=new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Istanbul"}).slice(0,7);
 const monthly=paid.filter(r=>(r.reviewed_at||r.created_at).slice(0,7)===month).reduce((n,r)=>n+Number(r.amount_try||0),0);
 const pendingChecks=checks.filter(check=>!check.coach_viewed_at);
 const followUps=deriveCoachFollowUps({athletes,completedSessions:sessions,mealLogs,
  activeMealPlans:nutritionPlans.filter(p=>p.is_active),checkins:weeklyChecks});
 const followUpGroups=[
  {title:"3 gündür antrenman kaydı yok",ids:followUps.noTrainingLog},
  {title:"3 gündür tamamlanan öğün kaydı yok",ids:followUps.noMealCompletionLog},
  {title:"Son tamamlanan Pazar Form Check eksik",ids:followUps.noSundayCheckin}
 ];
 const cards=[["Aktif sporcular",athletes.length,"athletes" as const],["Form kontrolü",pendingChecks.length,"formcheck" as const],["Son 7 gün kaydı yok",inactive.length,"athletes" as const],["7 gün içinde paket bitişi",ending.length,"athletes" as const]];
 return <section className="v2-card" aria-label={ui("Koç Komuta Merkezi")}>
  <div className="v2-section-heading"><div><p style={{color:"#d4b77c",letterSpacing:".13em",fontSize:12}}>UNDEFINED · COACH CONTROL</p><h2>{""+ui("Koç Komuta Merkezi")+""}</h2></div><button type="button" className="v2-button secondary" onClick={()=>{setError("");void load().catch(e=>setError(e.message));}}>{""+ui("Yenile")+""}</button></div>
  <p className="v2-muted">{""+ui("Yalnızca sana bağlı sporcuların ve kendi koçluk satışların. Antrenman uyarıları son 7 gündeki tamamlanan kayıtları temel alır.")+""}</p>
  {loading?<p className="v2-muted">{""+ui("Koç verileri yükleniyor…")+""}</p>:<>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10}}>
    {cards.map(([title,count,tab])=><button type="button" key={title} onClick={()=>{if(tab==="formcheck"){setShowPendingChecks(v=>!v);}else onTab(tab as "athletes"|"progress"|"formcheck");}} style={{background:"#d4b77c12",border:"1px solid #d4b77c35",borderRadius:14,color:"inherit",textAlign:"left",padding:15,display:"grid",gap:8}}><span style={{color:"#c8bca4",fontSize:13}}>{title}</span><strong style={{fontSize:27,color:"#e6d0a0"}}>{count}</strong>{tab==="formcheck"&&<small style={{color:"#e9cf94"}}>{showPendingChecks?ui("Bekleyen formları kapat ▲"):ui("Bekleyen formları göster ▼")}</small>}</button>)}
   </div>
   {showPendingChecks && !!pendingChecks.length&&<div id="ua-pending-checkins" style={{marginTop:16,padding:14,border:"1px solid #d4b77c55",borderRadius:14,background:"#d4b77c0b"}}><h3>{""+ui("Bekleyen Form Check ·")+" "}{pendingChecks.length}</h3><p className="v2-muted">{""+ui("Öğrenciye dokunarak formu açabilirsin. Gördüğün formu bu ekrandan da işaretleyebilirsin.")+""}</p>
    {pendingChecks.slice(0,20).map(check=><div key={check.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10,padding:"12px 0",borderBottom:"1px solid #ffffff22"}}>
     <button type="button" onClick={()=>onOpenCheckin(check.athlete_id,check.id)} style={{display:"grid",gap:5,flex:"1 1 180px",textAlign:"left",border:0,background:"none",color:"inherit",cursor:"pointer",padding:0}}>
      <strong>{name(check.athlete_id,athletes)}</strong><small className="v2-muted">{date(check.check_in_date)}{" "+ui("· Formu aç")+""}</small>
     </button>
     {check.coach_viewed_at
       ? <span role="status" style={{color:"#c9dfa4",fontSize:13,fontWeight:700}}>{""+ui("✓ Koç formu görüntüledi")+""}</span>
       : <button type="button" className="v2-button secondary" disabled={markingId===check.id} onClick={()=>void markViewed(check)}>{markingId===check.id?ui("İşaretleniyor…"):ui("✓ Forma baktım")}</button>}
    </div>)}
   </div>}
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:10,marginTop:14}}>
    <div style={{border:"1px solid #ffffff22",borderRadius:12,padding:14}}><span className="v2-muted">{""+ui("Bu ay onaylanan paket tutarı")+""}</span><h3>{money(monthly)}</h3><small className="v2-muted">{""+ui("Gelir özeti; banka tahsilatı ve iadeler ayrıca kontrol edilmeli.")+""}</small></div>
    <div style={{border:"1px solid #ffffff22",borderRadius:12,padding:14}}><span className="v2-muted">{""+ui("Ödeme bekleyen başvurular")+""}</span><h3>{pending.length}</h3><button type="button" className="v2-button secondary" onClick={()=>onTab("athletes")}>{""+ui("Başvuruları yönet")+""}</button></div>
    <div style={{border:"1px solid #ffffff22",borderRadius:12,padding:14}}><span className="v2-muted">{""+ui("Okunmamış mesajlar")+""}</span><h3>{unread}</h3><button type="button" className="v2-button secondary" onClick={()=>onTab("messages")}>{""+ui("Mesajları aç")+""}</button></div>
   </div>
   <details style={{marginTop:18,border:"1px solid #d4b77c35",borderRadius:14,padding:14}}>
    <summary style={{fontWeight:700,cursor:"pointer"}}>{""+ui("Öğrenci takip uyarıları ·")+" "}{followUpError?ui("Veri alınamadı"):followUpGroups.reduce((count,g)=>count+g.ids.length,0)}</summary>
    <p className="v2-muted">{""+ui("Yalnız aktif ve atanmış öğrenciler için kayıt eksikliği sinyalleri. Dinlenme, yeni başlangıç veya farklı planlar nedeniyle uyarılar kesin bir uyumsuzluk anlamına gelmez.")+""}</p>
    {followUpError?<p className="v2-error" role="alert">{ui(followUpError)}</p>:followUpGroups.map(group=><div key={group.title} style={{margin:"10px 0"}}>
      <strong>{ui(group.title)} · {group.ids.length}</strong>
      {group.ids.length?<div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:8}}>{group.ids.slice(0,12).map(id=><button type="button" className="v2-button secondary" key={id} onClick={()=>{onAthlete(id);onTab("progress");}}>{name(id,athletes)}</button>)}</div>:<p className="v2-muted">{""+ui("Bu kategoride eksik kayıt yok.")+""}</p>}
    </div>)}
   </details>
   {!!inactive.length&&<div style={{marginTop:18}}><h3>{""+ui("Antrenman kaydı olmayanlar")+""}</h3><p className="v2-muted">{""+ui("Son 7 gün. Yeni başlayanlar ve dinlenme dönemleri için uyarı otomatik değerlendirmedir.")+""}</p>{inactive.slice(0,8).map(a=><button type="button" key={a.id} className="v2-button secondary" style={{margin:4}} onClick={()=>{onAthlete(a.id);onTab("progress");}}>{a.full_name||"Sporcu"}</button>)}</div>}
  </>}
  {error&&<p className="v2-error" role="alert">{ui(error)}</p>}
 </section>;
}

