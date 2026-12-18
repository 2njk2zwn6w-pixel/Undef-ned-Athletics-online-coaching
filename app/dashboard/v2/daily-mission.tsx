"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { normalizeNutrition } from "@/lib/coaching/nutrition";
import { mealWasCompleted, selectDailyNutrition } from "@/lib/coaching/weekly-nutrition";
import {
  adjustWater, canSaveDailyMission, dailyCompletion, dailyMissionCalendar, dailyMissionLoadPhase,
  dailyMissionLoadScope, istanbulDay, selectDailyMissionDate, syncDailyMissionCalendar,
} from "@/lib/coaching/daily-mission";
import type { Profile } from "@/lib/coaching/types";
import styles from "./daily-mission.module.css";

type Draft = { water_liters: string; steps: string; cardio_minutes: string; sleep_hours: string; energy_level: string; notes: string };
type Summary = { meals: number; eaten: number; workouts: number; mealPlanUnavailable?: boolean };
type MissionLoad = { scope: string; phase: "loading" } | { scope: string; phase: "error"; message: string }
  | { scope: string; phase: "ready"; draft: Draft; summary: Summary; closedAt: string | null };
type Feedback = { scope: string; kind: "notice" | "error"; message: string };
type MissionProps = { athleteId: string; profile: Profile; onNavigate?: (tab: "training" | "nutrition") => void };
const empty = (): Draft => ({water_liters:"",steps:"",cardio_minutes:"",sleep_hours:"",energy_level:"",notes:""});
const emptySummary: Summary = { meals: 0, eaten: 0, workouts: 0 };
const trDate = istanbulDay;
const num = (s:string) => Number(s.replace(",",".")||"0");
const moods = ["","Çok düşük","Düşük","Orta","İyi","Çok iyi"];
type CounterKey=Exclude<keyof Draft,"notes">;
type CounterSpec={key:CounterKey;label:string;icon:string;unit:string;step:number;max:number};
const counters:CounterSpec[]=[
  {key:"water_liters",label:"Su",icon:"SU",unit:"L",step:.25,max:15},
  {key:"steps",label:"Adım",icon:"AD",unit:"",step:500,max:100000},
  {key:"cardio_minutes",label:"Kardiyo",icon:"KR",unit:"dk",step:5,max:1440},
  {key:"sleep_hours",label:"Uyku",icon:"UY",unit:"sa",step:.5,max:24},
  {key:"energy_level",label:"Enerji",icon:"EN",unit:"/5",step:1,max:5}
];
const fail = (e:unknown) => e instanceof Error ? e.message : (e as {message?:string})?.message || "Bir hata oluştu.";

export function DailyMission(props: MissionProps) {
  return <DailyMissionView key={props.athleteId} {...props} />;
}

function DailyMissionView({ athleteId, profile, onNavigate }: MissionProps) {
  const [calendar, setCalendar] = useState(() => dailyMissionCalendar());
  const { today, date, revision } = calendar;
  const scope = dailyMissionLoadScope(athleteId, date, revision);
  const [load, setLoad] = useState<MissionLoad | null>(null);
  const phase = dailyMissionLoadPhase(load, scope);
  const snapshot = load?.scope === scope && load.phase === "ready" ? load : null;
  const draft = snapshot?.draft ?? empty();
  const summary = snapshot?.summary ?? emptySummary;
  const closedAt = snapshot?.closedAt;
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState<Feedback|null>(null);
  const [expanded,setExpanded]=useState(true);
  const inflight=useRef(false);
  const version=useRef(0);
  const mounted=useRef(false);
  const editable=date===today;
  const canEdit=editable && snapshot!==null && !busy;
  const setMessage=(kind: Feedback["kind"],message:string)=>setFeedback({scope,kind,message});
  const reload=()=>setCalendar(current=>({...syncDailyMissionCalendar(current),revision:current.revision+1}));
  useEffect(()=>{
    mounted.current=true;
    return()=>{mounted.current=false;};
  },[]);
  const getData=useCallback(async()=>{
    const seq=++version.current;
    setLoad({ scope, phase: "loading" });
    try{
      const db=createClient();
      const [daily,plans,logs,workouts]=await Promise.all([
        db.from("daily_logs").select("water_liters,steps,cardio_minutes,sleep_hours,energy_level,notes,closed_at").eq("athlete_id",athleteId).eq("log_date",date).maybeSingle(),
        db.from("nutrition_plans").select("id,plan_data,coach_id,athlete_id,is_active").eq("athlete_id",athleteId).eq("is_active",true).limit(30),
        db.from("ua_v2_logs").select("entry_key,payload").eq("athlete_id",athleteId).eq("kind","meal").eq("log_date",date).limit(2000),
        db.from("workout_sessions").select("id",{count:"exact",head:true}).eq("athlete_id",athleteId).eq("log_date",date).not("completed_at","is",null),
      ]);
      const issue=daily.error||plans.error||logs.error||workouts.error;
      if(issue)throw issue;
      if(seq!==version.current)return;
      const menu=selectDailyNutrition(plans.data||[],date);
      const row=daily.data;
      const nextDraft: Draft = row ? {
        water_liters:row.water_liters==null?"":String(row.water_liters),
        steps:row.steps==null?"":String(row.steps),
        cardio_minutes:row.cardio_minutes==null?"":String(row.cardio_minutes),
        sleep_hours:row.sleep_hours==null?"":String(row.sleep_hours),
        energy_level:row.energy_level==null?"":String(row.energy_level),
        notes:row.notes||"",
      } : empty();
      const logged=new Map((logs.data||[]).map(r=>[r.entry_key,r.payload]));
      const all=menu.plans.flatMap(plan=>normalizeNutrition(plan.plan_data,plan.id).map(meal=>mealWasCompleted(logged, plan.id, meal)));
      setLoad({
        scope, phase: "ready", draft: nextDraft, closedAt: row?.closed_at ?? null,
        summary: { meals: all.length, eaten: all.filter(Boolean).length, workouts: workouts.count || 0, mealPlanUnavailable: menu.mode === "unavailable" },
      });
    } catch (error) {
      if (seq !== version.current) return;
      setLoad({ scope, phase: "error", message: "Günlük kayıtlar yüklenemedi: " + fail(error) });
    }
  },[athleteId,date,scope]);
  useEffect(()=>{void getData();return()=>{version.current++;};},[getData]);
  useEffect(()=>{
    const update=()=>setCalendar(current=>syncDailyMissionCalendar(current));
    const onVisible=()=>{if(document.visibilityState==="visible")update();};
    const id=window.setInterval(update,15000);
    window.addEventListener("focus",update);
    document.addEventListener("visibilitychange",onVisible);
    return()=>{window.clearInterval(id);window.removeEventListener("focus",update);document.removeEventListener("visibilitychange",onVisible);};
  },[]);
  function updateDraft(nextDraft: Draft){
    setLoad(current=>current?.scope===scope && current.phase==="ready" ? {...current,draft:nextDraft} : current);
  }
  function change(k:keyof Draft,v:string){
    if(!canEdit||inflight.current||date!==trDate())return;
    setLoad(current=>current?.scope===scope && current.phase==="ready" ? {...current,draft:{...current.draft,[k]:v}} : current);
    setFeedback(null);
  }
  async function save(finalize:boolean,nextDraft:Draft=draft){
    if(inflight.current||busy||!snapshot)return;
    if(!canSaveDailyMission(snapshot,scope,date)){
      if(date!==trDate())setCalendar(current=>syncDailyMissionCalendar(current));
      return;
    }
    if(finalize){
      if(summary.mealPlanUnavailable){setMessage("error","Öğün planı netleşmeden günü tamamlandı olarak işaretleyemezsin.");return;}
      const completion=dailyCompletion({
        water:num(nextDraft.water_liters),
        waterTarget:Number(profile.daily_water_target_l||0),
        meals:summary.meals,
        eaten:summary.eaten,
        sleepHours:num(nextDraft.sleep_hours),
        energy:nextDraft.energy_level?Number(nextDraft.energy_level):null
      });
      if(completion.done!==completion.total){
        setMessage("error","Günü tamamlamak için günlük görevlerini bitir ("+completion.done+"/"+completion.total+"). Eksiklerini kaydedip sonra tamamlayabilirsin.");
        return;
      }
    }
    const values={
      water_liters:num(nextDraft.water_liters),
      steps:num(nextDraft.steps),
      cardio_minutes:num(nextDraft.cardio_minutes),
      sleep_hours:num(nextDraft.sleep_hours),
      energy_level:nextDraft.energy_level?Number(nextDraft.energy_level):null
    };
    if(!Number.isFinite(values.water_liters)||values.water_liters<0||values.water_liters>15||
       !Number.isInteger(values.steps)||values.steps<0||values.steps>100000||
       !Number.isInteger(values.cardio_minutes)||values.cardio_minutes<0||values.cardio_minutes>1440||
       !Number.isFinite(values.sleep_hours)||values.sleep_hours<0||values.sleep_hours>24||
       (values.energy_level!==null&&(!Number.isInteger(values.energy_level)||values.energy_level<1||values.energy_level>5))){
      setMessage("error","Değerleri geçerli aralıkta doldur.");return;
    }
    // Use one instant for the final day check and write timestamps; never save a stale selection after midnight.
    const now=new Date();
    if(!canSaveDailyMission(snapshot,scope,date,now)){
      setCalendar(current=>syncDailyMissionCalendar(current,now));
      return;
    }
    inflight.current=true;setBusy(true);setFeedback(null);
    try{
      const timestamp=now.toISOString();
      const data={athlete_id:athleteId,log_date:date,...values,notes:nextDraft.notes.trim(),updated_at:timestamp,...(finalize?{closed_at:timestamp}:{})};
      const r=await createClient().from("daily_logs").upsert(data,{onConflict:"athlete_id,log_date"}).select("id,closed_at").single();
      if(r.error||!r.data)throw r.error||new Error("Kayıt doğrulanamadı.");
      if(!mounted.current)return;
      const updatedClosedAt=r.data.closed_at;
      setLoad(current=>current?.scope===scope && current.phase==="ready" ? {...current,closedAt:updatedClosedAt} : current);
      setMessage("notice",finalize?"Gün tamamlandı. Raporun koçunla paylaşılabilecek şekilde kaydedildi.":"Kaydedildi. Gece 00.00'a kadar düzenleyebilirsin.");
    }catch(error){if(mounted.current)setMessage("error",fail(error));}
    finally{inflight.current=false;if(mounted.current)setBusy(false);}
  }
  const quickSave = (patch:Partial<Draft>) => {
    if(!snapshot||inflight.current||busy||!canSaveDailyMission(snapshot,scope,date)){
      if(date!==trDate())setCalendar(current=>syncDailyMissionCalendar(current));
      return;
    }
    const next={...snapshot.draft,...patch};
    updateDraft(next);
    void save(false,next);
  };
  const adjustCounter=(spec:CounterSpec,delta:number)=>{
    if(!canEdit||inflight.current)return;
    const before=num(draft[spec.key]);
    const rounded=spec.key==="water_liters"
      ?adjustWater(before,delta)
      :Math.min(spec.max,Math.max(0,Math.round((before+delta)*100)/100));
    const after=spec.key==="steps"||spec.key==="cardio_minutes"||spec.key==="energy_level"
      ?Math.round(rounded):rounded;
    const value=spec.key==="energy_level"&&after===0?"":String(after);
    quickSave({[spec.key]:value});
  };
  const water=num(draft.water_liters),target=Number(profile.daily_water_target_l||0);
  const mission=dailyCompletion({water,waterTarget:target,meals:summary.meals,eaten:summary.eaten,sleepHours:num(draft.sleep_hours),energy:draft.energy_level?Number(draft.energy_level):null});
  const currentFeedback=feedback?.scope===scope?feedback:null;
  return <section className={"v2-card "+styles.root} aria-label="Günlük görevler ve gün sonu">
    <header className={styles.heading}>
      <div className={styles.headingCopy}>
        <p className={styles.kicker}>UNDEFINED DAILY</p>
        <h2>Günlük Görevler</h2>
      </div>
      <label className={styles.datePicker}>
        <span className={styles.dateFrame}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg>
          <span className={styles.dateText} aria-hidden="true">{new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T12:00:00Z"))}</span>
          <input className={styles.dateNative} type="date" aria-label="Takip günü seç" max={today} value={date} disabled={busy} onChange={e=>{const value=e.target.value;setCalendar(current=>selectDailyMissionDate(syncDailyMissionCalendar(current),value));}}/>
        </span>
      </label>
    </header>
    <div className={styles.summaryBar}>
      <div className={styles.summaryTop}><strong>{editable?"Bugünkü ilerlemen":"Seçili günün ilerlemesi"}</strong><span>{snapshot?mission.done+"/"+mission.total+" · %"+mission.percent:phase==="error"?"Kayıtlar yüklenemedi":"Yükleniyor…"}</span></div>
      {snapshot&&<progress value={mission.done} max={mission.total} aria-label="Günlük görev ilerlemesi"/>}
      <button type="button" className={styles.toggle} aria-expanded={expanded} aria-controls="daily-mission-details" onClick={()=>setExpanded(value=>!value)}>
        <span>{expanded?"Görevleri gizle":"Görevleri göster"}</span>
        <span className={styles.toggleChevron} aria-hidden="true">{expanded?"⌃":"⌄"}</span>
      </button>
    </div>
    {load?.scope===scope&&load.phase==="error"&&<p className="v2-error" role="alert">{load.message} <button type="button" className="v2-button secondary" disabled={busy} onClick={reload}>Tekrar dene</button></p>}
    {currentFeedback&&<p className={currentFeedback.kind==="error"?"v2-error":"v2-success"} role={currentFeedback.kind==="error"?"alert":"status"}>{currentFeedback.message}</p>}
    <div id="daily-mission-details" className={styles.missionDetails} hidden={!expanded}>
      <p className={styles.detailsHint}>Su, öğün, antrenman, enerji ve uyku takibini gece 00.00'dan önce tamamla.</p>
    <div className={styles.metrics} aria-label="Günlük takip kısa kontrolleri">
      {counters.map(spec=>{
        const value=num(draft[spec.key]);
        const display=spec.key==="energy_level"&&!draft.energy_level?"—"
          :spec.key==="steps"?value.toLocaleString("tr-TR")
          :value.toLocaleString("tr-TR",{maximumFractionDigits:2});
        const hint=spec.key==="water_liters"
          ?(Number(profile.daily_water_target_l||0)>0
            ?String(profile.daily_water_target_l)+" L hedef · ±250 ml"
            :"±250 ml")
          :spec.key==="energy_level"?(draft.energy_level?moods[value]:"Bugün nasıl hissediyorsun?")
          :"±"+spec.step.toLocaleString("tr-TR")+" "+(spec.unit||"adım");
        return <div className={styles.metricCompact} key={spec.key}>
          <div className={styles.metricHeader}>
            <span className={styles.metricIcon} aria-hidden="true">{spec.icon}</span>
            <span>{spec.label}</span>
          </div>
          <div className={styles.metricStepper} role="group" aria-label={spec.label+" miktarını ayarla"}>
            <button type="button" className={styles.metricAdjust}
              aria-label={spec.label+" azalt ("+spec.step+" "+spec.unit+")"}
              disabled={!canEdit||value<=0}
              onClick={()=>adjustCounter(spec,-spec.step)}>−</button>
            <output className={styles.metricValue} aria-label={spec.label+" değeri"}>
              <strong>{snapshot?display:phase==="loading"?"…":"—"}</strong>{spec.unit&&<small>{spec.unit}</small>}
            </output>
            <button type="button" className={styles.metricAdjust}
              aria-label={spec.label+" artır ("+spec.step+" "+spec.unit+")"}
              disabled={!canEdit||value>=spec.max}
              onClick={()=>adjustCounter(spec,spec.step)}>+</button>
          </div>
          <small className={styles.metricHint}>{hint}</small>
        </div>;
      })}
      <div className={styles.missionShortcut}>
        <span aria-hidden="true">ÖĞ</span>
        <div><strong>Öğünler</strong><small>{snapshot?(summary.mealPlanUnavailable?"Öğün planı kontrol edilmeli":summary.eaten+" / "+summary.meals+" tamamlandı"):phase==="loading"?"…":"—"}</small></div>
        <button type="button" onClick={()=>onNavigate?.("nutrition")} disabled={!onNavigate}>Aç ↗</button>
        <button type="button" onClick={reload} disabled={busy||phase==="loading"} aria-label="Öğün tamamlanma durumunu yenile" title="Öğünleri yenile">↻</button>
      </div>
    </div>
    <div className={styles.trainingShortcut}>
      <button type="button" disabled={!onNavigate} onClick={()=>onNavigate?.("training")}>Antrenmana git</button>
      <span>{snapshot ? (summary.workouts ? "✓ "+summary.workouts+" antrenman tamamlandı" : "Antrenmanı programından kaydet") : phase==="loading"?"Yükleniyor…":"Kayıt alınamadı"}</span>
    </div>
    {date!==today&&<p className={styles.archived} role="status">Bu gün arşivlendi. Geçmiş kayıtları görüntüleyebilirsin, ancak değiştiremezsin.</p>}
    {closedAt&&<p className={styles.success} role="status">✓ Gün sonu tamamlandı · {new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",dateStyle:"short",timeStyle:"short"}).format(new Date(closedAt))}</p>}
    <form className={styles.form} onSubmit={(e:FormEvent)=>{e.preventDefault();void save(false);}}>
      <details className={styles.optionalNote}>
        <summary>Günlük not ekle <span>(isteğe bağlı)</span></summary>
        <label className="v2-field">Günün notu<textarea className="v2-input" rows={2} maxLength={2000}
          value={draft.notes} disabled={!canEdit}
          onChange={e=>change("notes",e.target.value)} placeholder="Bugün nasıl hissettin?"/></label>
      </details>
      {editable&&<div className={styles.actions}>
        <button className="v2-button secondary" type="submit" disabled={!canEdit}>{phase==="loading"?"Yükleniyor…":busy?"Kaydediliyor…":"Diğer bilgileri kaydet"}</button>
        <button className="v2-button" type="button" onClick={()=>void save(true)} disabled={!canEdit||mission.done!==mission.total}>{busy?"Kaydediliyor…":"✓ Günü tamamla"}</button>
      </div>}
      <p className={styles.hint}>Günlük veriler Türkiye saatiyle 00.00'da yeni güne geçer; geçmiş kayıtların korunur.</p>
    </form>
    </div>
  </section>;
}
