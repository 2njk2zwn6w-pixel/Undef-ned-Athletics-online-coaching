"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { createClient } from "@/utils/supabase/client";
import { Icon } from "./icons";
import styles from "./raid.module.css";

type Raider = { athlete_id: string; alias: string; damage: number; is_me: boolean };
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
function BossPortrait({code,health}:{code:string;health:number}){
 return <svg className={styles.portrait} viewBox="0 0 440 350" role="img" aria-label="Siyah ve altın zırhlı, özgün Undefined boss figürü">
  <defs><radialGradient id="bossGlow"><stop stopColor="#c9ad79" stopOpacity=".26"/><stop offset="1" stopColor="#090b0f" stopOpacity="0"/></radialGradient><linearGradient id="bossMetal" x2="0.8" y2="1"><stop stopColor="#5c5960"/><stop offset=".5" stopColor="#272a31"/><stop offset="1" stopColor="#0b0e14"/></linearGradient></defs>
  <ellipse cx="220" cy="170" rx="180" ry="155" fill="url(#bossGlow)"/>
  <path d={code==="king"?"M135 119 112 28l59 43 49-62 49 62 59-43-23 91":code==="void"?"M140 100 68 34l31 120 32 33M300 100l72-66-31 120-32 33":"M143 111 91 35l73 56M297 111l52-76-73 56"} fill="#181c23" stroke="currentColor" strokeWidth="3"/>
  <path d="M165 150 118 156 72 228 116 260 153 235 167 324H273L287 235 324 260 368 228 322 156 275 150Z" fill="url(#bossMetal)" stroke="currentColor" strokeWidth="3"/>
  <path d="M174 152 196 187 220 199 244 187 266 152 263 270 220 294 177 270Z" fill="#11151d" stroke="currentColor" strokeWidth="3"/>
  <path d="M165 113Q220 50 275 113L267 163 240 183H200L173 163Z" fill="url(#bossMetal)" stroke="currentColor" strokeWidth="3"/>
  <path d={code==="iron"?"M171 115 155 59l37 26 28-41 28 41 37-26-16 56":"M167 121 142 66l49 28 29-44 29 44 49-28-25 55"} fill="#171b22" stroke="currentColor" strokeWidth="3"/>
  <path d="m189 130 23 10-25 9m64-19-23 10 25 9" stroke="#e2bc72" strokeWidth={health>0?5:1} strokeLinecap="round"/>
  <path d="m220 168-9 13h18l-9-13M220 199v85m-42-55 37 20m47-20-37 20" stroke="#bd9862" strokeWidth={health<=50?4:2}/>
  <path d="M120 156 59 171 84 262 132 270M320 156l61 15-25 91-48 8" fill="none" stroke="currentColor" strokeWidth="5"/>
  {health<=75&&<path d="m185 101 20 35-11 26 22 24m55-77-20 32 11 22-18 30m-60 47 25 17m60-18-25 17" fill="none" stroke="#f0c675" strokeWidth={health<=25?5:3}/>}
  {code==="king"&&<path d="M190 96 204 69l16 15 16-15 14 27Z" fill="#c3a66f"/>}
 </svg>;
}
const phase=(pct:number)=>pct<=0?"YIKILDI":pct<=25?"SON DİRENİŞ":pct<=50?"GOLD RAGE":pct<=75?"ZIRHI KIRILDI":"ZIRHI BÜTÜN";
export function RaidPanel({userId}:{userId:string}){
 const [data,setData]=useState<Raid|null>(null);
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState("");
 const [now,setNow]=useState(()=>Date.now());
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
 useEffect(()=>{void load();},[load]);
 useEffect(()=>{
  const clock=window.setInterval(()=>setNow(Date.now()),1000);
  const refresh=window.setInterval(()=>{if(!document.hidden)void load();},30000);
  const focus=()=>{if(!document.hidden)void load();};
  window.addEventListener("focus",focus);
  return ()=>{window.clearInterval(clock);window.clearInterval(refresh);window.removeEventListener("focus",focus);};
 },[load]);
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
  {!!data.past?.length&&<details className={styles.history}><summary>Önceki boss savaşları</summary>{data.past.map(p=><p key={p.round_no}><strong>{p.boss}</strong><span>{p.state==="defeated"?"Yıkıldı":"Süre doldu"} · {p.winner||"Kazanan yok"}{p.award_state==="pending_review"?" · Ödül onayı bekleniyor":""}</span></p>)}</details>}
  {error&&<p role="alert" className="v2-error">{error}</p>}
 </section>;
}
