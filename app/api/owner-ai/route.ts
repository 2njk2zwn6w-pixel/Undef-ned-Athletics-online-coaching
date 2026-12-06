import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessage={role:"user"|"assistant";content:string};
const MAX_MESSAGES=12;
const MAX_CHARS=2400;
const SYSTEM_INSTRUCTION = "Sen Undefined Athletics koçluk panelinin yalnızca platform sahibine ait özel yapay zekâ asistanısın. Türkçe, samimi ama profesyonel cevap ver. Eğitim, programlama, işletme, koçluk ve uygulama fikirlerine yardımcı ol. Kendi başına sistemde değişiklik yapabildiğini veya gerçek sporcu verilerini gördüğünü iddia etme. Sana gönderilmeyen hiçbir özel veriyi bildiğini söyleme. Tıbbi tanı koyma. Asla hesap şifresi veya API anahtarı isteme.";

type ProviderError = { error?: { code?: unknown; type?: unknown; message?: unknown } };
function safeProviderError(status:number, payload:unknown):string{
 const root=payload&&typeof payload==="object"?payload as ProviderError:{};
 const code=typeof root.error?.code==="string"?root.error.code:"";
 const type=typeof root.error?.type==="string"?root.error.type:"";
 if(code==="invalid_api_key"||status===401)return "OpenAI API anahtarı geçersiz veya yanlış kopyalanmış. Railway Variables bölümündeki OPENAI_API_KEY değerini kontrol et.";
 if(code==="credit_balance_exhausted"||code==="insufficient_quota"||type==="insufficient_quota")
  return "OpenAI API kredin/bakiyen tükenmiş veya kullanım limitin dolmuş. platform.openai.com üzerinden Billing bölümünü kontrol et.";
 if(code==="model_not_found"||code==="model_not_available"||code==="model_not_allowed")
  return "Seçili yapay zekâ modeli bu API projesinde kullanılamıyor. Railway'deki OPENAI_MODEL değerini kontrol et.";
 if(status===403)return "API projenin model veya organizasyon erişim izni yok. OpenAI API proje yetkilerini kontrol et.";
 if(status===429)return "OpenAI API hız, bakiye veya kullanım sınırına ulaşıldı. API Billing ve Limits bölümünü kontrol et.";
 if(status===400)return "OpenAI API isteği kabul etmedi. Model ve API proje ayarlarını kontrol et.";
 if(status>=500)return "OpenAI sunucusu geçici hata döndürdü. Bir süre sonra yeniden dene.";
 return "OpenAI API bağlantısı başarısız. API projesinin Billing ve Limits ayarlarını kontrol et.";
}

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
   // Never forward raw upstream messages: they may contain provider metadata.
   let details:unknown=null;
   try{details=await response.json();}catch{/* Upstream may return non-JSON */ }
   const code=details&&typeof details==="object"&&"error" in details
    ?((details as ProviderError).error?.code??(details as ProviderError).error?.type):null;
   console.error("Owner AI upstream status",response.status,
    typeof code==="string"&&/^[a-z_]{1,50}$/.test(code)?code:"unknown");
   return NextResponse.json({error:safeProviderError(response.status,details)},{status:502,headers:{"Cache-Control":"no-store"}});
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
