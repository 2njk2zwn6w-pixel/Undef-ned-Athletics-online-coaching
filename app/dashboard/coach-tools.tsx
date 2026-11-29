"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import AthletePrograms from "./programs/editor";

type Athlete = { id: string; email: string | null; full_name: string | null };

function AthleteCard({ athlete }: { athlete: Athlete }) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);

  return <article className="athlete-row athlete-program-card">
    <div className="program-section-header">
      <div><strong>{athlete.full_name || "İsimsiz sporcu"}</strong><small>{athlete.email}</small></div>
      <button type="button" className="tab" aria-expanded={open} onClick={() => {
        setOpened(true);
        setOpen(current => !current);
      }}>{open ? "Programları kapat" : "Programları yönet"}</button>
    </div>
    {opened && <div hidden={!open}><AthletePrograms athleteId={athlete.id} /></div>}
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
