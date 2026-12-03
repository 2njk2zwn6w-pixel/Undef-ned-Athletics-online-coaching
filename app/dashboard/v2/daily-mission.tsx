"use client";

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
const fail = (e:unknown) => e instanceof Error ? e.message : (e as {message?:string})?.message || "Bir hata oluştu.";

export function DailyMission({athleteId,profile,onNavigate}:{athleteId:string;profile:Profile;onNavigate?:(tab:"training"|"nutrition")=>void}){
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
    if(finalize&&!nextDraft.energy_level){setError("Günü tamamlamadan önce enerji seviyeni seç.");return;}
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
  const water=num(draft.water_liters),target=Number(profile.daily_water_target_l||0);
  const mission=dailyCompletion({water,waterTarget:target,meals:summary.meals,eaten:summary.eaten,sleepHours:num(draft.sleep_hours),energy:draft.energy_level?Number(draft.energy_level):null});
  return <section className={"v2-card "+styles.root} aria-label="Günlük görevler ve gün sonu">
    <header className={styles.heading}><div><p className={styles.kicker}>UNDEFINED DAILY · MISSION CONTROL</p><h2>Bugünkü görevlerin</h2>
      <p>Su, öğün, antrenman, enerji ve uyku takibini gece 00.00'dan önce tamamla.</p></div>
      <label className="v2-field">Gün<input className="v2-input" type="date" max={today} value={date} disabled={busy} onChange={e=>setDate(e.target.value)}/></label>
    </header>
    <div className={styles.metrics}>
      <div><small>💧 SU</small><strong>{water.toLocaleString("tr-TR",{maximumFractionDigits:2})} L</strong><span>{target?target+" L hedef":"Hedef belirlenmedi"}</span></div>
      <div><small>🥗 ÖĞÜNLER</small><strong>{summary.eaten}/{summary.meals}</strong><span>{summary.meals?Math.round(summary.eaten/summary.meals*100)+"% tamamlandı":"Henüz plan yok"}</span></div>
      <div><small>😴 UYKU</small><strong>{draft.sleep_hours?draft.sleep_hours+" sa":"—"}</strong><span>Dinlenme süresi</span></div>
      <div><small>⚡ ENERJİ</small><strong>{draft.energy_level?draft.energy_level+"/5":"—"}</strong><span>{draft.energy_level?moods[Number(draft.energy_level)]:"Henüz seçilmedi"}</span></div>
    </div>
    <div className={styles.progress}><div><strong>Bugünkü ilerlemen</strong><b>{mission.done}/{mission.total} · %{mission.percent}</b></div>
      <progress value={mission.done} max={mission.total} aria-label="Günlük görev ilerlemesi"/>
      <small>💧 Su · 😴 Uyku · ⚡ Enerji {summary.meals ? "· 🥗 Öğünler" : ""}</small>
      <div className={styles.progressActions}><button type="button" disabled={!onNavigate} onClick={()=>onNavigate?.("training")}>🏋️ Antrenmana git</button><span>{summary.workouts ? "✓ "+summary.workouts+" antrenman tamamlandı" : "Antrenmanı programından kaydet"}</span></div>
    </div>
    {!editable&&<p className={styles.archived} role="status">Bu gün arşivlendi. Geçmiş kayıtları görüntüleyebilirsin, ancak değiştiremezsin.</p>}
    {closedAt&&<p className={styles.success} role="status">✓ Gün sonu tamamlandı · {new Intl.DateTimeFormat("tr-TR",{timeZone:"Europe/Istanbul",dateStyle:"short",timeStyle:"short"}).format(new Date(closedAt))}</p>}
    <form className={styles.form} onSubmit={(e:FormEvent)=>{e.preventDefault();void save(false);}}>
      <div className={styles.fields}>
       <label className="v2-field">Su (litre)<input className="v2-input" type="number" min="0" max="15" step=".05" value={draft.water_liters} disabled={!editable||busy||loading} onChange={e=>change("water_liters",e.target.value)} placeholder="2.50"/></label>
       <label className="v2-field">Adım<input className="v2-input" type="number" min="0" max="100000" step="1" value={draft.steps} disabled={!editable||busy||loading} onChange={e=>change("steps",e.target.value)} placeholder="8000"/></label>
       <label className="v2-field">Kardiyo (dk)<input className="v2-input" type="number" min="0" max="1440" step="1" value={draft.cardio_minutes} disabled={!editable||busy||loading} onChange={e=>change("cardio_minutes",e.target.value)} placeholder="30"/></label>
       <label className="v2-field">Uyku (saat)<input className="v2-input" type="number" min="0" max="24" step=".5" value={draft.sleep_hours} disabled={!editable||busy||loading} onChange={e=>change("sleep_hours",e.target.value)} placeholder="7.5"/></label>
      </div>
      {editable&&<div className={styles.quickWater}><small>💧 Tek dokunuşla su ekle · otomatik kaydeder</small>
        {[.25,.5,1].map(v=><button key={v} type="button" disabled={busy||loading||water+v>15} onClick={()=>quickSave({water_liters:String(adjustWater(water,v))})}>+{v*1000} ml</button>)}
        <button type="button" disabled={busy||loading||water<=0} onClick={()=>quickSave({water_liters:String(adjustWater(water,-.25))})}>↶ 250 ml geri al</button>
      </div>}
      {editable&&<div className={styles.sleepPresets}><small>😴 Uyku için hızlı seçim · otomatik kaydeder</small>
        {[6,7,8,9].map(hours=><button key={hours} type="button" disabled={busy||loading}
          aria-pressed={num(draft.sleep_hours)===hours} onClick={()=>quickSave({sleep_hours:String(hours)})}>{hours} saat</button>)}
      </div>}
      <fieldset className={styles.energy} disabled={!editable||busy||loading}><legend>⚡ Bugün enerjin nasıldı? · Seçince kaydeder</legend><div>{[1,2,3,4,5].map(n=><label key={n} className={Number(draft.energy_level)===n?styles.chosen:""}>
        <input type="radio" name="energy" value={n} checked={Number(draft.energy_level)===n} onChange={()=>quickSave({energy_level:String(n)})}/><strong>{n}</strong><small>{moods[n]}</small></label>)}</div></fieldset>
      <div className={styles.meals}><strong>🥗 Öğünler · {summary.eaten}/{summary.meals}</strong>
        <p>Öğünlerini Beslenme ekranından bir dokunuşla işaretle, burada otomatik sayılır.</p>
        <button type="button" className="v2-button secondary" onClick={()=>onNavigate?.("nutrition")} disabled={!onNavigate}>Öğünlere git</button>
        <button type="button" className="v2-button secondary" onClick={()=>setRevision(v=>v+1)} disabled={busy||loading}>↻ Yenile</button>
      </div>
      <label className="v2-field">Günün notu<textarea className="v2-input" rows={2} maxLength={2000} value={draft.notes} disabled={!editable||busy||loading} onChange={e=>change("notes",e.target.value)} placeholder="Bugün nasıl hissettin?"/></label>
      {editable&&<div className={styles.actions}>
        <button className="v2-button secondary" type="submit" disabled={busy||loading}>{loading?"Yükleniyor…":busy?"Kaydediliyor…":"Diğer bilgileri kaydet"}</button>
        <button className="v2-button" type="button" onClick={()=>void save(true)} disabled={busy||loading}>{busy?"Kaydediliyor…":"✓ Günü tamamla"}</button>
      </div>}
      <p className={styles.hint}>Günlük veriler Türkiye saatiyle 00.00'da yeni güne geçer; geçmiş kayıtların korunur.</p>
      {error&&<p className="v2-error" role="alert">{error}</p>}
      {notice&&<p className="v2-success" role="status">{notice}</p>}
    </form>
  </section>;
}
