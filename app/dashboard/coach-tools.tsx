"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";

type Athlete = { id: string; email: string | null; full_name: string | null };

export default function CoachTools() {
  const [email, setEmail] = useState("");
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function loadAthletes() {
    const supabase = createClient();
    const { data: links, error: linksError } = await supabase
      .from("athlete_coaches")
      .select("athlete_id")
      .order("created_at", { ascending: false });
    if (linksError) { setMessage(linksError.message); setError(true); return; }
    const ids = (links ?? []).map(item => item.athlete_id);
    if (!ids.length) { setAthletes([]); return; }
    const { data, error: profilesError } = await supabase
      .from("profiles")
      .select("id,email,full_name")
      .in("id", ids);
    if (profilesError) { setMessage(profilesError.message); setError(true); return; }
    setAthletes(data ?? []);
  }

  useEffect(() => { void loadAthletes(); }, []);

  async function addAthlete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(""); setError(false);
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("coach_add_athlete_by_email", { target_email: email.trim() });
    if (rpcError) {
      setMessage(rpcError.message.includes("Bu e-posta") ? rpcError.message : rpcError.message);
      setError(true);
    } else {
      setMessage("Sporcu hesabına bağlandı.");
      setEmail("");
      await loadAthletes();
    }
    setBusy(false);
  }

  return <section className="section">
    <div className="section-heading"><div><div className="kicker">ATHLETE MANAGEMENT</div><h2>Sporcularım</h2></div><span className="count-pill">{athletes.length} sporcu</span></div>
    <form className="athlete-form" onSubmit={addAthlete}>
      <label htmlFor="athlete-email">Sporcunun kayıtlı e-posta adresi</label>
      <div className="form-row">
        <input id="athlete-email" type="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="sporcu@email.com" />
        <button className="primary-btn" disabled={busy}>{busy ? "Ekleniyor..." : "Sporcu ekle"}</button>
      </div>
      <p className="note">Sporcunun önce kendi hesabını oluşturmuş olması gerekir.</p>
    </form>
    {message && <p className={error ? "form-message error" : "form-message"} role="status">{message}</p>}
    <div className="athlete-list">
      {athletes.length ? athletes.map(athlete => <article className="athlete-row" key={athlete.id}><div className="avatar">{(athlete.full_name || athlete.email || "S").slice(0,1).toUpperCase()}</div><div><strong>{athlete.full_name || "İsimsiz sporcu"}</strong><small>{athlete.email}</small></div><span className="status-dot">AKTİF</span></article>) : <div className="empty-state">Henüz sporcu eklenmedi.</div>}
    </div>
  </section>;
}
