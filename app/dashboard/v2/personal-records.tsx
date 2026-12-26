"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";
import {useCallback,useEffect,useMemo,useState} from "react";
import {createClient} from "@/utils/supabase/client";
type SetRow={session_id:string;exercise_id:string;exercise_name:string;weight_kg:number;reps:number;updated_at:string};
type SessionRow={id:string;completed_at:string|null};
type Point={date:string;weight:number;reps:number;estimated:number};
type RecordRow={name:string;best:Point;history:Point[];maxWeight:number;maxReps:number};
const oneRm=(w:number,r:number)=>r<=12?w*(1+r/30):0;
const number=(n:number)=>new Intl.NumberFormat("tr-TR",{maximumFractionDigits:1}).format(n);
export function PersonalRecords({athleteId,coachId}:{athleteId:string;coachId?:string}){
 const ui=useUiLanguage();

 const [rows,setRows]=useState<SetRow[]>([]);
 const [sessions,setSessions]=useState<SessionRow[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [selected,setSelected]=useState("");
 const load=useCallback(async()=>{
  const db=createClient();
  const [a,b]=await Promise.all([
   db.from("workout_sessions").select("id,completed_at").eq("athlete_id",athleteId).not("completed_at","is",null).order("completed_at",{ascending:false}).limit(500),
   db.from("workout_sets").select("session_id,exercise_id,exercise_name,weight_kg,reps,updated_at").eq("athlete_id",athleteId).eq("completed",true).order("updated_at",{ascending:false}).limit(4000)
  ]);
  if(a.error||b.error)throw new Error(a.error?.message||b.error?.message||"Kişisel rekorlar yüklenemedi.");
  setSessions((a.data||[]) as SessionRow[]);setRows((b.data||[]) as SetRow[]);
 },[athleteId]);
 useEffect(()=>{let alive=true;setLoading(true);void load().catch(e=>{if(alive)setError(e.message);}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false};},[load]);
 const records=useMemo(()=>{
  const completed=new Map(sessions.map(s=>[s.id,s.completed_at||""]));
  const byName=new Map<string,RecordRow>();
  for(const s of rows){
   const date=completed.get(s.session_id);
   if(!date||!Number.isFinite(s.weight_kg)||s.weight_kg<=0||s.reps<1||s.reps>100)continue;
   // Exercise IDs are regenerated when a plan is copied; use normalized exact name across plans.
   const key=s.exercise_name.trim().toLocaleLowerCase("tr-TR");
   if(!key)continue;
   const p:Point={date,weight:Number(s.weight_kg),reps:Number(s.reps),estimated:oneRm(Number(s.weight_kg),Number(s.reps))};
   const old=byName.get(key);
   if(!old)byName.set(key,{name:s.exercise_name,best:p,maxWeight:p.weight,maxReps:p.reps,history:[p]});
   else {old.history.push(p);old.maxWeight=Math.max(old.maxWeight,p.weight);old.maxReps=Math.max(old.maxReps,p.reps);if(p.estimated>old.best.estimated || (p.estimated===old.best.estimated&&p.weight>old.best.weight))old.best=p;}
  }
  return [...byName.entries()].map(([key,v])=>({key,...v,history:v.history.sort((a,b)=>a.date.localeCompare(b.date))})).sort((a,b)=>a.name.localeCompare(b.name,"tr"));
 },[rows,sessions]);
 const current=records.find(r=>r.key===selected)||records[0];
 return <section className="v2-card" aria-label={ui("Kişisel rekorlar")}>
  <div className="v2-section-heading"><div><p style={{letterSpacing:".12em",color:"#d4b77c",fontSize:12}}>UNDEFINED · PERFORMANCE</p><h2>{""+ui("Kişisel Rekorlar")+""}</h2></div><button type="button" className="v2-button secondary" onClick={()=>{setError("");void load().catch(e=>setError(e.message));}}>{""+ui("Yenile")+""}</button></div>
  <p className="v2-muted">{coachId?ui("Sporcunun"):ui("Senin")}{" "+ui("yalnızca tamamlanan antrenmanlardan alınan gerçek setlerin. Tahmini 1RM, 1–12 tekrar aralığında Epley formülüyle hesaplanır.")+""}</p>
  {loading?<p className="v2-muted">{""+ui("Rekorlar hesaplanıyor…")+""}</p>:records.length===0?<p className="v2-muted">{""+ui("Tamamlanmış ağırlıklı set bulunmadı. İlk antrenmanından sonra rekorların burada görünecek.")+""}</p>:<>
   <label className="v2-field">{""+ui("Hareket seç")+""}<select className="v2-input" value={current?.key||""} onChange={e=>setSelected(e.target.value)}>{records.map(r=><option key={r.key} value={r.key}>{r.name}</option>)}</select></label>
   {current&&<><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:12,marginTop:15}}>
    {[["En yüksek ağırlık",number(current.maxWeight)+" kg"],["En çok tekrar",String(current.maxReps)],["Tahmini 1RM",current.best.estimated>0?number(current.best.estimated)+" kg":"—"]].map(([label,value])=><div key={label} style={{background:"#d4b77c12",border:"1px solid #d4b77c35",borderRadius:14,padding:15}}><p className="v2-muted" style={{margin:0}}>{label}</p><strong style={{fontSize:24,color:"#e6d0a0"}}>{value}</strong></div>)}
   </div><h3 style={{marginTop:20}}>{""+ui("Son performanslar")+""}</h3>
   <div style={{display:"grid",gap:7}}>{current.history.slice(-8).reverse().map((p,i)=><div key={p.date+i} style={{display:"flex",justifyContent:"space-between",borderBottom:"1px solid #ffffff18",padding:"8px 0",gap:12}}><span className="v2-muted">{new Date(p.date).toLocaleDateString("tr-TR")}</span><strong>{number(p.weight)} kg × {p.reps}{" "+ui("tekrar")+""}</strong></div>)}</div></>}
  </>}
  {error&&<p role="alert" className="v2-error">{ui(error)}</p>}
 </section>;
}

