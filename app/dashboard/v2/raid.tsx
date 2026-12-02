"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { createClient } from "@/utils/supabase/client";
import { Icon } from "./icons";
import styles from "./raid.module.css";

type Raider = { athlete_id: string; alias: string; damage: number; is_me: boolean };
type Award = { round_no: number; boss: string; winner_alias: string; prize: string; ends_at: string };
type Past = { round_no: number; boss: string; state: string; winner: string|null; award_state: string|null };
type Raid = {
 round_no: number; name: string; title: string; code: string; hp: number; color: string;
 prize: string; ends_at: string; starts_at: string; state: "active"|"defeated"|"escaped";
 total_damage: number; my_damage: number; leaders: Raider[]; winner: string|null;
 award_state: string|null; past: Past[];
};
const fmt=(v:number)=>Math.max(0,Number(v)||0).toLocaleString("tr-TR");
const millis=(v:string)=>Number.isFinite(new Date(v).getTime())?new Date(v).getTime():0;
const countdown=(v:number)=>{
 const s=Math.max(0,Math.floor(v/1000));
 return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(n=>String(n).padStart(2,"0")).join(":");
};
function BossPortrait({code,health}:{code:string;health:number}) {
 const king=code==="king";
 const voidBorn=code==="void";
 const iron=code==="iron";
 const shattered=health<=75;
 const enraged=health<=30;
 const accent=voidBorn?"#a68bff":iron?"#ff9f56":king?"#f4cc76":"#d7b980";
 const eye=voidBorn?"#b7a3ff":enraged?"#ff8656":"#ffca78";
 const prefix="arena-"+(king?"king":voidBorn?"void":iron?"iron":"sentinel");
 return <svg className={styles.portrait} viewBox="0 0 660 600" role="img" aria-label={king?"Altın taçlı karanlık imparator":voidBorn?"Mor enerjiyle çevrili boşluk muhafızı":iron?"Alevli demir savaş lordu":"Devasa zırhlı arena savaşçısı"}>
  <defs>
   <radialGradient id={prefix+"-sky"} cx="50%" cy="32%" r="73%"><stop stopColor={voidBorn?"#30214b":iron?"#3d251c":"#292619"}/><stop offset=".52" stopColor="#14151b"/><stop offset="1" stopColor="#05070b"/></radialGradient>
   <linearGradient id={prefix+"-steel"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#85848c"/><stop offset=".15" stopColor="#353945"/><stop offset=".48" stopColor="#10131b"/><stop offset=".72" stopColor="#3a404b"/><stop offset="1" stopColor="#080a10"/></linearGradient>
   <linearGradient id={prefix+"-gold"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0b5"/><stop offset=".34" stopColor={accent}/><stop offset=".7" stopColor="#72532a"/><stop offset="1" stopColor="#e7c37d"/></linearGradient>
   <radialGradient id={prefix+"-ember"}><stop stopColor={accent} stopOpacity=".9"/><stop offset="1" stopColor={accent} stopOpacity="0"/></radialGradient>
   <filter id={prefix+"-glow"} x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="8"/></filter>
   <filter id={prefix+"-eye"} x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>
  <rect width="660" height="600" fill={"url(#"+prefix+"-sky)"}/>
  <g opacity=".22" stroke={accent} fill="none">
   <circle cx="330" cy="271" r="224" strokeWidth="1.5" strokeDasharray="2 12"/>
   <circle cx="330" cy="271" r="183" strokeWidth="3" strokeDasharray="95 23 15 18"/>
   <circle cx="330" cy="271" r="154" strokeWidth=".7"/>
   <path d="M330 20V130 M330 422V575 M18 272H155 M505 272H642" strokeWidth="2"/>
  </g>
  <ellipse cx="330" cy="350" rx="236" ry="240" fill={"url(#"+prefix+"-ember)"} opacity=".25"/>
  <path d="M0 485 75 421 104 456 171 387 217 439 330 384 424 441 497 396 558 452 614 413 660 468V600H0Z" fill="#0b0e14" opacity=".8"/>
  <path d="M50 600 98 381 149 292 226 240 310 270 350 271 433 240 512 292 562 381 612 600Z" fill="#07090e" stroke="#4d4439" strokeWidth="5"/>
  <path d="M83 600 124 411 153 359 219 337 279 395 244 600Z M577 600 536 411 507 359 441 337 381 395 416 600Z" fill={"url(#"+prefix+"-steel)"} stroke={"url(#"+prefix+"-gold)"} strokeWidth="5"/>
  <path d="M105 408 138 320 217 272 271 315 253 400 196 437 136 435Z M555 408 522 320 443 272 389 315 407 400 464 437 524 435Z" fill={"url(#"+prefix+"-steel)"} stroke={"url(#"+prefix+"-gold)"} strokeWidth="6"/>
  <path d="M111 343 151 311 199 307 177 343 127 370Z M549 343 509 311 461 307 483 343 533 370Z" fill={"url(#"+prefix+"-gold)"} opacity=".85"/>
  <path d="M134 380 179 362 235 379 197 404Z M526 380 481 362 425 379 463 404Z" fill="#090c13" stroke={accent} strokeWidth="2"/>
  <path d="M205 600 232 379 285 337 375 337 428 379 455 600Z" fill={"url(#"+prefix+"-steel)"} stroke={"url(#"+prefix+"-gold)"} strokeWidth="7"/>
  <path d="M231 390 283 368 330 412 377 368 429 390 407 520 330 571 253 520Z" fill="#11151c" stroke="#77717a" strokeWidth="4"/>
  <path d="M261 429 309 448 330 485 351 448 399 429 381 502 330 542 279 502Z" fill={"url(#"+prefix+"-steel)"} stroke={"url(#"+prefix+"-gold)"} strokeWidth="3"/>
  <path d="M330 406 330 534 M273 472 309 495 M387 472 351 495" stroke={accent} strokeWidth="3" opacity=".75"/>
  <path d="M258 343 239 245 256 163 294 123 365 123 404 163 421 245 402 343 365 377H295Z" fill={"url(#"+prefix+"-steel)"} stroke={"url(#"+prefix+"-gold)"} strokeWidth="7"/>
  <path d="M255 229 289 194 371 194 405 229 390 310 358 348 302 348 270 310Z" fill="#080a12" stroke="#62616a" strokeWidth="3"/>
  <path d="M273 246 309 258 330 266 351 258 387 246 376 287 330 303 284 287Z" fill="#1c1e27" stroke={accent} strokeWidth="2"/>
  <path d="M273 248 309 260 319 278 280 270Z M387 248 351 260 341 278 380 270Z" fill={eye} filter={"url(#"+prefix+"-eye)"} opacity=".9"/>
  <path d="M273 248 309 260 319 278 280 270Z M387 248 351 260 341 278 380 270Z" fill={eye}/>
  <path d="M307 311 330 296 353 311 345 332 315 332Z" fill={"url(#"+prefix+"-gold)"}/>
  <path d="M283 345 306 366 354 366 377 345" fill="none" stroke={accent} strokeWidth="5"/>
  <path d="M263 197 223 104 258 125 272 83 305 122 330 40 355 122 388 83 402 125 437 104 397 197 368 169 330 177 292 169Z" fill={king?"url(#"+prefix+"-gold)":"url(#"+prefix+"-steel)"} stroke={"url(#"+prefix+"-gold)"} strokeWidth="6"/>
  <path d={voidBorn?"M225 156 178 63 229 92 251 59 275 121 M435 156 482 63 431 92 409 59 385 121":iron?"M239 169 197 52 272 114 298 58 M421 169 463 52 388 114 362 58":"M255 165 213 83 273 125 M405 165 447 83 387 125"} stroke={"url(#"+prefix+"-gold)"} strokeWidth="8" fill="none" strokeLinejoin="bevel"/>
  <path d="M330 65V154" stroke="#fff0bc" strokeWidth={king?7:3} opacity=".85"/>
  <path d="M295 175 330 162 365 175" fill="none" stroke="#d7bb83" strokeWidth="3"/>
  <path d="M170 478 203 455 187 556 M490 478 457 455 473 556" fill="none" stroke={accent} strokeWidth="4"/>
  <g opacity=".9">
   {Array.from({length:20},(_,i)=>{const x=(47+i*109)%614;const y=(41+i*71)%520;const s=i%3+1;return <circle key={i} cx={x} cy={y} r={s} fill={accent} opacity={i%3===0?".8":".35"}/>;})}
  </g>
  {shattered&&<g fill="none" stroke={enraged?"#ffc1a0":accent} strokeWidth={enraged?7:4} strokeLinecap="round" filter={enraged?"url(#"+prefix+"-glow)":undefined}><path d="M309 174 298 220 316 250 303 308 327 333 M402 218 380 254 393 283 373 317 M298 397 316 449 297 488 321 524"/><path d="M169 326 194 357 171 386 M481 323 463 354 481 397"/></g>}
  {shattered&&<g fill="none" stroke="#f5d38d" strokeWidth="2"><path d="M309 174 298 220 316 250 303 308 327 333 M402 218 380 254 393 283 373 317"/></g>}
  <path d="M0 570Q180 538 330 564T660 565V600H0Z" fill="#05060a" opacity=".72"/>
 </svg>;
}
const phase=(pct:number)=>pct<=0?"YIKILDI":pct<=25?"SON DİRENİŞ":pct<=50?"GOLD RAGE":pct<=75?"ZIRHI KIRILDI":"ZIRHI BÜTÜN";
export function RaidPanel({userId,coach=false}:{userId:string;coach?:boolean}){
 const [data,setData]=useState<Raid|null>(null);
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState("");
 const [now,setNow]=useState(()=>Date.now());
 const [awards,setAwards]=useState<Award[]>([]);
 const [reviewing,setReviewing]=useState<number|null>(null);
 const [reviewMessage,setReviewMessage]=useState("");
 const load=useCallback(async()=>{
  setBusy(true);setError("");
  try{
   const db=createClient();
   const auth=await db.auth.getUser();
   if(auth.error||auth.data.user?.id!==userId)throw new Error("Oturumun doğrulanamadı.");
   const result=await db.rpc("raid_overview");
   if(result.error)throw result.error;
   if(!result.data||typeof result.data!=="object")throw new Error("Raid bilgisi alınamadı.");
   setData(result.data as Raid);
  }catch(e){setError(e instanceof Error?e.message:"Boss bilgileri alınamadı.");}
  finally{setBusy(false);}
 },[userId]);
 const refreshAwards=useCallback(async()=>{
   if(!coach)return;
   try{
     const result=await createClient().rpc("raid_review_queue");
     if(result.error)throw result.error;
     setAwards(Array.isArray(result.data)?result.data as Award[]:[]);
   }catch(e){setReviewMessage(e instanceof Error?e.message:"Ödül listesi alınamadı.");}
 },[coach]);
 useEffect(()=>{void refreshAwards();},[refreshAwards]);
 async function reviewAward(round:number,decision:"approved"|"rejected"){
   if(reviewing!==null)return;
   setReviewing(round);setReviewMessage("");
   try{
     const result=await createClient().rpc("raid_review_award",{p_round:round,p_decision:decision});
     if(result.error)throw result.error;
     setReviewMessage(decision==="approved"?"Ödül onaylandı. Teslimat kaydını ayrıca tut.":"Ödül reddedildi.");
     await Promise.all([refreshAwards(),load()]);
   }catch(e){setReviewMessage(e instanceof Error?e.message:"İşlem tamamlanamadı.");}
   finally{setReviewing(null);}
 }
 useEffect(()=>{void load();},[load]);
 useEffect(()=>{
  const clock=window.setInterval(()=>setNow(Date.now()),1000);
  const refresh=window.setInterval(()=>{if(!document.hidden){void load();void refreshAwards();}},30000);
  const focus=()=>{if(!document.hidden){void load();void refreshAwards();}};
  window.addEventListener("focus",focus);
  return ()=>{window.clearInterval(clock);window.clearInterval(refresh);window.removeEventListener("focus",focus);};
 },[load,refreshAwards]);
 if(!data)return <div className={styles.shell}><div className={styles.top}><span className={styles.eyebrow}>UNDEFINED · BOSS RAID</span><button className="v2-button secondary" onClick={()=>void load()} disabled={busy}>Yenile</button></div><p role={error?"alert":"status"}>{error||"Raid arenası yükleniyor…"}</p></div>;
 const hp=Math.max(1,Number(data.hp)||1);
 const done=Math.min(hp,Math.max(0,Number(data.total_damage)||0));
 const left=Math.max(0,hp-done);
 const pct=left/hp*100;
 const finished=data.state!=="active"||now>=millis(data.ends_at);
 const teamDamage=Math.max(0,Number(data.total_damage)||0);
 const personalDamage=Math.max(0,Number(data.my_damage)||0);
 const myShare=teamDamage>0?personalDamage/teamDamage*100:0;
 const bossProgress=done/hp*100;
 const topDamage=Math.max(1,...data.leaders.map(p=>Math.max(0,Number(p.damage)||0)));
 const safeColor=/^#[0-9a-f]{6}$/i.test(data.color)?data.color:"#d4b77c";
 return <section className={styles.shell} aria-label="Undefined Arena ortak boss savaşı" style={{"--raid-accent":safeColor} as CSSProperties}>
  <div className={styles.top}><span className={styles.eyebrow}>UNDEFINED ARENA / RAID {String(Number(data.round_no)+1).padStart(2,"0")}</span><span className={styles.state}>{data.state==="defeated"?"BOSS YIKILDI":finished?"RAID BİTTİ":"72 SAATLİK RAID"}</span></div>
  <div className={styles.hero}>
   <div className={styles.art}><BossPortrait code={data.code} health={pct}/><span className={styles.phase}>{phase(pct)}</span></div>
   <div className={styles.detail}>
    <span className={styles.eyebrow}>{data.title}</span><h2>{data.name}</h2>
    <p>Herkes aynı boss'a saldırıyor. Kaydettiğin gerçek antrenman setleri otomatik hasar verir ve katkın sıralamaya işlenir.</p>
    <div className={styles.clock}><small>KALAN SÜRE</small><strong>{finished?"00:00:00":countdown(millis(data.ends_at)-now)}</strong></div>
    <div className={styles.health}><strong>BOSS HP</strong><span>{fmt(left)} / {fmt(hp)}</span></div>
    <progress className={styles.bar} value={left} max={hp} aria-label="Boss kalan canı"/>
    <small className={styles.hint}>Takım toplamı: {fmt(teamDamage)} DMG · Boss canının %{bossProgress.toLocaleString("tr-TR",{maximumFractionDigits:1})} kadarı eritildi.</small>
    <div className={styles.metrics}><div><small>SENİN HASARIN</small><strong>{fmt(data.my_damage)} DMG</strong></div><div><small>TAKIMDAKİ PAYIN</small><strong>%{myShare.toLocaleString("tr-TR",{maximumFractionDigits:1})}</strong></div><div><small>BİRİNCİLİK ÖDÜLÜ</small><strong>{data.prize}</strong></div></div>
   </div>
  </div>
  <div className={styles.cols}>
   <section className={styles.board}><div className={styles.boardTop}><h3>Raid sıralaması</h3><button className="v2-button secondary" disabled={busy} onClick={()=>void load()}><Icon name="refresh" width={16}/>{busy?"Yükleniyor":"Yenile"}</button></div>
    {data.leaders.length?<ol>{data.leaders.map((p,i)=><li key={p.athlete_id} className={p.is_me?styles.me:""}><span>{String(i+1).padStart(2,"0")}</span><div className={styles.raider}><b>{p.is_me?"Sen":p.alias}</b><progress value={Math.max(0,Number(p.damage)||0)} max={topDamage} aria-label={`${p.is_me?"Sen":p.alias} raid hasarı`}/></div><strong>{fmt(p.damage)} DMG</strong></li>)}</ol>:<p>Henüz hasar kaydı yok. İlk seti tamamlayan sen ol!</p>}
   </section>
   <section className={styles.rules}><h3>Kurallar ve ödüller</h3><p>Her boss 72 saat aktif. Tamamlanan gerçek setler, tekrar ve vücut ağırlığına göre hesaplanır. Aynı set iki defa sayılmaz.</p><p>Set başına en fazla 2.000 DMG, sporcu başına günlük 15.000 DMG sınırı. Geçerli set tekrar aralığı 1–30; profilinde 40–250 kg aralığında vücut ağırlığı olmalı.</p><p>Normal programını takip et. Hasar için ekstra ağır çalışmana gerek yok.</p><div className={styles.prize}><Icon name="trophy" width={20}/>{data.state==="defeated"?"Lider: "+(data.winner||"Belirlenecek")+" · Ödül koç kontrolünde":data.state==="escaped"?"Süre sona erdi. Yeni boss açıldı.":"Ödül: "+data.prize+" · Sonuç koç tarafından doğrulanır"}</div></section>
  </div>
  {coach&&<section className={styles.reviews} aria-label="Koç ödül onayları">
    <div className={styles.boardTop}><h3>Koç ödül onayı</h3><button className="v2-button secondary" onClick={()=>void refreshAwards()}>Yenile</button></div>
    <p>Yalnızca sana bağlı kazanan sporcuların bekleyen ödülleri. Onay, fiziksel ödülün teslim edildiği anlamına gelmez.</p>
    {awards.length===0?<p>İnceleme bekleyen ödül bulunmuyor.</p>:awards.map(a=><article className={styles.reviewItem} key={a.round_no}>
      <div><strong>{a.boss} · Raid {a.round_no+1}</strong><small>{a.winner_alias} · {a.prize}</small></div>
      <div className={styles.reviewActions}>
        <button className="v2-button" disabled={reviewing!==null} onClick={()=>void reviewAward(a.round_no,"approved")}>{reviewing===a.round_no?"İşleniyor…":"Onayla"}</button>
        <button className="v2-button secondary" disabled={reviewing!==null} onClick={()=>void reviewAward(a.round_no,"rejected")}>Reddet</button>
      </div>
    </article>)}
    {reviewMessage&&<p role="status">{reviewMessage}</p>}
  </section>}
  {!!data.past?.length&&<details className={styles.history}><summary>Önceki boss savaşları</summary>{data.past.map(p=><p key={p.round_no}><strong>{p.boss}</strong><span>{p.state==="defeated"?"Yıkıldı":"Süre doldu"} · {p.winner||"Kazanan yok"}{p.award_state==="pending_review"?" · Ödül onayı bekleniyor":""}</span></p>)}</details>}
  {error&&<p role="alert" className="v2-error">{error}</p>}
 </section>;
}
