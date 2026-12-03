export type MailKind = "welcome" | "training" | "nutrition" | "checkin" | "boss" | "reward";
const copy: Record<MailKind, [string,string,string]> = {
 welcome:["Undefined'e hoş geldin","Disiplin. İrade. Gelişim. Yolculuğun bugün başlıyor.","Uygulamayı aç"],
 training:["Yeni antrenman programın hazır","Koçunun hazırladığı programı uygulamadan inceleyebilirsin.","Antrenmanı aç"],
 nutrition:["Yeni beslenme programın hazır","Güncel beslenme planını uygulamadan inceleyebilirsin.","Beslenmeyi aç"],
 checkin:["Haftalık kontrol zamanı","Gelişimini kaydet ve koçunla paylaş.","Kontrolü aç"],
 boss:["Boss Arena etkinliği","Yeni etkinliği ve görevleri uygulamadan incele.","Arena'yı aç"],
 reward:["Ödül bildirimi","Ödül durumunu uygulamadan inceleyebilirsin.","Ödülleri aç"]
};
const escapeHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function renderMail(kind:MailKind, appUrl:string) {
 const url=new URL(appUrl);
 if(url.protocol!=="https:"||url.username||url.password)throw new Error("HTTPS application URL required");
 const [subject,body,cta]=copy[kind];
 return {subject,text:subject+"\n\n"+body+"\n"+url.href,html:`<!doctype html><html lang="tr"><body style="margin:0;background:#0b0d10;color:#f5f5f5;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="24"><tr><td align="center"><table role="presentation" width="100%" style="max-width:560px;background:#17191d;border:1px solid #a88949;border-radius:16px" cellpadding="28"><tr><td><p style="color:#d4af37;font-size:24px;font-weight:bold">UNDEFINED ATHLETICS</p><hr style="border:0;border-top:1px solid #685333"><h1 style="font-size:24px;color:#ffffff">${escapeHtml(subject)}</h1><p style="color:#dedede;line-height:1.6">${escapeHtml(body)}</p><p><a href="${escapeHtml(url.href)}" style="display:inline-block;background:#d4af37;color:#111;padding:14px 22px;border-radius:8px;text-decoration:none;font-weight:bold">${escapeHtml(cta)}</a></p><p style="font-size:12px;color:#b8b8b8">UNDEFINED ATHLETICS · DISCIPLINE IS EVERYTHING</p></td></tr></table></td></tr></table></body></html>`};
}
