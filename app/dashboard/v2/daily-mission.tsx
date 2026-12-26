"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { normalizeNutrition } from "@/lib/coaching/nutrition";
import { adjustWater, dailyCompletion, istanbulDay } from "@/lib/coaching/daily-mission";
import type { Profile } from "@/lib/coaching/types";
import styles from "./daily-mission.module.css";

type Draft = { water_liters: string; steps: string; cardio_minutes: string; sleep_hours: string; energy_level: string; notes: string };
type Summary = { meals: number; eaten: number; workouts: number };
const empty = (): Draft => ({water_liters:"",steps:"",cardio_minutes:"",sleep_hours:"",energy_level:"",notes:""});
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

export function DailyMission({athleteId,profile,onNavigate}:{athleteId:string;profile:Profile;onNavigate?:(tab:"training"|"nutrition")=>void}){
 const ui=useUiLanguage();

  const [today,setToday]=useState(trDate);
  const [date,setDate]=useState(trDate);
  const [draft,setDraft]=useState<Draft>(empty);
  const [summary,setSummary]=useState<Summary>({meals:0,eaten:0,workouts:0});
  const [closedAt,setClosedAt]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [revision,setRevision]=useState(0);
  const [expanded,setExpanded]=useState(true);
  const inflight=useRef(false);
  const version=useRef(0);
  const editable=date===today;
  const getData=useCallback(async()=>{
    const seq=++version.current;
    setLoading(true);setError("");setNotice("");
    const db=createClient();
    try{
      const [daily,plans,logs,workouts]=await Promise.all([
        db.from("daily_logs").select("water_liters,steps,cardio_minutes,sleep_hours,energy_level,notes,closed_at").eq("athlete_id",athleteId).eq("log_date",date).maybeSingle(),
        db.from("nutrition_plans").select("id,plan_data").eq("athlete_id",athleteId).eq("is_active",true).limit(30),
        db.from("ua_v2_logs").select("entry_key,payload").eq("athlete_id",athleteId).eq("kind","meal").eq("log_date",date).limit(2000),
        db.from("workout_sessions").select("id",{count:"exact",head:true}).eq("athlete_id",athleteId).eq("log_date",date).not("completed_at","is",null),
      ]);
      const issue=daily.error||plans.error||logs.error||workouts.error;
      if(issue)throw issue;
      if(seq!==version.current)return;
      const row=daily.data;
      setDraft(row?{
        water_liters:row.water_liters==null?"":String(row.water_liters),
        steps:row.steps==null?"":String(row.steps),
        cardio_minutes:row.cardio_minutes==null?"":String(row.cardio_minutes),
        sleep_hours:row.sleep_hours==null?"":String(row.sleep_hours),
        energy_level:row.energy_level==null?"":String(row.energy_level),
        notes:row.notes||"",
      }:empty());
      setClosedAt(row?.closed_at??null);
      const logged=new Map((logs.data||[]).map(r=>[r.entry_key,r.payload]));
      const all=(plans.data||[]).flatMap(plan=>normalizeNutrition(plan.plan_data,plan.id).map(meal=>{
        const payload=logged.get(plan.id+":"+meal.id)??(meal.legacy_entry?logged.get(meal.legacy_entry):null);
        return payload&&typeof payload==="object"&&!Array.isArray(payload)&&(payload as {done?:boolean}).done===true;
      }));
      setSummary({meals:all.length,eaten:all.filter(Boolean).length,workouts:workouts.count||0});
    }catch(e){if(seq===version.current)setError(fail(e));}
    finally{if(seq===version.current)setLoading(false);}
  },[athleteId,date]);
  useEffect(()=>{void getData();return()=>{version.current++;};},[getData,revision]);
  useEffect(()=>{
    const update=()=>{
      const next=trDate();
      setToday(previous => {
        if (previous!==next) setDate(current => current===previous ? next : current);
        return next;
      });
    };
    const id=window.setInterval(update,15000);
    window.addEventListener("focus",update);
    return()=>{window.clearInterval(id);window.removeEventListener("focus",update);};
  },[]);
  function change(k:keyof Draft,v:string){setDraft(o=>({...o,[k]:v}));setNotice("");}
  async function save(finalize:boolean,nextDraft:Draft=draft){
    if(inflight.current||loading)return;
    if(date!==trDate()){setError("Günün tarihi değişti. Türkiye saatine göre geçmiş günler düzenlenemez.");setToday(trDate());return;}
    if(finalize){
      const completion=dailyCompletion({
        water:num(nextDraft.water_liters),
        waterTarget:Number(profile.daily_water_target_l||0),
        meals:summary.meals,
        eaten:summary.eaten,
        sleepHours:num(nextDraft.sleep_hours),
        energy:nextDraft.energy_level?Number(nextDraft.energy_level):null
      });
      if(completion.done!==completion.total){
        setError("Günü tamamlamak için günlük görevlerini bitir ("+completion.done+"/"+completion.total+"). Eksiklerini kaydedip sonra tamamlayabilirsin.");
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
      setError("Değerleri geçerli aralıkta doldur.");return;
    }
    inflight.current=true;setBusy(true);setError("");setNotice("");
    try{
      const data={athlete_id:athleteId,log_date:date,...values,notes:nextDraft.notes.trim(),updated_at:new Date().toISOString(),...(finalize?{closed_at:new Date().toISOString()}:{})};
      const r=await createClient().from("daily_logs").upsert(data,{onConflict:"athlete_id,log_date"}).select("id,closed_at").single();
      if(r.error||!r.data)throw r.error||new Error("Kayıt doğrulanamadı.");
      setClosedAt(r.data.closed_at);
      setNotice(finalize?"Gün tamamlandı. Raporun koçunla paylaşılabilecek şekilde kaydedildi.":"Kaydedildi. Gece 00.00'a kadar düzenleyebilirsin.");
    }catch(e){setError(fail(e));}
    finally{inflight.current=false;setBusy(false);}
  }
  const quickSave = (patch:Partial<Draft>) => {
    if(busy||loading||!editable)return;
    const next={...draft,...patch};
    setDraft(next);
    void save(false,next);
  };
  const adjustCounter=(spec:CounterSpec,delta:number)=>{
    if(busy||loading||!editable)return;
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
  return <section className={"v2-card "+styles.root} aria-label={ui("Günlük görevler ve gün sonu")}>
    <header className={styles.heading}>
      <div className={styles.headingCopy}>
        <p className={styles.kicker}>UNDEFINED DAILY</p>
        <h2>{""+ui("Günlük Görevler")+""}</h2>
      </div>
      <label className={styles.datePicker}>
        <span className={styles.dateFrame}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg>
          <span className={styles.dateText} aria-hidden="true">{new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"short",year:"numeric"}).format(new Date(date+"T12:00:00"))}</span>
          <input className={styles.dateNative} type="date" aria-label={ui("Takip günü seç")} max={today} value={date} disabled={busy} onChange={e=>setDate(e.target.value)}/>
        </span>
      </label>
    </header>
    <div className={styles.summaryBar}>
      <div className={styles.summaryTop}><strong>{""+ui("Bugünkü ilerlemen")+""}</strong><span>{loading?ui("Yükleniyor…"):mission.done+"/"+mission.total+" · %"+mission.percent}</span></div>
      <progress value={mission.done} max={mission.total} aria-label={ui("Günlük görev ilerlemesi")}/>
      <button type="button" className={styles.toggle} aria-expanded={expanded} aria-controls="daily-mission-details" onClick={()=>setExpanded(value=>!value)}>
        <span>{expanded?ui("Görevleri gizle"):ui("Görevleri göster")}</span>
        <span className={styles.toggleChevron} aria-hidden="true">{expanded?"⌃":"⌄"}</span>
      </button>
    </div>
    {error&&<p className="v2-error" role="alert">{ui(error)}</p>}
    {notice&&<p className="v2-success" role="status">{ui(notice)}</p>}
    <div id="daily-mission-details" className={styles.missionDetails} hidden={!expanded}>
      <p className={styles.detailsHint}>{""+ui("Su, öğün, antrenman, enerji ve uyku takibini gece 00.00'dan önce tamamla.")+""}</p>
    <div className={styles.metrics} aria-label={ui("Günlük takip kısa kontrolleri")}>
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
          :"±"+spec.step.toLocaleString("tr-TR")+" "+ui(spec.unit||"adım");
        return <div className={styles.metricCompact} key={spec.key}>
          <div className={styles.metricHeader}>
            <span className={styles.metricIcon} aria-hidden="true">{spec.icon}</span>
            <span>{ui(spec.label)}</span>
          </div>
          <div className={styles.metricStepper} role="group" aria-label={ui(spec.label)+ui(" miktarını ayarla")}>
            <button type="button" className={styles.metricAdjust}
              aria-label={ui(spec.label)+ui(" azalt (")+spec.step+" "+ui(spec.unit)+")"}
              disabled={!editable||busy||loading||value<=0}
              onClick={()=>adjustCounter(spec,-spec.step)}>−</button>
            <output className={styles.metricValue} aria-label={ui(spec.label)+ui(" değeri")}>
              <strong>{loading?"…":display}</strong>{spec.unit&&<small>{ui(spec.unit)}</small>}
            </output>
            <button type="button" className={styles.metricAdjust}
              aria-label={ui(spec.label)+ui(" artır (")+spec.step+" "+ui(spec.unit)+")"}
              disabled={!editable||busy||loading||value>=spec.max}
              onClick={()=>adjustCounter(spec,spec.step)}>+</button>
          </div>
          <small className={styles.metricHint}>{ui(hint)}</small>
        </div>;
      })}
      <div className={styles.missionShortcut}>
        <span aria-hidden="true">{""+ui("ÖĞ")+""}</span>
        <div><strong>{""+ui("Öğünler")+""}</strong><small>{loading?"…":summary.eaten+" / "+summary.meals+ui(" tamamlandı")}</small></div>
        <button type="button" onClick={()=>onNavigate?.("nutrition")} disabled={!onNavigate}>{""+ui("Aç ↗")+""}</button>
        <button type="button" onClick={()=>setRevision(v=>v+1)} disabled={busy||loading} aria-label={ui("Öğün tamamlanma durumunu yenile")} title={ui("Öğünleri yenile")}>↻</button>
      </div>
    </div>
    <div className={styles.trainingShortcut}>
      <button type="button" disabled={!onNavigate} onClick={()=>onNavigate?.("training")}>{""+ui("Antrenmana git")+""}</button>
      <span>{summary.workouts ? "✓ "+summary.workouts+ui(" antrenman tamamlandı") : ui("Antrenmanı programından kaydet")}</span>
    </div>
    {!editable&&<p className={styles.archived} role="status">{""+ui("Bu gün arşivlendi. Geçmiş kayıtları görüntüleyebilirsin, ancak değiştiremezsin.")+""}</p>}
    {closedAt&&<p className={styles.success} role="status">{""+ui("✓ Gün sonu tamamlandı ·")+" "}{new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",dateStyle:"short",timeStyle:"short"}).format(new Date(closedAt))}</p>}
    <form className={styles.form} onSubmit={(e:FormEvent)=>{e.preventDefault();void save(false);}}>
      <details className={styles.optionalNote}>
        <summary>{""+ui("Günlük not ekle")+" "}<span>{""+ui("(isteğe bağlı)")+""}</span></summary>
        <label className="v2-field">{""+ui("Günün notu")+""}<textarea className="v2-input" rows={2} maxLength={2000}
          value={draft.notes} disabled={!editable||busy||loading}
          onChange={e=>change("notes",e.target.value)} placeholder={ui("Bugün nasıl hissettin?")}/></label>
      </details>
      {editable&&<div className={styles.actions}>
        <button className="v2-button secondary" type="submit" disabled={busy||loading}>{loading?ui("Yükleniyor…"):busy?ui("Kaydediliyor…"):ui("Diğer bilgileri kaydet")}</button>
        <button className="v2-button" type="button" onClick={()=>void save(true)} disabled={busy||loading||mission.done!==mission.total}>{busy?ui("Kaydediliyor…"):ui("✓ Günü tamamla")}</button>
      </div>}
      <p className={styles.hint}>{""+ui("Günlük veriler Türkiye saatiyle 00.00'da yeni güne geçer; geçmiş kayıtların korunur.")+""}</p>
    </form>
    </div>
  </section>;
}

