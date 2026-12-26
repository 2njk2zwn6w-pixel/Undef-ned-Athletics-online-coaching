import Link from "next/link";
import {notFound} from "next/navigation";
import {WebLanguageSwitch,WebText} from "@/lib/coaching/web-language";
export const dynamic="force-dynamic";
export const metadata={title:"Gizlilik ve veriler | Undefined Coaching TEST"};
export default function PrivacyPage(){
 if(process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,"")!=="https://jashoktbjmrfjxgpuooz.supabase.co")notFound();
 return <main className="auth-shell"><section className="auth-card" style={{maxWidth:760,display:"grid",gap:16}}>
 <WebLanguageSwitch/><div className="brand">UNDEFINED<span>.</span></div>
 <h1><WebText tr="Gizlilik ve kişisel veriler" en="Privacy and personal data"/></h1>
 <p className="sub"><WebText tr="TEST ORTAMI · Mağaza yayını öncesi taslak. Gerçek kişisel verilerini veya form fotoğraflarını yükleme." en="TEST ENVIRONMENT · Draft before store release. Do not upload real personal data or progress photos."/></p>
 <h2><WebText tr="Hangi veriler işlenir?" en="What data is processed?"/></h2>
 <p><WebText tr="Hesap ve iletişim bilgileri, profil ölçümleri, antrenman setleri ve geçmişi, beslenme ve günlük takip bilgileri, koçla mesajlar ve isteğe bağlı form kontrolü görselleri. Test uygulaması ayrıca cihaz üzerinde hareket listesi ve dinlenme sayacı çalıştırır." en="Account and contact information, profile measurements, workout sets and history, nutrition and daily tracking, messages with your coach and optional progress photos. The test app also provides an on-device exercise list and rest timer."/></p>
 <h2><WebText tr="Sesli komutlar" en="Voice commands"/></h2>
 <p><WebText tr="Mobil test adayında sesli komut için mikrofon yalnızca kullanıcı başlattığında kullanılır. Tasarım, desteklenen cihazlarda yerel ses tanımayı kullanır; ses kaydı saklanmaz veya uygulama sunucusuna gönderilmez. Mikrofon ve cihaz davranışı yayın öncesi doğrulanacaktır." en="In the mobile test candidate, the microphone is used only when the user starts a voice command. The design uses on-device recognition where supported; audio is not stored or sent to the app server. Microphone and device behavior must be verified before release."/></p>
 <h2><WebText tr="Neden işlenir?" en="Why is data processed?"/></h2>
 <p><WebText tr="Oturum açma, koçluk hizmeti, program takibi ve güvenlik amaçlarıyla. Koçluk verileri yetkili koç ve ilgili hesapla sınırlı olmalıdır. Altyapı sağlayıcıları için saklama süreleri, aktarım koşulları ve yasal dayanaklar yayın öncesinde doğrulanacaktır." en="For sign-in, coaching, program tracking and security. Coaching data should be limited to the authorized coach and relevant account. Retention periods, transfer conditions and legal bases for infrastructure providers will be verified before release."/></p>
 <h2><WebText tr="Veri hakları" en="Data rights"/></h2>
 <p><WebText tr="Test hesabın için hesap silme talebini aşağıdaki bağlantıdan oluşturabilirsin. Bu test sürümünde talep kaydı doğrudan silme gerçekleştirmez." en="You can request deletion of your test account using the link below. Creating a request in this test version does not directly delete the account."/></p>
 <Link className="primary-link" href="/account-deletion"><WebText tr="Hesap silme talebi" en="Account deletion request"/></Link>
 <Link href="/dashboard"><WebText tr="Panele dön" en="Return to dashboard"/></Link>
 <p className="sub"><WebText tr="Yayıncı taslak adı: UNDEFINED COACHING. Yasal unvan, resmi destek e-postası, saklama ve silme süreleri yayın öncesi tamamlanacaktır. Bu metin final KVKK bildirimi değildir." en="Draft publisher name: UNDEFINED COACHING. Legal name, official support email and retention/deletion periods will be finalized before release. This is not a final privacy notice."/></p>
 </section></main>
}
