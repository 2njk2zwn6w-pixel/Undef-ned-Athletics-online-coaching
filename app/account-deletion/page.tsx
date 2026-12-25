import Link from "next/link";
import {notFound} from "next/navigation";
import {createClient} from "@/utils/supabase/server";
import DeletionRequestForm from "./request-form";
export const dynamic="force-dynamic";
export const metadata={title:"Hesap silme talebi | Undefined Coaching TEST"};
export default async function AccountDeletionPage(){
 if (process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/,"")!=="https://jashoktbjmrfjxgpuooz.supabase.co") notFound();
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 return <main className="auth-shell"><section className="auth-card" style={{maxWidth:680,display:"grid",gap:16}}><div className="brand">UNDEFINED<span>.</span></div><h1>Hesap silme talebi</h1><p className="sub">Test ortamı: talep yalnızca test hesabına aittir. Canlı üyelik ve veriler etkilenmez.</p><p>Hesap silme, hesabın ve ilişkili kişisel verilerin kaldırılması için bir talep oluşturur. Bu sürümde talep güvenli şekilde kaydedilir fakat henüz operatör tarafından sonuçlandırılmaz.</p>{user?<DeletionRequestForm userId={user.id}/>:<Link href="/login?next=%2Faccount-deletion" className="primary-link">Test hesabınla giriş yap</Link>}<Link href="/privacy">Gizlilik ve veriler</Link><Link href="/dashboard">Panele dön</Link></section></main>
}
