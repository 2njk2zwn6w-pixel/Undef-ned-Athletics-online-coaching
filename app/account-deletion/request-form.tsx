"use client";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {createClient} from "@/utils/supabase/client";
import {DELETION_CONFIRMATION,canSubmitDeletionRequest,deletionStatusLabel,hasOpenDeletionRequest,type DeletionRequest,type RequestLoadState} from "@/lib/coaching/account-deletion-request";

export default function DeletionRequestForm({userId}:{userId:string}){
  const [request,setRequest]=useState<DeletionRequest|null>(null);
  const [loadState,setLoadState]=useState<RequestLoadState>("loading");
  const [busy,setBusy]=useState(false);
  const [confirmation,setConfirmation]=useState("");
  const [message,setMessage]=useState("");
  const [failure,setFailure]=useState("");
  const version=useRef(0),submitting=useRef(false);

  const loadRequest=useCallback(async()=>{
    const current=++version.current;
    setLoadState("loading");setFailure("");
    try{
      const {data,error}=await createClient().from("ua_account_deletion_requests")
        .select("id,status,requested_at").eq("user_id",userId)
        .order("requested_at",{ascending:false}).limit(1).maybeSingle();
      if(version.current!==current)return;
      if(error)throw Error("Talep durumu alınamadı.");
      setRequest(data as DeletionRequest|null);setLoadState("ready");
    }catch{
      if(version.current!==current)return;
      setLoadState("error");setFailure("Talep durumu alınamadı. Bağlantını kontrol edip yeniden dene.");
    }
  },[userId]);

  useEffect(()=>{
    setRequest(null);setConfirmation("");setMessage("");
    void loadRequest();
    return()=>{version.current++};
  },[loadRequest]);

  async function submit(e:FormEvent){
    e.preventDefault();
    if(submitting.current||!canSubmitDeletionRequest(loadState,busy,confirmation,request))return;
    submitting.current=true;setBusy(true);setFailure("");setMessage("");
    try{
      const db=createClient();
      const {data:{user},error:authError}=await db.auth.getUser();
      if(authError||user?.id!==userId){setFailure("Oturumunu yenilemek için tekrar giriş yap.");return;}
      const {data,error}=await db.from("ua_account_deletion_requests")
        .insert({user_id:userId}).select("id,status,requested_at").single();
      if(error?.code==="23505"){
        setConfirmation("");
        setMessage("Zaten bekleyen bir talebin var. Son durum güncelleniyor.");
        await loadRequest();
        return;
      }
      if(error||!data){setFailure("Talep kaydedilemedi. Bağlantını kontrol edip yeniden dene.");return;}
      setRequest(data as DeletionRequest);setConfirmation("");
      setMessage("Test silme talebin kaydedildi. Hesabın henüz silinmedi.");
    }catch{
      setFailure("Talep kaydedilemedi. Bağlantını kontrol edip yeniden dene.");
    }finally{submitting.current=false;setBusy(false);}
  }
  const pending=hasOpenDeletionRequest(request);
  return <div style={{display:"grid",gap:12}}>
    {loadState==="loading"&&<p role="status">Talep durumu yükleniyor…</p>}
    {loadState==="ready"&&request&&<p role="status">Son talep: {deletionStatusLabel(request.status)} · {new Date(request.requested_at).toLocaleDateString("tr-TR")}</p>}
    {loadState==="error"&&<button type="button" className="v2-button" disabled={busy} onClick={()=>void loadRequest()}>Talep durumunu yeniden yükle</button>}
    {!pending&&<form onSubmit={submit} style={{display:"grid",gap:10}}>
      <label htmlFor="deletion-confirm">Onaylamak için {DELETION_CONFIRMATION} yaz.</label>
      <input id="deletion-confirm" value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off" className="v2-input" disabled={loadState!=="ready"||busy} required/>
      <button className="v2-button" disabled={!canSubmitDeletionRequest(loadState,busy,confirmation,request)} type="submit">{busy?"Kaydediliyor…":"Silme talebi oluştur"}</button>
    </form>}
    {pending&&loadState==="ready"&&<button type="button" className="v2-button" disabled={busy} onClick={()=>void loadRequest()}>Talep durumunu yenile</button>}
    {message&&<p role="status">{message}</p>}
    {failure&&<p role="alert">{failure}</p>}
  </div>
}
