"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

function decodeVapidKey(value: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const raw = atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const array = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) array[i] = raw.charCodeAt(i);
  return array;
}
function isIosBrowser() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export default function PushOptIn({userId}: {userId: string}) {
 const ui=useUiLanguage();

  const [state, setState] = useState<"loading"|"ready"|"active"|"unsupported">("loading");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let alive = true;
    void (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (alive) setState("unsupported"); return;
      }
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {scope:"/"});
        const sub = await registration.pushManager.getSubscription();
        if (!sub || Notification.permission !== "granted") {
          if (alive) setState("ready");
          return;
        }
        // A browser subscription may survive sign-out. Never treat it as
        // active for a different signed-in account.
        const { data: owned, error: ownershipError } = await createClient()
          .from("ua_push_subscriptions")
          .select("id")
          .eq("user_id", userId)
          .eq("endpoint", sub.endpoint)
          .maybeSingle();
        if (ownershipError) throw ownershipError;
        if (alive) {
          setState(owned ? "active" : "ready");
          if (!owned) setMessage("Bu cihazda önceki bir hesaba ait bildirim aboneliği olabilir. Mevcut hesap için yeniden etkinleştir.");
        }
      } catch { if (alive) setState("unsupported"); }
    })();
    return () => { alive = false; };
  }, [userId]);
  async function enable() {
    setMessage(""); setPending(true);
    try {
      const standalone = window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((navigator as Navigator & {standalone?:boolean}).standalone);
      if (isIosBrowser() && !standalone) throw new Error("iPhone'da önce Safari Paylaş → Ana Ekrana Ekle ile uygulamayı yükle, ardından oradan aç.");
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("Bu tarayıcı Web Push desteklemiyor.");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Telefon bildirim izni verilmedi. İzin için tarayıcı ayarlarını kontrol et.");
      const db = createClient();
      const {data:key,error:keyError} = await db.rpc("ua_push_public_key");
      if (keyError || typeof key !== "string" || !/^[a-zA-Z0-9_-]{87}$/.test(key)) throw new Error("Bildirim sunucusunun anahtarı henüz hazır değil. Biraz sonra yeniden dene.");
      const registration = await navigator.serviceWorker.register("/sw.js",{scope:"/"});
      const existing = await registration.pushManager.getSubscription();
      if (existing) {
        const { data: owned, error: ownershipError } = await db
          .from("ua_push_subscriptions")
          .select("id")
          .eq("user_id", userId)
          .eq("endpoint", existing.endpoint)
          .maybeSingle();
        if (ownershipError) throw ownershipError;
        if (!owned) {
          // Stop this browser from receiving notifications for a former account.
          await existing.unsubscribe();
        }
      }
      const subscription = await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeVapidKey(key)});
      const body = subscription.toJSON();
      if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) throw new Error("Cihaz aboneliği oluşturulamadı.");
      const {error:saveError} = await db.from("ua_push_subscriptions").upsert({
        user_id:userId,endpoint:body.endpoint,p256dh:body.keys.p256dh,auth_key:body.keys.auth,updated_at:new Date().toISOString()
      },{onConflict:"endpoint"});
      if (saveError) throw saveError;
      setState("active");
      setMessage("Telefon bildirimleri açıldı. Mesajlar ve seçtiğin hatırlatıcılar uygulama kapalıyken de gönderilebilir.");
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Bildirimler etkinleştirilemedi.";
      setMessage(/duplicate key|unique constraint|23505|row-level security/i.test(detail)
        ? "Bu cihazın aboneliği başka bir hesaba kayıtlı olabilir. Önce eski hesaptan bildirimleri kapatıp tekrar dene."
        : detail);
    }
    finally { setPending(false); }
  }
  async function disable() {
    setMessage("");setPending(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const sub = await registration?.pushManager.getSubscription();
      if (sub) {
        const {error} = await createClient().from("ua_push_subscriptions").delete().eq("user_id",userId).eq("endpoint",sub.endpoint);
        if (error) throw error;
        await sub.unsubscribe();
      }
      setState("ready");setMessage("Bu cihazın push bildirimleri kapatıldı.");
    } catch (err) {setMessage(err instanceof Error?err.message:"Bildirimler kapatılamadı.");}
    finally {setPending(false);}
  }
  return <div style={{border:"1px solid #d4b77c33",borderRadius:14,padding:16,margin:"14px 0"}}>
    <h3>{""+ui("Telefon bildirimleri")+""}</h3>
    <p className="v2-muted">{""+ui("Mesajlar ve hatırlatıcılar, uygulama kapalıyken de telefonuna düşsün.")+""}</p>
    {state==="unsupported" ? <p className="v2-muted">{""+ui("Bu cihazda Web Push desteklenmiyor. iPhone için uygulamayı Safari'den Ana Ekrana Ekle ile aç.")+""}</p>
      : state==="active" ? <button type="button" className="v2-button secondary" onClick={()=>void disable()} disabled={pending}>{""+ui("Bu cihazda bildirimleri kapat")+""}</button>
      : <button type="button" className="v2-button" onClick={()=>void enable()} disabled={pending||state==="loading"}>{pending?ui("İşleniyor…"):state==="loading"?ui("Kontrol ediliyor…"):ui("Telefon bildirimlerini etkinleştir")}</button>}
    {message && <p className="v2-muted" role="status">{ui(message)}</p>}
    <p className="v2-muted">{""+ui("iPhone/iPad: Ana ekrana eklenen uygulamada bildirim izni gerekir. Android ve masaüstünde desteklenen tarayıcıları kullan.")+""}</p>
  </div>;
}

