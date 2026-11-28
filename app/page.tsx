import Link from "next/link";

export default function Home() {
  return <main className="shell">
    <header className="topbar">
      <div><div className="brand">UNDEFINED<span>.</span></div><div className="eyebrow">ATHLETICS · ONLINE COACHING</div></div>
      <Link className="lang" href="/login">Giriş yap ↗</Link>
    </header>
    <section className="hero">
      <div className="kicker">DISCIPLINE BUILDS RESULTS</div>
      <h1>Gelişimin.<br/>Takibimiz.</h1>
      <p className="sub">Antrenman, beslenme ve ölçülebilir gelişim için kişisel koçluk alanın. Koç ve sporcu süreçleri tek platformda.</p>
      <div className="hero-actions"><Link className="primary-link" href="/login">Platforma giriş yap <span>↗</span></Link><span className="secure-note">KOÇ & SPORCU PANELİ</span></div>
    </section>
    <section className="feature-grid">
      <article className="feature-card"><div className="kicker">01 / TRAINING</div><h2>Antrenman yönetimi</h2><p>Planlar, hareket detayları ve antrenman takibi.</p></article>
      <article className="feature-card"><div className="kicker">02 / NUTRITION</div><h2>Beslenme planı</h2><p>Kişiye özel öğünler ve hedef makro takibi.</p></article>
      <article className="feature-card"><div className="kicker">03 / PROGRESS</div><h2>Gelişim kontrolü</h2><p>Kilo, ölçüm ve haftalık check-in kayıtları.</p></article>
    </section>
    <div className="footer">UNDEFINED ATHLETICS · BUILT FOR PROGRESS</div>
  </main>;
}
