import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/utils/supabase/server";
import {WebLanguageSwitch,WebText} from "@/lib/coaching/web-language";
import DeletionRequestForm from "./request-form";
export const dynamic="force-dynamic";
export const metadata={title:"Hesap silme talebi | Undefined Coaching TEST"};
export default async function AccountDeletionPage(){
 if (process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,"")!=="https://jashoktbjmrfjxgpuooz.supabase.co")notFound();
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 return <main className="auth-shell"><section className="auth-card" style={{maxWidth:680,display:"grid",gap:16}}>
 <WebLanguageSwitch/><div className="brand">UNDEFINED<span>.</span></div>
 <h1><WebText tr="Hesap silme talebi" en="Account deletion request"/></h1>
 <p className="sub"><WebText tr="Test ortamı: talep yalnızca test hesabına aittir. Canlı üyelik ve veriler etkilenmez." en="Test environment: the request applies only to a test account. Live memberships and data are not affected."/></p>
 <p><WebText tr="Hesap silme, hesabın ve ilişkili kişisel verilerin kaldırılması için bir talep oluşturur. Bu sürümde talep güvenli şekilde kaydedilir fakat henüz operatör tarafından sonuçlandırılmaz." en="Account deletion creates a request to remove the account and associated personal data. This version records the request securely but it is not yet processed by an operator."/></p>
 {user?<DeletionRequestForm userId={user.id}/>:<Link href="/login?next=%2Faccount-deletion" className="primary-link"><WebText tr="Test hesabınla giriş yap" en="Sign in with your test account"/></Link>}
 <Link href="/privacy"><WebText tr="Gizlilik ve veriler" en="Privacy and data"/></Link><Link href="/dashboard"><WebText tr="Panele dön" en="Return to dashboard"/></Link></section></main>
}
