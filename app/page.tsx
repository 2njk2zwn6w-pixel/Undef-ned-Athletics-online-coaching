import Link from "next/link";

function ArrowUpRight() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg>;
}

export default function Home() {
  return <main className="shell">
    <header className="topbar">
      <div><div className="brand">UNDEFINED<span>.</span></div><div className="eyebrow">ATHLETICS · ONLINE COACHING</div></div>
      <Link className="lang" href="/login" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>Giriş yap <ArrowUpRight /></Link>
    </header>
    <section className="hero">
      <div className="kicker">DISCIPLINE BUILDS RESULTS</div>
      <h1>Gelişimin.<br/>Takibimiz.</h1>
      <p className="sub">Antrenman, beslenme ve ölçülebilir gelişim için kişisel koçluk alanın. Koç ve sporcu süreçleri tek platformda.</p>
      <div className="hero-actions"><Link className="primary-link" href="/login">Platforma giriş yap <ArrowUpRight /></Link><span className="secure-note">KOÇ & SPORCU PANELİ</span></div>
    </section>
    <section className="feature-grid">
      <article className="feature-card"><div className="kicker">01 / TRAINING</div><h2>Antrenman yönetimi</h2><p>Planlar, hareket detayları ve antrenman takibi.</p></article>
      <article className="feature-card"><div className="kicker">02 / NUTRITION</div><h2>Beslenme planı</h2><p>Kişiye özel öğünler ve hedef makro takibi.</p></article>
      <article className="feature-card"><div className="kicker">03 / PROGRESS</div><h2>Gelişim kontrolü</h2><p>Kilo, ölçüm ve haftalık check-in kayıtları.</p></article>
    </section>
    <div className="footer">UNDEFINED ATHLETICS · BUILT FOR PROGRESS</div>
  </main>;
}
