"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Level = "standard" | "advanced";
type Athlete = { id: string; full_name?: string | null; email?: string | null; status?: string | null };
type Grant = { athlete_id: string; coaching_level: Level; is_active: boolean };
const athleteLabel = (athlete: Athlete) => athlete.full_name?.trim() || athlete.email?.trim() || "";

export default function ManualCoachingAccess({ coachId, athletes }: { coachId: string; athletes: Athlete[] }) {
 const ui=useUiLanguage();

  const [allowed, setAllowed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState("");
  const [level, setLevel] = useState<Level>("standard");
  const [grants, setGrants] = useState<Grant[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const db = createClient();
    setLoaded(false);
    const access = await db.rpc("ua_is_platform_admin");
    if (access.error || access.data !== true) {
      setAllowed(false); setGrants([]);
      return;
    }
    setAllowed(true);
    const rows = await db.from("ua_student_manual_coaching_access").select("athlete_id,coaching_level,is_active").eq("coach_id", coachId);
    if (rows.error) {
      setGrants([]); setError("Süresiz üyelik kayıtları şu anda yüklenemedi.");
      return;
    }
    setGrants((rows.data ?? []) as Grant[]);
    setLoaded(true);
  }, [coachId]);

  useEffect(() => { void load(); }, [load]);
  const person = athletes.find(x => x.id === selected && x.status === "active" && athleteLabel(x));
  const current = grants.find(x => x.athlete_id === person?.id);

  async function save(active: boolean) {
    if (!person || !loaded || busy || (!active && !current)) return;
    const name = athleteLabel(person);
    if (!window.confirm(active ? `${name} için ücretsiz, süresiz koçluk tanımlansın mı? Ödeme kaydı açılmaz.`
      : `${name} için süresiz üyelik kaldırılsın mı? Öğrenci hesabı, mevcut ücretli paket ve programlar değişmez.`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const db = createClient();
      const table = db.from("ua_student_manual_coaching_access");
      const write = current
        ? await table.update(active ? { is_active: true, coaching_level: level } : { is_active: false })
            .eq("coach_id", coachId).eq("athlete_id", person.id).select("athlete_id,is_active").single()
        : await table.insert({ coach_id: coachId, athlete_id: person.id, coaching_level: level })
            .select("athlete_id,is_active").single();
      if (write.error || write.data?.athlete_id !== person.id || write.data.is_active !== active) throw new Error();
      setMessage(active ? "Süresiz üyelik tanımlandı. Ödeme kaydı oluşturulmadı." : "Süresiz üyelik kaldırıldı.");
      await load();
    } catch { setError("İşlem doğrulanamadı. Yeniden denemeden önce kaydı kontrol et."); }
    finally { setBusy(false); }
  }

  if (!allowed) return null;
  return <section className="v2-card" aria-label={ui("Süresiz öğrenci üyeliği")}>
    <h2>{""+ui("Süresiz Öğrenci Üyeliği")+""}</h2>
    <p className="v2-muted">{""+ui("Yalnızca sana bağlı aktif öğrencilere verilir. Ücretli paket, ödeme ve program kayıtlarını değiştirmez.")+""}</p>
    <label className="v2-field">{""+ui("Öğrenci")+""}<select className="v2-input" value={selected} disabled={!loaded || busy} onChange={event => {
        const id = event.target.value;
        setSelected(id); setLevel(grants.find(x => x.athlete_id === id)?.coaching_level ?? "standard"); setMessage(""); setError("");
      }}>
        <option value="">{""+ui("Öğrenci seç")+""}</option>
        {athletes.filter(a => a.status === "active" && athleteLabel(a)).map(a => <option key={a.id} value={a.id}>{athleteLabel(a)}</option>)}
      </select>
    </label>
    {!athletes.some(a => a.status === "active" && athleteLabel(a)) && <p className="v2-muted">{""+ui("Seçilebilir öğrenci yok. Öğrencinin aktif bağlantısını ve profilini kontrol et.")+""}</p>}
    {person && !person.full_name?.trim() && <p className="v2-muted">{""+ui("Bu öğrenci profilinde ad henüz kayıtlı değil. Şimdilik e-posta ile gösteriliyor.")+""}</p>}
    {person && <div style={{ display: "grid", gap: 8 }}>
      {current?.is_active && <p>{""+ui("Süresiz üyelik aktif.")+""}</p>}
      <label className="v2-field">{""+ui("Koçluk seviyesi")+""}<select className="v2-input" value={level} disabled={!loaded || busy}
          onChange={event => setLevel(event.target.value === "advanced" ? "advanced" : "standard")}>
          <option value="standard">{""+ui("Normal")+""}</option><option value="advanced">{""+ui("İleri seviye")+""}</option>
        </select>
      </label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="v2-button" disabled={!loaded || busy || (current?.is_active === true && current.coaching_level === level)}
          onClick={() => void save(true)}>{current?.is_active ? ui("Seviyeyi güncelle") : ui("Süresiz üyelik tanımla")}</button>
        {current?.is_active && <button type="button" className="v2-button secondary" disabled={!loaded || busy} onClick={() => void save(false)}>{""+ui("Süresiz üyeliği kaldır")+""}</button>}
      </div>
    </div>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{ui(error)}</p>}
  </section>;
}

