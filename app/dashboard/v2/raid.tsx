"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createClient } from "@/utils/supabase/client";
import { Icon } from "./icons";
import styles from "./raid.module.css";
import { BossVisual } from "./boss-art";

type CoachReward = { boss_id: number; boss: string; prize: string };
type Raider = { athlete_id: string; alias: string; damage: number; is_me: boolean };
type Award = { round_no: number; boss: string; winner_alias: string; prize: string; ends_at: string };
type Past = { round_no: number; boss: string; state: string; winner: string|null; award_state: string|null };
type Raid = {
 round_no: number; name: string; title: string; code: string; hp: number; color: string;
 prize: string; ends_at: string; starts_at: string; state: "scheduled"|"active"|"defeated"|"escaped";
 total_damage: number; my_damage: number; leaders: Raider[]; winner: string|null;
 award_state: string|null; past: Past[];
};
const fmt=(v:number)=>Math.max(0,Number(v)||0).toLocaleString("tr-TR");
const millis=(v:string)=>Number.isFinite(new Date(v).getTime())?new Date(v).getTime():0;
const countdown=(v:number)=>{
 const s=Math.max(0,Math.floor(v/1000));
 return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(n=>String(n).padStart(2,"0")).join(":");
};
const phase=(pct:number)=>pct<=0?"YIKILDI":pct<=25?"SON DİRENİŞ":pct<=50?"GOLD RAGE":pct<=75?"ZIRHI KIRILDI":"ZIRHI BÜTÜN";
const upcomingBosses=["OBSIDIAN GUARD","IRON REIGN","VOID HUNTER","TITAN OF DISCIPLINE","THE UNDEFINED KING"];
const awardLabel=(state:string|null)=>state==="approved"?"Ödül onaylandı":state==="rejected"?"Ödül reddedildi":state==="pending_review"?"Ödül incelemede":"";
export function RaidPanel({userId,coach=false,active=true}:{userId:string;coach?:boolean;active?:boolean}){
 const [data,setData]=useState<Raid|null>(null);
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState("");
 const [now,setNow]=useState(()=>Date.now());
 const [awards,setAwards]=useState<Award[]>([]);
 const [reviewing,setReviewing]=useState<number|null>(null);
 const [reviewMessage,setReviewMessage]=useState("");
 const lastDamage=useRef<{round:number;total:number;mine:number}|null>(null);
 const [impact,setImpact]=useState<{key:number;amount:number;personal:boolean}|null>(null);
 const nextImpactKey=useRef(0);
 const load=useCallback(async()=>{
  setBusy(true);setError("");
  try{
   const db=createClient();
   const auth=await db.auth.getUser();
   if(auth.error||auth.data.user?.id!==userId)throw new Error("Oturumun doğrulanamadı.");
   const result=await db.rpc("raid_overview");
   if(result.error)throw result.error;
   if(!result.data||typeof result.data!=="object")throw new Error("Raid bilgisi alınamadı.");
   const next=result.data as Raid;
   const total=Math.max(0,Number(next.total_damage)||0);
   const mine=Math.max(0,Number(next.my_damage)||0);
   const previous=lastDamage.current;
   if(previous?.round===next.round_no && total>previous.total){
     const delta=total-previous.total;
     const personal=mine>previous.mine;
     const key=++nextImpactKey.current;
     setImpact({key,amount:personal?mine-previous.mine:delta,personal});
   }
   lastDamage.current={round:next.round_no,total,mine};
   setData(next);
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
 useEffect(()=>{if(active){void load();void refreshAwards();}},[active,load,refreshAwards]);
 useEffect(()=>{
   if(!impact)return;
   const timeout=window.setTimeout(()=>setImpact(value=>value?.key===impact.key?null:value),2100);
   return ()=>window.clearTimeout(timeout);
 },[impact]);
 useEffect(()=>{
  const clock=window.setInterval(()=>setNow(Date.now()),1000);
  const refresh=window.setInterval(()=>{if(active&&!document.hidden){void load();void refreshAwards();}},30000);
  const focus=()=>{if(active&&!document.hidden){void load();void refreshAwards();}};
  window.addEventListener("focus",focus);
  return ()=>{window.clearInterval(clock);window.clearInterval(refresh);window.removeEventListener("focus",focus);};
 },[active,load,refreshAwards]);
 if(!data)return <div className={styles.shell}><div className={styles.top}><span className={styles.eyebrow}>UNDEFINED · BOSS RAID</span><button className="v2-button secondary" onClick={()=>void load()} disabled={busy}>Yenile</button></div><p role={error?"alert":"status"}>{error||"Raid arenası yükleniyor…"}</p></div>;
 const hp=Math.max(1,Number(data.hp)||1);
 const done=Math.min(hp,Math.max(0,Number(data.total_damage)||0));
 const left=Math.max(0,hp-done);
 const pct=left/hp*100;
 const scheduled=data.state==="scheduled"||now<millis(data.starts_at);
 const finished=!scheduled&&(data.state!=="active"||now>=millis(data.ends_at));
 const teamDamage=Math.max(0,Number(data.total_damage)||0);
 const personalDamage=Math.max(0,Number(data.my_damage)||0);
 const myShare=teamDamage>0?personalDamage/teamDamage*100:0;
 const bossProgress=done/hp*100;
 const nextMilestone=[25,50,75,100].find(mark=>bossProgress<mark);
 const milestoneLabel=nextMilestone===undefined?"BOSS YIKILDI":`Sıradaki eşik: %${nextMilestone}`;
 const raidRewardStatus=data.state==="defeated"
   ?data.award_state==="approved"?"Ödül koç tarafından onaylandı":data.award_state==="rejected"?"Ödül onaylanmadı":"Kazanan için ödül incelemesi bekleniyor"
   :data.state==="escaped"?"Bu turda boss yenilemedi; ödül oluşmadı":scheduled?"İlk boss 7 Aralık Pazartesi 08.00’de başlayacak":"Birincilik ödülü boss yenilirse değerlendirilir";
 const topDamage=Math.max(1,...data.leaders.map(p=>Math.max(0,Number(p.damage)||0)));
 const nextRaidIndex=(Math.max(0,Number(data.round_no)||0)+1)%upcomingBosses.length;
 const nextRaidAt=millis(data.ends_at);
 const nextRaidWait=Math.max(0,nextRaidAt-now);
 const shouldShowNextRaid=!scheduled&&(data.state!=="active"||nextRaidWait<=24*60*60*1000);
 const safeColor=/^#[0-9a-f]{6}$/i.test(data.color)?data.color:"#d4b77c";
 return <section className={styles.shell} aria-label="Undefined Arena ortak boss savaşı" style={{"--raid-accent":safeColor} as CSSProperties}>
  <div className={styles.top}><span className={styles.eyebrow}>UNDEFINED ARENA / RAID {String(Number(data.round_no)+1).padStart(2,"0")}</span><span className={styles.state}>{scheduled?"7 ARALIK · 08.00":data.state==="defeated"?"BOSS YIKILDI":finished?"RAID BİTTİ":"72 SAATLİK RAID"}</span></div>
  <div className={styles.hero}>
   <div className={`${styles.art} ${impact?styles.hitFlash:""} ${data.state==="defeated"?styles.defeated:""}`}>
      <BossVisual code={data.code} health={pct}/>
      {impact&&<div key={impact.key} className={styles.damageFloat} role="status" aria-live="polite">−{fmt(impact.amount)} DMG <small>{impact.personal?"SENİN VURUŞUN":"TAKIM VURUŞU"}</small></div>}
      <span className={styles.phase}>{phase(pct)}</span>
    </div>
   <div className={styles.detail}>
    <span className={styles.eyebrow}>{data.title}</span><h2>{data.name}</h2>
    <p>Koçunun takımındaki sporcular aynı boss'a saldırıyor. Gerçek antrenman setleri hasar verir. Normal programını takip et; ekstra ağır çalışman gerekmez.</p>
    <div className={styles.clock}><small>{scheduled?"BOSS BAŞLAMASINA KALAN":"KALAN SÜRE"}</small><strong>{scheduled?countdown(millis(data.starts_at)-now):finished?"00:00:00":countdown(millis(data.ends_at)-now)}</strong></div>
    <div className={styles.health}><strong>BOSS HP</strong><span>{fmt(left)} / {fmt(hp)}</span></div>
    <progress className={styles.bar} value={left} max={hp} aria-label="Boss kalan canı"/>
    <small className={styles.hint}>Takım toplamı: {fmt(teamDamage)} DMG · Boss canının %{bossProgress.toLocaleString("tr-TR",{maximumFractionDigits:1})} kadarı eritildi.</small>
    <div className={styles.milestones} aria-label="Boss hasar aşamaları">
      {[25,50,75,100].map(mark=><span key={mark} className={bossProgress>=mark?styles.milestoneWon:styles.milestonePending} aria-label={`Boss canının yüzde ${mark} kadarı: ${bossProgress>=mark?"tamamlandı":"bekleniyor"}`}>{bossProgress>=mark?"✦":"◆"} %{mark}</span>)}
    </div>
    <small className={styles.milestoneText}>{milestoneLabel} · Savaş ilerlemesi gerçek, kaydedilmiş setlerden hesaplanır.</small>
    <div className={styles.metrics}><div><small>SENİN HASARIN</small><strong>{fmt(data.my_damage)} DMG</strong></div><div><small>TAKIMDAKİ PAYIN</small><strong>%{myShare.toLocaleString("tr-TR",{maximumFractionDigits:1})}</strong></div><div><small>BİRİNCİLİK ÖDÜLÜ</small><strong>{data.prize}</strong></div></div>
   </div>
  </div>
  {data.state==="defeated"&&<section className={styles.victory} aria-live="polite">
    <span className={styles.victoryGlyph}>✦</span><div><strong>ZAFER! BOSS YENİLDİ</strong>
    <p>{data.name} mağlup edildi. En yüksek hasar: {data.winner??"Hesaplanıyor"}. Ödül koç incelemesinden sonra kesinleşir.</p></div>
  </section>}
  {data.state==="escaped"&&<section className={styles.raidExpired} role="status"><strong>RAID SÜRESİ DOLDU</strong><p>Boss yenilemedi. Bir sonraki boss savaşında yeniden deneyebilirsin.</p></section>}
  {shouldShowNextRaid&&<section className={styles.nextRaid} aria-label="Sıradaki boss">
    <div><span className={styles.eyebrow}>SIRADAKİ MÜCADELE · RAID {String(Number(data.round_no)+2).padStart(2,"0")}</span>
      <strong>{upcomingBosses[nextRaidIndex]}</strong>
      <p>Yeni boss mevcut 72 saatlik turun bitişinde açılır. Sonuçlar ve ödül incelemeleri raid geçmişinde saklanır.</p>
    </div>
    <div className={styles.nextCountdown}><small>BAŞLAMASINA KALAN</small><strong>{countdown(nextRaidWait)}</strong></div>
  </section>}
  <section className={styles.rewardTrack} aria-label="Raid ödülü durumu">
    <div className={styles.rewardGlyph} aria-hidden="true">✦</div>
    <div><span className={styles.eyebrow}>RAID ÖDÜLÜ</span><strong>{data.prize}</strong><p>{raidRewardStatus}. Kazanımlar yalnızca koç incelemesi sonrası kesinleşir.</p></div>
  </section>
  <div className={styles.cols}>
   <details className={`${styles.board} ${styles.compactRaidDetails}`}><summary><strong>Raid sıralaması</strong><small>{data.leaders.length} sporcu</small></summary><div className={styles.compactRaidBody}><div className={styles.boardTop}><h3>Sıralama</h3><button className="v2-button secondary" disabled={busy} onClick={()=>void load()}><Icon name="refresh" width={16}/>{busy?"Yükleniyor":"Yenile"}</button></div>
    {data.leaders.length?<ol>{data.leaders.map((p,i)=><li key={p.athlete_id} className={p.is_me?styles.me:""}><span>{String(i+1).padStart(2,"0")}</span><div className={styles.raider}><b>{p.alias}</b><progress value={Math.max(0,Number(p.damage)||0)} max={topDamage} aria-label={`${p.alias} raid hasarı`}/></div><strong>{fmt(p.damage)} DMG</strong></li>)}</ol>:<p>Henüz hasar kaydı yok. İlk seti tamamlayan sen ol!</p>}
   </div></details>
   <details className={`${styles.rules} ${styles.compactRaidDetails}`}><summary><strong>Kurallar ve ödüller</strong></summary><div className={styles.compactRaidBody}><p>Her boss 72 saat aktif. Tamamlanan gerçek setler, tekrar ve vücut ağırlığına göre hesaplanır. Aynı set iki defa sayılmaz.</p><p>Set başına en fazla 2.000 DMG, sporcu başına günlük 15.000 DMG sınırı. Geçerli set tekrar aralığı 1–30. Kilon kayıtlıysa hesaplamada kullanılır; kayıtlı değilse standart 100 kg tabanı uygulanır.</p><p>Normal programını takip et. Hasar için ekstra ağır çalışmana gerek yok.</p><div className={styles.prize}><Icon name="trophy" width={20}/>{data.state==="defeated"?"Lider: "+(data.winner||"Belirlenecek")+" · Ödül koç kontrolünde":data.state==="escaped"?"Süre sona erdi. Yeni boss açıldı.":"Ödül: "+data.prize+" · Sonuç koç tarafından doğrulanır"}</div></div></details>
  </div>
  {coach&&<details className={styles.compactRaidDetails}><summary><strong>Raid ödüllerim</strong><small>Yönet</small></summary><div className={styles.compactRaidBody}><CoachRaidRewards onSaved={load}/></div></details>}
  {coach&&<details className={`${styles.reviews} ${styles.compactRaidDetails}`} aria-label="Koç ödül onayları"><summary><strong>Koç ödül onayı</strong><small>{awards.length} bekliyor</small></summary><div className={styles.compactRaidBody}>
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
  </div></details>}
  {!!data.past?.length&&<details className={styles.history}><summary>Önceki boss savaşları</summary>{data.past.map(p=><p key={p.round_no}><strong>{p.boss}</strong><span>{p.state==="defeated"?"Yıkıldı":"Süre doldu"} · {p.winner||"Kazanan yok"}{awardLabel(p.award_state)? " · "+awardLabel(p.award_state):""}</span></p>)}</details>}
  {error&&<p role="alert" className="v2-error">{error}</p>}
 </section>;
}

function CoachRaidRewards({onSaved}:{onSaved:()=>Promise<void>}){
 const [rewards,setRewards]=useState<CoachReward[]>([]);
 const [drafts,setDrafts]=useState<Record<number,string>>({});
 const [saving,setSaving]=useState<number|null>(null);
 const [message,setMessage]=useState("");
 const [loading,setLoading]=useState(true);
 const refresh=useCallback(async()=>{
   setLoading(true);
   try{
     const {data,error}=await createClient().rpc("raid_coach_rewards");
     if(error)throw error;
     const list=(Array.isArray(data)?data:[]) as CoachReward[];
     setRewards(list);
     setDrafts(Object.fromEntries(list.map(item=>[item.boss_id,item.prize])));
   }catch(error){setMessage(error instanceof Error?error.message:"Raid ödülleri okunamadı.");}
   finally{setLoading(false);}
 },[]);
 useEffect(()=>{void refresh();},[refresh]);
 async function saveReward(id:number){
   const value=(drafts[id]??"").trim();
   if(value.length<2||value.length>140){setMessage("Ödül açıklaması 2–140 karakter olmalı.");return;}
   setSaving(id);setMessage("");
   try{
     const {error}=await createClient().rpc("raid_set_reward",{p_boss_id:id,p_prize:value});
     if(error)throw error;
     setMessage("Ödül kaydedildi. Başlamış raidlerin ödülü değişmez.");
     await refresh();
     await onSaved();
   }catch(error){setMessage(error instanceof Error?error.message:"Ödül kaydedilemedi.");}
   finally{setSaving(null);}
 }
 return <section className={styles.reviews} aria-label="Koç raid ödül yönetimi">
   <div className={styles.boardTop}><h3>Raid ödüllerim</h3><button type="button" className="v2-button secondary" onClick={()=>void refresh()} disabled={loading||saving!==null}>Yenile</button></div>
   <p>Bu ödüller yalnızca senin koçluk takımın içindir. Diğer koçlar kendi ödüllerini belirler. Tur başladıktan sonra ödülü sabit kalır.</p>
   {loading?<p role="status">Ödüller yükleniyor…</p>:<div className={styles.rewardEditorGrid}>{rewards.map(item=>
     <form key={item.boss_id} className={styles.rewardEditor} onSubmit={e=>{e.preventDefault();void saveReward(item.boss_id);}}>
       <label htmlFor={`raid-reward-${item.boss_id}`}><strong>{item.boss}</strong></label>
       <input id={`raid-reward-${item.boss_id}`} className="v2-input" type="text" maxLength={140}
         value={drafts[item.boss_id]??""} onChange={e=>setDrafts(old=>({...old,[item.boss_id]:e.target.value}))}
         placeholder="Örn. 1 aylık koçluk hediyesi" required minLength={2}/>
       <button type="submit" className="v2-button" disabled={saving!==null||!(drafts[item.boss_id]??"").trim()}>{saving===item.boss_id?"Kaydediliyor…":"Ödülü kaydet"}</button>
     </form>)}</div>}
   {message&&<p role="status">{message}</p>}
 </section>;
}
