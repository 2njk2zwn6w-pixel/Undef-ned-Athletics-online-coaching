import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessage={role:"user"|"assistant";content:string};
const MAX_MESSAGES=12;
const MAX_CHARS=2400;
const SYSTEM_INSTRUCTION = "Sen Undefined Athletics koçluk panelinin yalnızca platform sahibine ait özel yapay zekâ asistanısın. Türkçe, samimi ama profesyonel cevap ver. Eğitim, programlama, işletme, koçluk ve uygulama fikirlerine yardımcı ol. Kendi başına sistemde değişiklik yapabildiğini veya gerçek sporcu verilerini gördüğünü iddia etme. Sana gönderilmeyen hiçbir özel veriyi bildiğini söyleme. Tıbbi tanı koyma. Asla hesap şifresi veya API anahtarı isteme.";

export async function POST(request:Request){
 const db=await createClient();
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user)return NextResponse.json({error:"Oturum açman gerekiyor."},{status:401});
 // Authorization is checked on the server against a single private owner row.
 const {data:allowed,error:permissionError}=await db.rpc("ua_can_invite_coaches");
 if(permissionError||allowed!==true)return NextResponse.json({error:"Bu asistan yalnızca platform sahibine özeldir."},{status:403});
 const apiKey=process.env.OPENAI_API_KEY;
 if(!apiKey)return NextResponse.json({error:"Özel asistan için sunucu API anahtarı henüz tanımlanmamış."},{status:503});
 let incoming:unknown;
 try{incoming=await request.json();}catch{return NextResponse.json({error:"Mesaj biçimi geçersiz."},{status:400});}
 if(!incoming||typeof incoming!=="object"||Array.isArray(incoming))return NextResponse.json({error:"Mesaj biçimi geçersiz."},{status:400});
 const raw=(incoming as {messages?:unknown}).messages;
 if(!Array.isArray(raw)||raw.length<1||raw.length>MAX_MESSAGES)return NextResponse.json({error:"Mesaj sınırı aşıldı."},{status:400});
 const messages:ChatMessage[]=[];
 for(const item of raw){
  if(!item||typeof item!=="object"||Array.isArray(item))return NextResponse.json({error:"Mesaj hatalı."},{status:400});
  const role=(item as {role?:unknown}).role;
  const content=(item as {content?:unknown}).content;
  if((role!=="user"&&role!=="assistant")||typeof content!=="string"||!content.trim()||content.length>MAX_CHARS)
   return NextResponse.json({error:"Mesaj uzunluğu veya içeriği geçersiz."},{status:400});
  messages.push({role,content:content.trim()});
 }
 if(messages[messages.length-1]?.role!=="user")return NextResponse.json({error:"Son mesaj kullanıcıya ait olmalı."},{status:400});
 const {data:claimed,error:usageError}=await db.rpc("ua_owner_ai_claim");
 if(usageError||claimed!==true)return NextResponse.json({error:"Günlük 30 istek sınırına ulaşıldı."},{status:429});
 const abort=new AbortController();
 const timeout=setTimeout(()=>abort.abort(),25000);
 try{
  const response=await fetch("https://api.openai.com/v1/responses",{
   method:"POST",signal:abort.signal,cache:"no-store",
   headers:{"Authorization":`Bearer ${apiKey}`,"Content-Type":"application/json"},
   body:JSON.stringify({
    model:process.env.OPENAI_MODEL||"gpt-4.1-mini",
    instructions:SYSTEM_INSTRUCTION,
    input:messages,
    max_output_tokens:850,
    store:false
   })
  });
  if(!response.ok){
   // Never forward raw provider errors: they may contain sensitive project details.
   let code="";
   try{
    const body=await response.json() as {error?:{code?:string;type?:string}};
    code=String(body.error?.code||body.error?.type||"").toLowerCase();
   }catch{ /* The status alone still identifies the failure category. */ }
   let explanation="OpenAI servisi isteği kabul etmedi. Railway sunucu kayıtlarından durum kodunu kontrol et.";
   if(response.status===401)explanation="OpenAI API anahtarı geçersiz veya iptal edilmiş görünüyor. Railway Variables içindeki OPENAI_API_KEY değerini kontrol et.";
   else if(response.status===403)explanation="Bu API anahtarının projede seçilen modele erişim yetkisi yok. OpenAI proje izinlerini kontrol et.";
   else if(code==="insufficient_quota"||code==="billing_hard_limit_reached")
    explanation="OpenAI API bakiyesi veya aylık harcama limiti yetersiz. Platform > Billing bölümünü kontrol et. ChatGPT aboneliği API bakiyesi sağlamaz.";
   else if(code==="model_not_found"||code==="invalid_model"||(response.status===404))
    explanation="Seçilen AI modeli bu API projesinde kullanılamıyor. Railway'deki OPENAI_MODEL değerini veya proje model izinlerini kontrol et.";
   else if(response.status===429)
    explanation="OpenAI hız/kullanım sınırına ulaşıldı. API projesinin rate limit ve kullanım bilgilerini kontrol et.";
   else if(response.status===400)
    explanation="OpenAI isteğin biçimini kabul etmedi. Destek için uygulamanın sunucu hata kodunu kontrol et.";
   console.error("Owner AI upstream rejected request",{status:response.status,code:code.slice(0,70)});
   return NextResponse.json({error:explanation},{status:502});
  }
  const data:unknown=await response.json();
  const root=data as {output?:Array<{type?:string;content?:Array<{type?:string;text?:string}>}>};
  const answer=root.output?.flatMap(part=>part.content??[]).filter(part=>part.type==="output_text").map(part=>part.text??"").join("\n").trim()??"";
  if(!answer)return NextResponse.json({error:"Asistandan yanıt alınamadı. Yeniden dene."},{status:502});
  return NextResponse.json({answer},{headers:{"Cache-Control":"no-store"}});
 }catch{
  return NextResponse.json({error:"Asistan yanıt veremedi. Bağlantıyı kontrol edip tekrar dene."},{status:502});
 }finally{clearTimeout(timeout);}
}
