"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function CoachInvite() {
 const ui=useUiLanguage();

  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function createInvite() {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data, error: rpcError } = await createClient().rpc("create_coach_invite");
      if (rpcError) throw rpcError;
      if (typeof data !== "string" || !/^[a-f0-9]{48}$/.test(data)) {
        throw new Error("Davet bağlantısı üretilemedi.");
      }
      setLink(`${window.location.origin}/join?token=${data}`);
      setMessage("Bağlantı hazır. Sporcuya WhatsApp üzerinden gönderebilirsin.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Davet oluşturulamadı.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Bağlantı kopyalandı.");
    } catch {
      setMessage("Bağlantıyı seçip elle kopyalayabilirsin.");
    }
  }

  return <section className="v2-card" aria-label={ui("Sporcu davet bağlantısı")}>
    <h2>{""+ui("Bağlantıyla sporcu ekle")+""}</h2>
    <p className="v2-muted">{""+ui("E-posta adresini istemene gerek yok. Davet bağlantısını paylaş; sporcu kendi hesabından onaylasın. Bağlantı 7 gün geçerli ve yalnızca bir defa kullanılabilir.")+""}</p>
    <button type="button" className="v2-button" disabled={busy} onClick={createInvite}>
      {busy ? ui("Oluşturuluyor…") : ui("Davet bağlantısı oluştur")}
    </button>
    {link && <div style={{ marginTop: 18 }}>
      <label className="v2-field">{""+ui("Sporcuna göndereceğin bağlantı")+""}<input className="v2-input" type="text" readOnly value={link} onFocus={event => event.currentTarget.select()}/>
      </label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button type="button" className="v2-button secondary" onClick={copyInvite}>{""+ui("Bağlantıyı kopyala")+""}</button>
        <a className="v2-button secondary" href={`https://wa.me/?text=${encodeURIComponent("Undefined Athletics'te koçuma katıl: " + link)}`} target="_blank" rel="noopener noreferrer">{""+ui("WhatsApp'tan paylaş")+""}</a>
      </div>
    </div>}
    {message && <p role="status" className="v2-muted">{message}</p>}
    {error && <p role="alert" className="v2-error">{ui(error)}</p>}
  </section>;
}

