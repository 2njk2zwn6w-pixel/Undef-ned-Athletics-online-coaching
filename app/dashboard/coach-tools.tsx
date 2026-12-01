"use client";

import {CoachTracking} from "./tracking";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";

type Athlete = { id: string; email: string | null; full_name: string | null };

type Exercise = { name: string; sets: number; reps: string; rir: number };
type Day = { day: string; exercises: Exercise[] };
type Meal = { meal: string; foods: {name:string; amount:string}[] };
const exercise = (): Exercise => ({name:"",sets:3,reps:"8-12",rir:2});
const field = {width:"100%",minWidth:0,boxSizing:"border-box" as const,background:"#151515",color:"#f5f5f5",border:"1px solid #444",borderRadius:8,padding:10};
function AthleteCard({ athlete }: { athlete: Athlete }) {
  const [expanded,setExpanded]=useState(false);
  const [kind,setKind]=useState<"training"|"nutrition">("training");
  const [title,setTitle]=useState("");
  const [editing,setEditing]=useState<string|null>(null);
  const [plans,setPlans]=useState<{id:string;title:string;plan_data:unknown;kind:"training"|"nutrition";calories?:number;protein_g?:number;carbs_g?:number;fats_g?:number}[]>([]);
  async function loadPlans(){const db=createClient();const {data:{user}}=await db.auth.getUser();if(!user)return;const [t,n]=await Promise.all([db.from("training_plans").select("id,title,plan_data").eq("athlete_id",athlete.id).eq("coach_id",user.id).order("created_at",{ascending:false}),db.from("nutrition_plans").select("id,title,plan_data,calories,protein_g,carbs_g,fats_g").eq("athlete_id",athlete.id).eq("coach_id",user.id).order("created_at",{ascending:false})]);if(t.error||n.error){setMessage("Programlar yüklenemedi.");return;}setPlans([...(t.data??[]).map(p=>({...p,kind:"training" as const})),...(n.data??[]).map(p=>({...p,kind:"nutrition" as const}))]);}
  function openPlan(p:typeof plans[number],copy:boolean){if(!Array.isArray(p.plan_data)){setMessage("Bu program eski formatta.");return;}setKind(p.kind);setTitle(p.title+(copy?" - Kopya":""));setEditing(copy?null:p.id);if(p.kind==="training")setDays(p.plan_data as Day[]);else{setMeals(p.plan_data as Meal[]);setMacros({calories:String(p.calories??""),protein_g:String(p.protein_g??""),carbs_g:String(p.carbs_g??""),fats_g:String(p.fats_g??"")});}setMessage("");}
  useEffect(()=>{if(expanded)void loadPlans();},[expanded]);
  const [days,setDays]=useState<Day[]>([{day:"Gün 1",exercises:[exercise()]}]);
  const [meals,setMeals]=useState<Meal[]>([{meal:"Öğün 1",foods:[{name:"",amount:""}]}]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [macros,setMacros]=useState({calories:"",protein_g:"",carbs_g:"",fats_g:""});
  function editExercise(i:number,j:number,patch:Partial<Exercise>){setDays(prev=>prev.map((d,k)=>k===i?{...d,exercises:d.exercises.map((x,l)=>l===j?{...x,...patch}:x)}:d));}
  async function save(e:FormEvent){
    e.preventDefault();setBusy(true);setMessage("");
    try {
      if(!title.trim())throw new Error("Program adı gerekli.");
      if(kind==="training" && (!days.length || days.some(d=>!d.day.trim()||!d.exercises.length||d.exercises.some(x=>!x.name.trim()||!x.reps.trim()||!Number.isInteger(x.sets)||x.sets<1||!Number.isFinite(x.rir)||x.rir<0))))throw new Error("Gün ve egzersiz bilgilerini tamamla.");
      if(kind==="nutrition" && (!meals.length||meals.some(m=>!m.meal.trim()||!m.foods.length||m.foods.some(x=>!x.name.trim()||!x.amount.trim()))))throw new Error("Öğün ve besin bilgilerini tamamla.");
      const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();
      if(!user)throw new Error("Oturum bulunamadı.");
      const base={coach_id:user.id,athlete_id:athlete.id,title:title.trim(),is_active:true};
      const result=kind==="training"
        ? (editing ? await supabase.from("training_plans").update({...base,plan_data:days}).eq("id",editing).eq("coach_id",user.id).eq("athlete_id",athlete.id).select("id").single() : await supabase.from("training_plans").insert({...base,plan_data:days}))
        : (editing ? await supabase.from("nutrition_plans").update({...base,plan_data:meals,calories:macros.calories?Number(macros.calories):null,protein_g:macros.protein_g?Number(macros.protein_g):null,carbs_g:macros.carbs_g?Number(macros.carbs_g):null,fats_g:macros.fats_g?Number(macros.fats_g):null}).eq("id",editing).eq("coach_id",user.id).eq("athlete_id",athlete.id).select("id").single() : await supabase.from("nutrition_plans").insert({...base,plan_data:meals,calories:macros.calories?Number(macros.calories):null,protein_g:macros.protein_g?Number(macros.protein_g):null,carbs_g:macros.carbs_g?Number(macros.carbs_g):null,fats_g:macros.fats_g?Number(macros.fats_g):null}));
      if(result.error)throw result.error;
      setMessage("Program kaydedildi.");setTitle("");setEditing(null);await loadPlans();
    }catch(err){setMessage("Kaydedilemedi: "+(err&&typeof err==="object"&&"message" in err?String(err.message):String(err)));}finally{setBusy(false);}
  }
  return <article className="athlete-row" style={{display:"block",padding:16,marginTop:12}}>
    <button type="button" className="ua-athlete-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}><span className="avatar">{(athlete.full_name||athlete.email||"S").slice(0,2).toUpperCase()}</span><span className="ua-athlete-name"><strong>{athlete.full_name||"İsimsiz sporcu"}</strong><small>{athlete.email}</small></span><span className="ua-open">{expanded?"Kapat":"Program yönet →"}</span></button>
    <div hidden={!expanded} className="ua-editor">
    {expanded&&<CoachTracking athleteId={athlete.id}/>}
    <div className="ua-tabs" style={{display:"flex",gap:8,marginTop:12}}>{(["training","nutrition"] as const).map(k=><button key={k} type="button" disabled={busy} className={kind===k?"primary-btn":"secondary-btn"} onClick={()=>{setKind(k);setEditing(null);setTitle("");setMessage("");}}>{k==="training"?"Antrenman":"Beslenme"}</button>)}</div>
    <details className="ua-day-card"><summary>Mevcut programlar ({plans.length})</summary>{plans.map(p=><div key={p.id} className="athlete-row"><span>{p.title} · {p.kind==="training"?"Antrenman":"Beslenme"}</span><button type="button" disabled={busy} className="secondary-btn" onClick={()=>openPlan(p,false)}>Düzenle</button><button type="button" disabled={busy} className="secondary-btn" onClick={()=>openPlan(p,true)}>Kopyala</button></div>)}</details>
    {editing&&<p>Program düzenleniyor. <button type="button" className="secondary-btn" onClick={()=>{setEditing(null);setTitle("");}}>İptal</button></p>}
    <form onSubmit={save} style={{display:"grid",gap:12,marginTop:12}}>
      <label>Program adı<input style={field} required value={title} onChange={e=>setTitle(e.target.value)}/></label>
      {kind==="training"?<>
        {days.map((d,i)=><div key={i} style={{border:"1px solid #444",borderRadius:12,padding:12,display:"grid",gap:10}}>
          <label>Gün adı<input style={field} required value={d.day} onChange={e=>setDays(prev=>prev.map((v,k)=>k===i?{...v,day:e.target.value}:v))}/></label>
          {d.exercises.map((x,j)=><div key={j} style={{display:"grid",gap:8,borderBottom:"1px solid #333",paddingBottom:10}}>
            <label>Egzersiz<input style={field} required placeholder="Örn. Bench Press" value={x.name} onChange={e=>editExercise(i,j,{name:e.target.value})}/></label>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8}}>
              <label>Set<input style={field} type="number" min={1} required value={x.sets} onChange={e=>editExercise(i,j,{sets:Number(e.target.value)})}/></label>
              <label>Tekrar<input style={field} required value={x.reps} onChange={e=>editExercise(i,j,{reps:e.target.value})}/></label>
              <label>RIR<input style={field} type="number" min={0} required value={x.rir} onChange={e=>editExercise(i,j,{rir:Number(e.target.value)})}/></label>
            </div>
            <button type="button" className="secondary-btn" disabled={d.exercises.length===1} onClick={()=>setDays(prev=>prev.map((v,k)=>k===i?{...v,exercises:v.exercises.filter((_,l)=>l!==j)}:v))}>Egzersizi sil</button>
          </div>)}
          <button type="button" className="secondary-btn" onClick={()=>setDays(prev=>prev.map((v,k)=>k===i?{...v,exercises:[...v.exercises,exercise()]}:v))}>+ Egzersiz ekle</button>
          <button type="button" className="secondary-btn" disabled={days.length===1} onClick={()=>setDays(prev=>prev.filter((_,k)=>k!==i))}>Günü sil</button>
        </div>)}
        <button type="button" className="secondary-btn" onClick={()=>setDays(prev=>[...prev,{day:"Gün "+(prev.length+1),exercises:[exercise()]}])}>+ Gün ekle</button>
      </>:<>
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8}}>{(["calories","protein_g","carbs_g","fats_g"] as const).map((k,i)=><label key={k}>{["Kalori","Protein (g)","Karbonhidrat (g)","Yağ (g)"][i]}<input style={field} type="number" min={0} step="any" value={macros[k]} onChange={e=>setMacros(prev=>({...prev,[k]:e.target.value}))}/></label>)}</div>
        {meals.map((m,i)=><div key={i} style={{border:"1px solid #444",borderRadius:12,padding:12,display:"grid",gap:10}}>
          <label>Öğün adı<input style={field} required value={m.meal} onChange={e=>setMeals(prev=>prev.map((v,k)=>k===i?{...v,meal:e.target.value}:v))}/></label>
          {m.foods.map((f,j)=><div key={j} style={{display:"grid",gap:8}}>{(["name","amount"] as const).map((k,l)=><label key={k}>{l===0?"Besin":"Miktar"}<input style={field} required placeholder={l===0?"Pirinç":"100 g"} value={f[k]} onChange={e=>setMeals(prev=>prev.map((v,a)=>a===i?{...v,foods:v.foods.map((b,c)=>c===j?{...b,[k]:e.target.value}:b)}:v))}/></label>)}<button type="button" className="secondary-btn" disabled={m.foods.length===1} onClick={()=>setMeals(prev=>prev.map((v,k)=>k===i?{...v,foods:v.foods.filter((_,l)=>l!==j)}:v))}>Besini sil</button></div>)}
          <button type="button" className="secondary-btn" onClick={()=>setMeals(prev=>prev.map((v,k)=>k===i?{...v,foods:[...v.foods,{name:"",amount:""}]}:v))}>+ Besin ekle</button>
          <button type="button" className="secondary-btn" disabled={meals.length===1} onClick={()=>setMeals(prev=>prev.filter((_,k)=>k!==i))}>Öğünü sil</button>
        </div>)}
        <button type="button" className="secondary-btn" onClick={()=>setMeals(prev=>[...prev,{meal:"Öğün "+(prev.length+1),foods:[{name:"",amount:""}]}])}>+ Öğün ekle</button>
      </>}
      <button className="primary-btn" disabled={busy}>{busy?"Kaydediliyor...":"Programı kaydet"}</button>
    </form>{message&&<p className="form-message" role="status">{message}</p>}
  </div></article>;
}

export default function CoachTools() {
  const [search,setSearch]=useState(""); const [adding,setAdding]=useState(false);
  const [email,setEmail]=useState(""); const [athletes,setAthletes]=useState<Athlete[]>([]); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState(false);
  async function loadAthletes(){const supabase=createClient();const {data:links,error:le}=await supabase.from("athlete_coaches").select("athlete_id").order("created_at",{ascending:false});if(le){setMessage(le.message);setError(true);return;}const ids=(links??[]).map(x=>x.athlete_id);if(!ids.length){setAthletes([]);return;}const {data,error:pe}=await supabase.from("profiles").select("id,email,full_name").in("id",ids);if(pe){setMessage(pe.message);setError(true);return;}setAthletes(data??[]);}
  useEffect(()=>{void loadAthletes();},[]);
  async function addAthlete(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");setError(false);const supabase=createClient();const {error:rpcError}=await supabase.rpc("coach_add_athlete_by_email",{target_email:email.trim()});if(rpcError){setMessage(rpcError.message);setError(true);}else{setMessage("Sporcu hesabına bağlandı.");setEmail("");await loadAthletes();}setBusy(false);}
  return <section className="section ua-coach"><div className="section-heading"><div><div className="kicker">SPORCU YÖNETİMİ</div><h2>Sporcularım</h2></div><span className="count-pill">{athletes.length} sporcu</span></div>
    <div className="ua-toolbar"><input aria-label="Sporcu ara" placeholder="İsim veya e-posta ile ara" value={search} onChange={e=>setSearch(e.target.value)}/><button type="button" className="primary-btn" aria-expanded={adding} onClick={()=>setAdding(v=>!v)}>{adding?"Kapat":"+ Sporcu ekle"}</button></div>
    <form hidden={!adding} className="athlete-form" onSubmit={addAthlete}><label htmlFor="athlete-email">Sporcunun kayıtlı e-posta adresi</label><div className="form-row"><input id="athlete-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="sporcu@email.com"/><button className="primary-btn" disabled={busy}>{busy?"Ekleniyor...":"Sporcu ekle"}</button></div><p className="note">Sporcunun önce kendi hesabını oluşturmuş olması gerekir.</p></form>
    {message&&<p className={error?"form-message error":"form-message"} role="status">{message}</p>}
    {!athletes.length?<div className="empty-state">Henüz sporcu eklenmedi.</div>:<div className="athlete-list">{athletes.filter(a=>`${a.full_name??""} ${a.email??""}`.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr"))).map(a=><AthleteCard key={a.id} athlete={a}/>)}</div>}
  </section>;
}
