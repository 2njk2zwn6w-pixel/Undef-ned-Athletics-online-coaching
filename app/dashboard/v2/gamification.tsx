"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { displayName, localDate, type Profile } from "@/lib/coaching/types";
import { Icon } from "./icons";
import styles from "./gamification.module.css";
import { RaidPanel } from "./raid";
import { CharacterPanel } from "./character";
import Link from "next/link";
import type { GameDestination } from "./command-core";

type Session = { athlete_id: string; log_date: string; completed_at: string | null };
type Meal = { athlete_id: string; log_date: string; payload: unknown };
type Checkin = { athlete_id: string; check_in_date: string };
type Result = { athlete_id: string; workouts: number; meals: number; checks: number; weekWorkouts: number; weekMeals: number; weekChecks: number; streak: number; points: number };
const START_OF_WEEK = (date: Date) => { const d = new Date(date); d.setHours(12,0,0,0); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return localDate(d); };
const points = (v: Pick<Result, "workouts" | "meals" | "checks">) => v.workouts * 100 + v.meals * 15 + v.checks * 50;
const isDone = (payload: unknown) => !!payload && typeof payload === "object" && !Array.isArray(payload) && (payload as {done?:unknown}).done === true;
const days = (date: string) => { const d = new Date(date + "T12:00:00"); return Number.isFinite(d.getTime()) ? d : null; };
function streakFrom(sessions: Session[], meals: Meal[], today: string) {
 const active = new Set<string>([...sessions.filter(s=>s.completed_at).map(s=>s.log_date), ...meals.filter(m=>isDone(m.payload)).map(m=>m.log_date)]);
 const current = days(today); if(!current)return 0;
 let streak = 0;
 if(!active.has(today)) current.setDate(current.getDate()-1);
 while(streak < 365 && active.has(localDate(current))) { streak++; current.setDate(current.getDate()-1); }
 return streak;
}
function summarize(id: string, sessions: Session[], meals: Meal[], checks: Checkin[], week: string, today: string): Result {
 const ownedSessions = sessions.filter(s => s.athlete_id === id && s.completed_at);
 const ownedMeals = meals.filter(m => m.athlete_id === id && isDone(m.payload));
 const ownedChecks = checks.filter(c => c.athlete_id === id);
 const workouts = ownedSessions.length, mealCount = ownedMeals.length, checkCount = ownedChecks.length;
 return {athlete_id:id, workouts, meals:mealCount, checks:checkCount, weekWorkouts:ownedSessions.filter(s=>s.log_date>=week).length, weekMeals:ownedMeals.filter(m=>m.log_date>=week).length, weekChecks:ownedChecks.filter(c=>c.check_in_date>=week).length, streak:streakFrom(ownedSessions,ownedMeals,today), points:points({workouts,meals:mealCount,checks:checkCount})};
}
const badges = [
 {title:"İlk adım",desc:"İlk antrenmanını tamamla",done:(r:Result)=>r.workouts>=1},
 {title:"İstikrarlı",desc:"7 antrenmanı tamamla",done:(r:Result)=>r.workouts>=7},
 {title:"Beslenme disiplini",desc:"20 öğün kaydet",done:(r:Result)=>r.meals>=20},
 {title:"Form takibi",desc:"İlk check-in gönder",done:(r:Result)=>r.checks>=1},
 {title:"Seri ustası",desc:"7 gün aralıksız takip yap",done:(r:Result)=>r.streak>=7},
 {title:"Altın lig",desc:"2.000 XP kazan",done:(r:Result)=>r.points>=2000},
];
const weeklyGoals = [{label:"Antrenman",field:"weekWorkouts" as const,goal:3},{label:"Yedim kaydı",field:"weekMeals" as const,goal:18},{label:"Haftalık kontrol",field:"weekChecks" as const,goal:1}];

export function GamePanel({athleteId,coach,athletes,active,focusSection}:{athleteId:string;coach:boolean;athletes:Profile[];active:boolean;focusSection?:{section:GameDestination;sequence:number}|null}) {
 const [all,setAll]=useState<Result[]>([]);
 const [gamePage,setGamePage]=useState<"boss"|"character"|"stats">("boss");
 const [handledFocus,setHandledFocus]=useState<number|null>(null);
 useEffect(()=>{
   if(!active||!focusSection||handledFocus===focusSection.sequence)return;
   const targetPage=focusSection.section==="boss"?"boss":focusSection.section==="achievements"?"stats":"character";
   if(gamePage!==targetPage){setGamePage(targetPage);return;}
   const targetId=`ua-core-${focusSection.section}`;
   const scroll=()=>{
     const section=document.getElementById(targetId);
     if(!section||section.closest("[hidden]"))return false;
     setHandledFocus(focusSection.sequence);
     section.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
     return true;
   };
   if(scroll())return;
   // Inventory and achievement cards mount after the authenticated Arena data arrives.
   // Observe only while the destination is pending, and stop if its panel is closed.
   const observer=new MutationObserver(()=>{
     if(scroll())observer.disconnect();
   });
   observer.observe(document.body,{childList:true,subtree:true});
   const timeout=window.setTimeout(()=>observer.disconnect(),6000);
   return ()=>{observer.disconnect();window.clearTimeout(timeout);};
 },[active,focusSection,gamePage,handledFocus]);
 const [loading,setLoading]=useState(true),[error,setError]=useState("");
 const reload=useCallback(async()=>{
   setLoading(true);setError("");
   try{
     const db=createClient();const {data:{user},error:authError}=await db.auth.getUser();
     if(authError||user?.id!==athleteId)throw new Error("Oturum doğrulanamadı.");
     const ids=coach?athletes.map(a=>a.id):[athleteId];
     if(!ids.length){setAll([]);return;}
     const now=new Date(),today=localDate(now),week=START_OF_WEEK(now);
     const [s,m,c]=await Promise.all([
       db.from("workout_sessions").select("athlete_id,log_date,completed_at").in("athlete_id",ids).not("completed_at","is",null).order("log_date",{ascending:false}).limit(2000),
       db.from("ua_v2_logs").select("athlete_id,log_date,payload").in("athlete_id",ids).eq("kind","meal").order("log_date",{ascending:false}).limit(5000),
       db.from("check_ins").select("athlete_id,check_in_date").in("athlete_id",ids).order("check_in_date",{ascending:false}).limit(1000)
     ]);
     if(s.error||m.error||c.error)throw new Error(s.error?.message||m.error?.message||c.error?.message||"Kayıtlar okunamadı.");
     setAll(ids.map(id=>summarize(id,s.data as Session[]||[],m.data as Meal[]||[],c.data as Checkin[]||[],week,today)).sort((a,b)=>b.points-a.points||a.athlete_id.localeCompare(b.athlete_id)));
   }catch(e){setError(e instanceof Error?e.message:"Oyun verileri alınamadı.");}finally{setLoading(false);}
 },[athleteId,coach,athletes]);
 useEffect(()=>{void reload();},[reload]);
 const own=all.find(x=>x.athlete_id===athleteId), leader=all[0];
 const personal=own ?? (!coach?{athlete_id:athleteId,workouts:0,meals:0,checks:0,weekWorkouts:0,weekMeals:0,weekChecks:0,streak:0,points:0}:undefined);
 const defeated=personal&&weeklyGoals.every(g=>personal[g.field]>=g.goal);
 const completed=personal?badges.filter(b=>b.done(personal)).length:0;
 const league=personal?personal.points>=2000?"Altın":personal.points>=750?"Gümüş":"Bronz":"—";
 const score=useMemo(()=>all.map((r,i)=>({r,name:coach?displayName(athletes.find(a=>a.id===r.athlete_id) ?? {full_name:"Sporcu"} as Profile):"Sen",rank:i+1})),[all,coach,athletes]);
 return <div className={styles.root}>
  <nav className={styles.gameNav} aria-label="Arena bölümleri">{([["boss","Boss Arena"],["character","Karakter"],["stats","XP ve rozetler"]] as const).map(([id,label])=><button type="button" key={id} aria-pressed={gamePage===id} onClick={()=>setGamePage(id)}>{label}</button>)}</nav>
  <div id="ua-core-boss" hidden={gamePage!=="boss"} style={{scrollMarginTop:24}}><RaidPanel userId={athleteId} coach={coach} active={active&&gamePage==="boss"} /></div>
  <div id="ua-core-character" hidden={gamePage!=="character"} style={{scrollMarginTop:24}}><CharacterPanel userId={athleteId} active={active&&gamePage==="character"}/></div>
  <div hidden={gamePage!=="stats"} className={styles.statsPage}>
  <section className={styles.hero}><div><span className={styles.overline}>UNDEFINED ARENA · GERÇEK PERFORMANS</span><h2>Her tekrar, bir seviye.</h2><p>Sadece kaydettiğin antrenmanlar, tamamlanan öğünler ve haftalık kontroller puan kazandırır. Sanal puanlar finansal değer taşımaz.</p></div><div className={styles.icon}><Icon name="trophy" width={44} height={44}/></div></section>
  <div className={styles.toolbar}><span>XP: Antrenman 100 · Öğün 15 · Check-in 50</span><button className="v2-button secondary" onClick={()=>void reload()} disabled={loading}><Icon name="refresh" width={17}/>{loading?"Yükleniyor":"Yenile"}</button></div>
  {error&&<div className="v2-error" role="alert">{error}</div>}
  {loading?<div className="v2-empty" role="status">Oyun istatistikleri hazırlanıyor…</div>:coach?<div className="v2-card"><h2>Koç ligi</h2><p className={styles.muted}>Yalnızca kendi sporcuların; oyun puanları gerçek kayıtlarından hesaplanır. Başka koçun sporcuları burada görünmez.</p>{score.length?<ol className={styles.ranking}>{score.map(({r,name,rank})=><li key={r.athlete_id}><span className={styles.rank}>{String(rank).padStart(2,"0")}</span><strong>{name}</strong><span>{r.workouts} antrenman · {r.meals} öğün</span><b>{r.points.toLocaleString("tr-TR")} XP</b></li>)}</ol>:<div className="v2-empty">Sporcu eklediğinde lig burada oluşacak.</div>}</div>:personal&&<>
   <div className={styles.metrics}><div className="v2-card"><small>TOPLAM XP</small><strong>{personal.points.toLocaleString("tr-TR")}</strong><span>{league} lig</span></div><div className="v2-card"><small>TAKİP SERİSİ</small><strong>{personal.streak} gün</strong><span>Aralıksız kayıt</span></div><div className="v2-card"><small>ROZETLER</small><strong>{completed}/{badges.length}</strong><span>Kazanılan rozet</span></div></div>
   <section className={styles.boss}><span className={styles.overline}>HAFTALIK BOSS</span><h2>{defeated?"Boss yenildi!":"Disiplin Sınavı"}</h2><p>Bu hafta üç görevi tamamla. Hedefler, pazartesi başlayan takvim haftasına göre yenilenir.</p>{weeklyGoals.map(g=>{const value=personal[g.field];return <div key={g.field} className={styles.goal}><div><strong>{g.label}</strong><span>{value}/{g.goal}</span></div><progress value={Math.min(value,g.goal)} max={g.goal}/></div>})}</section>
   <section className="v2-card" id="ua-core-achievements" style={{scrollMarginTop:24}}><h2>Rozet koleksiyonum</h2><div className={styles.badges}>{badges.map(b=><article className={b.done(personal)?styles.unlocked:styles.locked} key={b.title}><Icon name={b.done(personal)?"trophy":"calendar"} width={23}/><strong>{b.title}</strong><p>{b.desc}</p><small>{b.done(personal)?"Kazanıldı":"Henüz kilitli"}</small></article>)}</div></section>
  </>}
  <section className="v2-card" aria-label="Ürün kataloğu" style={{padding:16,marginBottom:16}}><h3 style={{margin:"0 0 12px",color:"#dfc187"}}>UNDEFINED · Ürün Kataloğu</h3><Link href="/dashboard?tab=shop" className="v2-button secondary" style={{display:"inline-flex",alignItems:"center",gap:10}}>Alışveriş Kataloğunu Aç <span aria-hidden="true">→</span></Link></section>
  </div>
 </div>;
}
