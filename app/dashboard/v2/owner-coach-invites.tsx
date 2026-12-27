"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Invite = { id: string; created_at: string; expires_at: string; redeemed_at: string | null; revoked_at: string | null };
export default function OwnerCoachInvites(){
 const [owner,setOwner]=useState(false);
 const [accessState,setAccessState]=useState<"checking"|"denied"|"error"|"ready">("checking");
 const [items,setItems]=useState<Invite[]>([]);
 const [link,setLink]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const refresh=useCallback(async()=>{
  setAccessState("checking");setError("");
  const db=createClient();
  const {data:allowed,error:checkError}=await db.rpc("ua_can_invite_coaches");
  if(checkError){setOwner(false);setAccessState("error");return;}
  if(allowed!==true){setOwner(false);setAccessState("denied");return;}
  setOwner(true);setAccessState("ready");
  const {data,error:listError}=await db.rpc("ua_list_coach_access_invites");
  if(listError){setError(listError.message);return;}
  setItems(Array.isArray(data)?data as Invite[]:[]);
 },[]);
 useEffect(()=>{void refresh().catch(()=>setAccessState("error"));},[refresh]);
 async function create(){
  if(busy)return;
  setBusy(true);setError("");setMessage("");setLink("");
  try{
   const {data,error:rpcError}=await createClient().rpc("ua_create_coach_access_invite");
   if(rpcError)throw rpcError;
   if(typeof data!=="string"||!/^[0-9a-f]{48}$/.test(data))throw new Error("Davet oluşturulamadı.");
   setLink(window.location.origin+"/join-coach?token="+data);
   setMessage("Koç davetin hazır. Bağlantıyı yalnızca davet edeceğin antrenöre gönder.");
   await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Davet oluşturulamadı.");}
  finally{setBusy(false);}
 }
 async function revoke(id:string){
  if(busy)return;
  setBusy(true);setError("");setMessage("");
  try{
   const {data,error:rpcError}=await createClient().rpc("ua_revoke_coach_access_invite",{p_id:id});
   if(rpcError)throw rpcError;
   if(!data)throw new Error("Davet zaten kullanılmış veya iptal edilmiş.");
   setLink("");setMessage("Davet iptal edildi.");await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Davet iptal edilemedi.");}
  finally{setBusy(false);}
 }
 if(!owner)return <section className="v2-card" aria-label="Koç davet yetkisi"><p role="status">{accessState==="checking"?"Yetki kontrol ediliyor…":accessState==="denied"?"Koç davetlerini yalnız platform sahibi yönetebilir.":"Yetki kontrolü yapılamadı."}</p>{accessState==="error"&&<button type="button" className="v2-button secondary" onClick={()=>void refresh().catch(()=>setAccessState("error"))}>Tekrar dene</button>}</section>;
 return <section className="v2-card" aria-label="Platform sahibine özel koç yönetimi">
  <div className="v2-section-heading"><h2>Koç Yönetimi</h2><span className="v2-muted">Yalnızca yönetici</span></div>
  <p className="v2-muted">Yeni antrenörü tek kullanımlık, 7 gün geçerli davetle ekle. Üç aktif koç sınırı vardır. Davet edilen koç öğrenci ekleyebilir ama yeni koç davet edemez.</p>
  <button type="button" className="v2-button" onClick={()=>void create()} disabled={busy}>{busy?"İşleniyor…":"Koç Davet Et"}</button>
  {link&&<div style={{display:"grid",gap:10,marginTop:16}}>
   <label className="v2-field">Paylaşılacak koç davet bağlantısı<input className="v2-input" value={link} readOnly onFocus={e=>e.currentTarget.select()}/></label>
   <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
    <button type="button" className="v2-button secondary" onClick={()=>void navigator.clipboard.writeText(link).then(()=>setMessage("Bağlantı kopyalandı.")).catch(()=>setError("Bağlantıyı elle kopyala."))}>Bağlantıyı kopyala</button>
    <a className="v2-button secondary" href={"https://wa.me/?text="+encodeURIComponent("Undefined Athletics koç davetin: "+link)} target="_blank" rel="noopener noreferrer">WhatsApp'tan gönder</a>
   </div>
  </div>}
  {items.length>0&&<div style={{display:"grid",gap:10,marginTop:18}}>
   <strong>Koç davetleri</strong>
   {items.map(item=>{const expired=Date.parse(item.expires_at)<Date.now();const status=item.redeemed_at?"Kullanıldı":item.revoked_at?"İptal edildi":expired?"Süresi doldu":"Bekliyor";
     return <div key={item.id} style={{display:"flex",gap:12,alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",padding:"12px",border:"1px solid #d4b77c30",borderRadius:12}}>
      <span>{new Date(item.created_at).toLocaleDateString("tr-TR")} · {status}</span>
      {!item.redeemed_at&&!item.revoked_at&&!expired&&<button type="button" className="v2-button secondary" disabled={busy} onClick={()=>void revoke(item.id)}>Davet iptal</button>}
     </div>})}
  </div>}
  {message&&<p role="status" className="v2-muted">{message}</p>}
  {error&&<p role="alert" className="v2-error">{error}</p>}
 </section>;
}
