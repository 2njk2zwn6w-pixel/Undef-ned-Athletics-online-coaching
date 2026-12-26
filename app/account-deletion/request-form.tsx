"use client";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {useWebLanguage} from "@/lib/coaching/web-language";
import {createClient} from "@/utils/supabase/client";
import {DELETION_CONFIRMATION,canSubmitDeletionRequest,deletionStatusLabel,hasOpenDeletionRequest,type DeletionRequest,type RequestLoadState} from "@/lib/coaching/account-deletion-request";

export default function DeletionRequestForm({userId}:{userId:string}){
  const {language,t}=useWebLanguage();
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
      if(error)throw Error(t("Talep durumu alınamadı.","Could not load request status."));
      setRequest(data as DeletionRequest|null);setLoadState("ready");
    }catch{
      if(version.current!==current)return;
      setLoadState("error");setFailure(t("Talep durumu alınamadı. Bağlantını kontrol edip yeniden dene.","Could not load request status. Check your connection and try again."));
    }
  },[userId,language]);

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
      if(authError||user?.id!==userId){setFailure(t("Oturumunu yenilemek için tekrar giriş yap.","Sign in again to renew your session."));return;}
      const {data,error}=await db.from("ua_account_deletion_requests")
        .insert({user_id:userId}).select("id,status,requested_at").single();
      if(error?.code==="23505"){
        setConfirmation("");
        setMessage(t("Zaten bekleyen bir talebin var. Son durum güncelleniyor.","You already have a pending request. Updating its status."));
        await loadRequest();
        return;
      }
      if(error||!data){setFailure(t("Talep kaydedilemedi. Bağlantını kontrol edip yeniden dene.","Could not save the request. Check your connection and try again."));return;}
      setRequest(data as DeletionRequest);setConfirmation("");
      setMessage(t("Test silme talebin kaydedildi. Hesabın henüz silinmedi.","Your test deletion request was recorded. Your account has not been deleted."));
    }catch{
      setFailure(t("Talep kaydedilemedi. Bağlantını kontrol edip yeniden dene.","Could not save the request. Check your connection and try again."));
    }finally{submitting.current=false;setBusy(false);}
  }
  const pending=hasOpenDeletionRequest(request);
  return <div style={{display:"grid",gap:12}}>
    {loadState==="loading"&&<p role="status">{t("Talep durumu yükleniyor…","Loading request status…")}</p>}
    {loadState==="ready"&&request&&<p role="status">{t("Son talep:","Latest request:")} {language==="tr"?deletionStatusLabel(request.status):({pending:"Pending",processing:"Processing",completed:"Completed",declined:"Declined"}[request.status])} · {new Date(request.requested_at).toLocaleDateString(language==="tr"?"tr-TR":"en-US")}</p>}
    {loadState==="error"&&<button type="button" className="v2-button" disabled={busy} onClick={()=>void loadRequest()}>{t("Talep durumunu yeniden yükle","Reload request status")}</button>}
    {!pending&&<form onSubmit={submit} style={{display:"grid",gap:10}}>
      <label htmlFor="deletion-confirm">{t("Onaylamak için","To confirm, type")} {DELETION_CONFIRMATION} {t("yaz.","")}</label>
      <input id="deletion-confirm" value={confirmation} onChange={e=>setConfirmation(e.target.value)} autoComplete="off" className="v2-input" disabled={loadState!=="ready"||busy} required/>
      <button className="v2-button" disabled={!canSubmitDeletionRequest(loadState,busy,confirmation,request)} type="submit">{busy?t("Kaydediliyor…","Saving…"):t("Silme talebi oluştur","Create deletion request")}</button>
    </form>}
    {pending&&loadState==="ready"&&<button type="button" className="v2-button" disabled={busy} onClick={()=>void loadRequest()}>{t("Talep durumunu yenile","Refresh request status")}</button>}
    {message&&<p role="status">{message}</p>}
    {failure&&<p role="alert">{failure}</p>}
  </div>
}

