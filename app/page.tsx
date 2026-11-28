"use client";
import { useState } from "react";

export default function Home() {
  const [role, setRole] = useState<"coach" | "athlete">("coach");
  const [lang, setLang] = useState<"TR" | "EN">("TR");
  const en = lang === "EN";

  return <main className="shell">
    <header className="topbar">
      <div><div className="brand">UNDEFINED<span>.</span></div><div className="eyebrow">ATHLETICS · ONLINE COACHING</div></div>
      <button className="lang" onClick={() => setLang(en ? "TR" : "EN")}>{lang} ↗</button>
    </header>
    <section className="hero">
      <div className="kicker">{en ? "DISCIPLINE BUILDS RESULTS" : "DİSİPLİN SONUÇ GETİRİR"}</div>
      <h1>{en ? "Your progress. Our focus." : "Gelişimin. Takibimiz."}</h1>
      <p className="sub">{en ? "A focused coaching space for training, nutrition and measurable progress." : "Antrenman, beslenme ve ölçülebilir gelişim için kişisel koçluk alanın."}</p>
    </section>
    <div className="tabs">
      <button className={role === "coach" ? "tab active" : "tab"} onClick={() => setRole("coach")}>{en ? "Coach panel" : "Koç paneli"}</button>
      <button className={role === "athlete" ? "tab active" : "tab"} onClick={() => setRole("athlete")}>{en ? "Athlete panel" : "Sporcu paneli"}</button>
    </div>
    {role === "coach" ? <>
      <div className="welcome"><div className="kicker">{en ? "COACH WORKSPACE" : "KOÇ ÇALIŞMA ALANI"}</div><h2>{en ? "Welcome, coach." : "Koç paneline hoş geldin."}</h2><p className="note">{en ? "Athlete management, plans and check-ins will be added here." : "Sporcu yönetimi, program atama ve haftalık kontroller burada yer alacak."}</p></div>
      <section className="section"><h2>{en ? "Overview" : "Genel görünüm"}</h2><div className="grid">
        <div className="card"><small>{en ? "Athletes" : "Sporcular"}</small><div className="metric">—</div></div>
        <div className="card"><small>{en ? "Weekly check-ins" : "Haftalık kontroller"}</small><div className="metric">—</div></div>
        <div className="card"><small>{en ? "Active plans" : "Aktif programlar"}</small><div className="metric">—</div></div>
      </div></section>
    </> : <>
      <div className="welcome"><div className="kicker">{en ? "ATHLETE SPACE" : "SPORCU ALANI"}</div><h2>{en ? "Your plan. Your progress." : "Programın. Hedefin. Gelişimin."}</h2><p className="note">{en ? "Your daily training, nutrition and progress will appear here." : "Günlük antrenmanın, beslenmen ve gelişim kayıtların burada görüntülenecek."}</p></div>
      <section className="section"><h2>{en ? "Today" : "Bugün"}</h2><div className="grid">
        <div className="card"><small>{en ? "Training" : "Antrenman"}</small><div className="metric">—</div></div>
        <div className="card"><small>{en ? "Nutrition" : "Beslenme"}</small><div className="metric">—</div></div>
        <div className="card"><small>{en ? "Body weight" : "Vücut ağırlığı"}</small><div className="metric">—</div></div>
      </div></section>
    </>}
    <div className="footer">UNDEFINED ATHLETICS · BUILT FOR PROGRESS</div>
  </main>;
}