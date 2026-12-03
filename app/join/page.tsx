"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function JoinCoachPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [coachName, setCoachName] = useState("");
  const [error, setError] = useState("");
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const incoming = new URLSearchParams(window.location.search).get("token")?.toLowerCase() ?? "";
    setToken(incoming);
    if (!/^[a-f0-9]{48}$/.test(incoming)) {
      setError("Davet bağlantısı geçersiz. Koçundan yeni bir bağlantı iste.");
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const supabase = createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (cancelled) return;
        if (authError || !user) {
          setLoading(false);
          return;
        }
        setLoggedIn(true);
        const { data, error: inviteError } = await supabase.rpc("preview_coach_invite", { invite_token: incoming });
        if (cancelled) return;
        if (inviteError) throw inviteError;
        setCoachName(typeof data === "string" ? data : "Undefined Athletics koçu");
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Davet bilgisi alınamadı.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function accept() {
    if (accepting || accepted || !coachName) return;
    setAccepting(true);
    setError("");
    try {
      const { error: rpcError } = await createClient().rpc("accept_coach_invite", { invite_token: token });
      if (rpcError) throw rpcError;
      setAccepted(true);
      router.replace("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Davete katılamadın.");
    } finally {
      setAccepting(false);
    }
  }

  const loginUrl = `/login?next=${encodeURIComponent(`/join?token=${token}`)}`;

  return <main className="auth-shell">
    <Link className="back-link" href="/">← Ana sayfa</Link>
    <section className="auth-card">
      <div className="brand">UNDEFINED<span>.</span></div>
      <div className="eyebrow">ATHLETICS · ONLINE COACHING</div>
      <h1>Koçuna katıl.</h1>
      {loading ? <p className="sub" role="status">Davet kontrol ediliyor…</p> : error ? <p className="form-message" role="alert">{error}</p> : !loggedIn ? <>
        <p className="sub">Sporcu hesabınla giriş yap veya yeni hesap oluştur. Sonrasında daveti tek dokunuşla kabul edebilirsin.</p>
        <Link className="primary-link" href={loginUrl}>Giriş yap / Hesap oluştur</Link>
      </> : accepted ? <p className="sub" role="status">Koçuna bağlandın. Paneline yönlendiriliyorsun…</p> : <>
        <p className="sub"><strong>{coachName}</strong> seni sporcu olarak davet etti. Onayladığında antrenman ve beslenme programlarını koçunla paylaşabilirsin.</p>
        <button className="primary-btn" type="button" disabled={accepting} onClick={accept}>{accepting ? "Bağlanıyor…" : "Koça katıl"}</button>
      </>}
      <p className="sub" style={{ marginTop: 24 }}>Bu bağlantı tek kullanımlıktır ve 7 gün içinde geçerliliğini kaybeder.</p>
    </section>
  </main>;
}
