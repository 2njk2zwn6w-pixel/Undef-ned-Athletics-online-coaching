import Link from "next/link";
import "./cinematic.css";

export default function Home() {
  return <main className="cinematic-entry">
    <div className="cinematic-entry__photo" aria-hidden="true" />
    <div className="cinematic-entry__vignette" aria-hidden="true" />
    <div className="cinematic-entry__beam" aria-hidden="true" />
    <div className="cinematic-entry__grain" aria-hidden="true" />
    <section className="cinematic-entry__content" aria-label="Undefined Athletics karşılama">
      <div className="cinematic-entry__symbol" aria-hidden="true">◢◤</div>
      <p className="cinematic-entry__brand">UNDEFINED</p>
      <p className="cinematic-entry__caption">ATHLETICS · ONLINE COACHING</p>
      <h1 className="cinematic-entry__tagline">NO LIMITS. <span>JUST PROGRESS.</span></h1>
      <nav className="cinematic-entry__actions" aria-label="Hesap işlemleri">
        <Link href="/login?role=athlete">Sporcu Girişi</Link>
        <Link className="cinematic-entry__primary" href="/login?role=coach">Koç Girişi</Link>
        <Link href="/login?mode=signup">Kayıt Ol</Link>
      </nav>
    </section>
    <p className="cinematic-entry__footer">UNDEFINED ATHLETICS · THE NEXT LEVEL</p>
  </main>;
}
