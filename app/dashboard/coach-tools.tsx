"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";

type Athlete = { id: string; email: string | null; full_name: string | null };

function AthleteCard({ athlete }: { athlete: Athlete }) {
  const [kind, setKind] = useState<"training"|"nutrition">("training");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState(kind==="training" ? '[{"day":"Pazartesi","exercises":[{"name":"Bench Press","sets":3,"reps":"8-10","rir":2}]}]' : '[{"meal":"Öğün 1","foods":[{"name":"Yumurta","amount":"3 adet"}]}]');
  const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
  const [cal,setCal]=useState(""); const [p,setP]=useState(""); const [c,setC]=useState(""); const [fat,setFat]=useState("");
  function changeKind(k:"training"|"nutrition"){setKind(k);setDetails(k==="training"?'[{"day":"Pazartesi","exercises":[{"name":"Bench Press","sets":3,"reps":"8-10","rir":2}]}]':'[{"meal":"Öğün 1","foods":[{"name":"Yumurta","amount":"3 adet"}]}]');}
  async function save(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{const data=JSON.parse(details);const supabase=createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error("Oturum bulunamadı.");if(kind==="training"){const {error}=await supabase.from("training_plans").insert({coach_id:user.id,athlete_id:athlete.id,title,plan_data:data,is_active:true});if(error)throw error;}else{const {error}=await supabase.from("nutrition_plans").insert({coach_id:user.id,athlete_id:athlete.id,title,plan_data:data,calories:cal?Number(cal):null,protein_g:p?Number(p):null,carbs_g:c?Number(c):null,fats_g:fat?Number(fat):null,is_active:true});if(error)throw error;}setMessage("Program kaydedildi.");setTitle("");}catch(err){const detail=err && typeof err==="object" && "message" in err ? String((err as {message:unknown}).message) : err instanceof Error ? err.message : String(err);setMessage(`Kaydedilemedi: ${detail}`);}finally{setBusy(false);}}
  return <article className="athlete-row" style={{display:"block",padding:"16px",marginTop:"12px"}}>
    <strong>{athlete.full_name||"İsimsiz sporcu"}</strong><small style={{display:"block"}}>{athlete.email}</small>
    <div style={{display:"flex",gap:8,marginTop:12}}><button type="button" className={kind==="training"?"primary-btn":"secondary-btn"} onClick={()=>changeKind("training")}>Antrenman</button><button type="button" className={kind==="nutrition"?"primary-btn":"secondary-btn"} onClick={()=>changeKind("nutrition")}>Beslenme</button></div>
    <form onSubmit={save} style={{display:"grid",gap:10,marginTop:12}}>
      <label>Program adı<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder={kind==="training"?"Örn. 4 Gün Upper/Lower":"Örn. Yağ kaybı beslenmesi"}/></label>
      {kind==="nutrition"&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}><input placeholder="Kalori" inputMode="numeric" value={cal} onChange={e=>setCal(e.target.value)}/><input placeholder="Protein (g)" inputMode="numeric" value={p} onChange={e=>setP(e.target.value)}/><input placeholder="Karbonhidrat (g)" inputMode="numeric" value={c} onChange={e=>setC(e.target.value)}/><input placeholder="Yağ (g)" inputMode="numeric" value={fat} onChange={e=>setFat(e.target.value)}/></div>}
      <label>{kind==="training"?"Günler, egzersizler, set/tekrar/RIR (JSON)":"Öğünler ve besinler (JSON)"}</label><textarea rows={7} value={details} onChange={e=>setDetails(e.target.value)} style={{width:"100%",fontFamily:"monospace"}}/>
      <button className="primary-btn" disabled={busy}>{busy?"Kaydediliyor...":"Programı kaydet"}</button>
    </form>{message&&<p className="form-message" role="status">{message}</p>}
  </article>;
}

export default function CoachTools() {
  const [email,setEmail]=useState(""); const [athletes,setAthletes]=useState<Athlete[]>([]); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState(false);
  async function loadAthletes(){const supabase=createClient();const {data:links,error:le}=await supabase.from("athlete_coaches").select("athlete_id").order("created_at",{ascending:false});if(le){setMessage(le.message);setError(true);return;}const ids=(links??[]).map(x=>x.athlete_id);if(!ids.length){setAthletes([]);return;}const {data,error:pe}=await supabase.from("profiles").select("id,email,full_name").in("id",ids);if(pe){setMessage(pe.message);setError(true);return;}setAthletes(data??[]);}
  useEffect(()=>{void loadAthletes();},[]);
  async function addAthlete(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");setError(false);const supabase=createClient();const {error:rpcError}=await supabase.rpc("coach_add_athlete_by_email",{target_email:email.trim()});if(rpcError){setMessage(rpcError.message);setError(true);}else{setMessage("Sporcu hesabına bağlandı.");setEmail("");await loadAthletes();}setBusy(false);}
  return <section className="section"><div className="section-heading"><div><div className="kicker">ATHLETE MANAGEMENT</div><h2>Sporcularım</h2></div><span className="count-pill">{athletes.length} sporcu</span></div>
    <form className="athlete-form" onSubmit={addAthlete}><label htmlFor="athlete-email">Sporcunun kayıtlı e-posta adresi</label><div className="form-row"><input id="athlete-email" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="sporcu@email.com"/><button className="primary-btn" disabled={busy}>{busy?"Ekleniyor...":"Sporcu ekle"}</button></div><p className="note">Sporcunun önce kendi hesabını oluşturmuş olması gerekir.</p></form>
    {message&&<p className={error?"form-message error":"form-message"} role="status">{message}</p>}
    {!athletes.length?<div className="empty-state">Henüz sporcu eklenmedi.</div>:<div className="athlete-list">{athletes.map(a=><AthleteCard key={a.id} athlete={a}/>)}</div>}
  </section>;
}
