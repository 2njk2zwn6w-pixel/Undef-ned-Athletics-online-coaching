"use client";
import {useCallback,useEffect,useState} from "react";
import {createClient} from "@/utils/supabase/client";
type Payload={kg?:number;reps?:number;done?:boolean;weight?:number;waist?:number;notes?:string};
type Log={log_date:string;payload:Payload;entry_key:string};
const today=()=>new Date().toLocaleDateString("sv-SE");
function useLog(kind:string,key:string){
 const [history,setHistory]=useState<Log[]>([]);
 const [status,setStatus]=useState("");
 const [busy,setBusy]=useState(false);
 const [ready,setReady]=useState(false);
 const [date,setDate]=useState("");
 useEffect(()=>{let active=true;const load=async()=>{try{const db=createClient();const {data:{user}}=await db.auth.getUser();if(!user)throw Error("Oturum bulunamadı");const d=today();const {data,error}=await db.from("ua_v2_logs").select("log_date,payload,entry_key").eq("athlete_id",user.id).eq("kind",kind).eq("entry_key",key).order("log_date",{ascending:false}).limit(100);if(error)throw error;if(active){setHistory(data??[]);setDate(d);setReady(true);}}catch{if(active)setStatus("Takip verileri yüklenemedi. V2 veritabanı kurulumu gerekli olabilir.");}};void load();return()=>{active=false};},[kind,key]);
 async function save(payload:Payload){setBusy(true);setStatus("");try{const db=createClient();const {data:{user}}=await db.auth.getUser();if(!user)throw Error("Oturum bulunamadı");const {error}=await db.from("ua_v2_logs").upsert({athlete_id:user.id,kind,entry_key:key,log_date:date,payload,updated_at:new Date().toISOString()},{onConflict:"athlete_id,kind,entry_key,log_date"});if(error)throw error;setHistory(h=>[{log_date:date,payload,entry_key:key},...h.filter(x=>x.log_date!==date)]);setStatus("Kaydedildi");return true;}catch{setStatus("Kaydedilemedi. Tekrar dene.");return false;}finally{setBusy(false)}}
 return {history,status,busy,ready,date,save};
}
function SetRow({entry,index,onVolume}:{entry:string;index:number;onVolume:(index:number,volume:number,done:boolean)=>void}){
 const log=useLog("set",entry);const [kg,setKg]=useState("");const [reps,setReps]=useState("");
 const current=log.history.find(x=>x.log_date===log.date);
 useEffect(()=>{if(current){setKg(String(current.payload.kg??""));setReps(String(current.payload.reps??""));}},[current]);
 useEffect(()=>{onVolume(index,(current?.payload.kg??0)*(current?.payload.reps??0),current?.payload.done===true);},[current,index,onVolume]);
 const previous=log.history.find(x=>x.log_date!==log.date);
 const best=Math.max(0,...log.history.filter(x=>x.log_date!==log.date).map(x=>x.payload.kg??0));
 return <div className="ua-set"><form onSubmit={e=>{e.preventDefault();void log.save({kg:Number(kg),reps:Number(reps),done:true});}}><b>{index+1}</b><label>Kg<input required type="number" min="0" max="2000" step="0.25" value={kg} onChange={e=>setKg(e.target.value)}/></label><label>Tekrar<input required type="number" min="1" max="1000" step="1" value={reps} onChange={e=>setReps(e.target.value)}/></label><button className="secondary-btn" disabled={!log.ready||log.busy}>{current&&Number(kg)===current.payload.kg&&Number(reps)===current.payload.reps?"✓":"Kaydet"}</button></form>{current&&best>0&&(current.payload.kg??0)>best&&<small style={{color:"var(--gold)"}}>Yeni set ağırlık rekoru!</small>}{best>0&&<small>Önceki en yüksek: {best} kg</small>}{previous&&<small>Önceki: {previous.payload.kg} kg × {previous.payload.reps}</small>}<small role="status">{log.status}</small></div>
}
export function ExerciseTracker({entry,sets}:{entry:string;sets:number}){
 const count=Number.isInteger(sets)?Math.max(1,Math.min(sets,30)):1;
 const [volumes,setVolumes]=useState<Record<number,{volume:number;done:boolean}>>({});
 const onVolume=useCallback((index:number,volume:number,done:boolean)=>setVolumes(v=>({...v,[index]:{volume,done}})),[]);
 const completed=Object.values(volumes).filter(v=>v.done).length;
 const volume=Object.values(volumes).reduce((sum,v)=>sum+v.volume,0);
 const [until,setUntil]=useState(0);const [remaining,setRemaining]=useState(0);
 useEffect(()=>{if(!until)return;const tick=()=>setRemaining(Math.max(0,Math.ceil((until-Date.now())/1000)));tick();const t=setInterval(tick,500);return()=>clearInterval(t);},[until]);
 return <div className="ua-tracker"><small>{completed}/{count} set tamamlandı · {volume.toLocaleString("tr-TR")} kg hacim</small><progress max={count} value={completed} style={{width:"100%",accentColor:"var(--gold)"}}/>{Array.from({length:count},(_,i)=><SetRow key={i} index={i} entry={entry+":"+i} onVolume={onVolume}/>)}<button type="button" className="secondary-btn" onClick={()=>setUntil(Date.now()+90000)}>{remaining>0?"Dinlenme: "+remaining+" sn":"90 sn dinlenme başlat"}</button></div>
}
export function MealTracker({entry}:{entry:string}){const log=useLog("meal",entry);const done=log.history.find(x=>x.log_date===log.date)?.payload.done===true;return <div className="ua-tracker"><button className={done?"secondary-btn":"primary-btn"} disabled={!log.ready||log.busy} onClick={()=>void log.save({done:!done})}>{done?"✓ Öğün tamamlandı · Geri al":"Öğünü tamamla"}</button><small role="status">{log.status}</small></div>}
export function CheckIn(){const log=useLog("checkin","weekly");const [weight,setWeight]=useState("");const [waist,setWaist]=useState("");const [notes,setNotes]=useState("");return <div className="card ua-tracker"><div className="kicker">GELİŞİM TAKİBİ</div><h3>Haftalık kontrol</h3><form onSubmit={e=>{e.preventDefault();void log.save({weight:Number(weight),waist:Number(waist),notes});}}><label>Kilo (kg)<input required type="number" min="1" max="500" step=".1" value={weight} onChange={e=>setWeight(e.target.value)}/></label><label>Bel (cm)<input required type="number" min="1" max="300" step=".1" value={waist} onChange={e=>setWaist(e.target.value)}/></label><label>Notlar<textarea value={notes} onChange={e=>setNotes(e.target.value)}/></label><button className="primary-btn" disabled={!log.ready||log.busy}>Kontrolü kaydet</button></form><p role="status">{log.status}</p><h4>Kilo ve bel değişimi</h4><Trend history={log.history} field="weight" unit="kg"/><Trend history={log.history} field="waist" unit="cm"/><h4>Geçmiş kontroller</h4>{log.history.map(h=><p key={h.log_date}>{h.log_date} · {h.payload.weight} kg · {h.payload.waist} cm</p>)}</div>}
export function CoachTracking({athleteId}:{athleteId:string}){const [logs,setLogs]=useState<(Log&{kind:string})[]>([]);const [status,setStatus]=useState("");async function load(){setStatus("Yükleniyor...");try{const {data,error}=await createClient().from("ua_v2_logs").select("kind,entry_key,log_date,payload").eq("athlete_id",athleteId).order("log_date",{ascending:false}).limit(100);if(error)throw error;setLogs(data??[]);setStatus(data?.length?"":"Henüz kayıt yok.");}catch{setStatus("Kayıtlar yüklenemedi.");}}return <details className="ua-day-card"><summary>Performans ve kontrol geçmişi</summary><button type="button" className="secondary-btn" onClick={()=>void load()}>Kayıtları getir</button><p role="status">{status}</p>{logs.map((l,i)=><div className="athlete-row" key={i}><small>{l.log_date}</small><span>{l.kind==="set"?l.entry_key.split(":").slice(-3,-1).join(" · ")+" · "+l.payload.kg+" kg × "+l.payload.reps:l.kind==="meal"?(l.payload.done?"Öğün tamamlandı":"Öğün tamamlanmadı"):l.payload.weight+" kg · "+l.payload.waist+" cm · "+(l.payload.notes??"")}</span></div>)}</details>}

function Trend({history,field,unit}:{history:Log[];field:"weight"|"waist";unit:string}){
 const points=history.filter(h=>typeof h.payload[field]==="number").slice(0,12).reverse();
 if(points.length<2)return <small>{unit}: Grafik için en az iki kontrol gerekli.</small>;
 const values=points.map(p=>p.payload[field]!);const low=Math.min(...values)-1;const high=Math.max(...values)+1;
 const xy=values.map((v,i)=>[20+i*280/(values.length-1),100-(v-low)*80/(high-low)]);
 return <div><svg viewBox="0 0 320 120" width="100%" role="img" aria-label={unit+" değişim grafiği"}><polyline fill="none" stroke="var(--gold)" strokeWidth="2.5" points={xy.map(p=>p.join(",")).join(" ")}/>{xy.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="3" fill="var(--gold)"/>)}</svg><div style={{display:"flex",justifyContent:"space-between"}}><small>{points[0].log_date} · {values[0]} {unit}</small><small>{points[points.length-1].log_date} · {values[values.length-1]} {unit}</small></div><p>Değişim: {(values[values.length-1]-values[0]).toFixed(1)} {unit}</p></div>
}
