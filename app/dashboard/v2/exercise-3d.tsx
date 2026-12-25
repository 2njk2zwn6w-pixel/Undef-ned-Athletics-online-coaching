"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EXERCISES_3D, TALKT0FIT_DATA, findExercise3DById, type TalktofitExercise } from "@/lib/coaching/talktofit-catalog";
import { muscleNames, GROUPS, EQUIPMENT, searchExercises } from "@/lib/coaching/talktofit-search";
import type { ExercisePlayer } from "@/vendor/talktofit-v2/web/src/player";
import styles from "./exercise-3d.module.css";

type Sex = "male" | "female";
const PAGE_SIZE = 40;
const recentKey="undefined:exercise-recent-v1";
function readRecent(): string[] {
  try { const data:unknown=JSON.parse(sessionStorage.getItem(recentKey)??"[]"); return Array.isArray(data)?data.filter((id):id is string=>typeof id==="string"&&!!findExercise3DById(id)).slice(0,10):[]; } catch { return []; }
}
function rememberRecent(ids:string[]) {
  try { sessionStorage.setItem(recentKey,JSON.stringify([...new Set([...ids,...readRecent()])].slice(0,10))); } catch {}
}
let playerModule: Promise<typeof import("@/vendor/talktofit-v2/web/src/player")>|undefined;
function getPlayerModule() {
  if(!playerModule) playerModule=import("@/vendor/talktofit-v2/web/src/player").catch(error=>{playerModule=undefined;throw error;});
  return playerModule;
}
function allowPrefetch() {
  const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
  return !connection?.saveData && !["slow-2g","2g"].includes(connection?.effectiveType??"");
}
export function warmExercisePlayer() {
  if(typeof navigator!=="undefined"&&allowPrefetch()) void getPlayerModule().catch(()=>{});
}
function warmPreview(id:string) {
  if(!allowPrefetch())return;
  void import("@/vendor/talktofit-v2/web/src/player/asset").then(({Library})=>new Library(TALKT0FIT_DATA).prepare(id,"male")).catch(()=>{});
  warmExercisePlayer();
}
export function Exercise3DPlayer({exercise}: {exercise: TalktofitExercise}) {
  const [sex,setSex] = useState<Sex>("male");
  const [speed,setSpeed] = useState(1);
  const [playing,setPlaying] = useState(true);
  const [status,setStatus] = useState<"loading"|"ready"|"error">("loading");
  const [retry,setRetry] = useState(0);
  const [muscle,setMuscle] = useState(0);
  const [mistakeId,setMistakeId] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<ExercisePlayer|null>(null);
  const playingRef=useRef(true);
  const speedRef=useRef(1);

  // A canvas owns one renderer, reused for exercise and character switches.
  useEffect(() => () => {
    player.current?.dispose();
    player.current=null;
  },[]);
  useEffect(() => {
    let alive=true;
    setStatus("loading"); setMuscle(0); setMistakeId("");
    player.current?.pause();
    void (async()=>{
      try {
        const { ExercisePlayer } = await getPlayerModule();
        if(!alive||!canvas.current) return;
        if(!player.current) {
          player.current=new ExercisePlayer(canvas.current, {data:TALKT0FIT_DATA, accent:0xcba75b, background:0x121314,
            onMuscle:(value)=>{setMuscle(value);player.current?.select(value);}});
        }
        const local=player.current;
        const loaded=await local.load(exercise.id,sex,exercise.muscles.map(m=>m.share));
        if(!alive||!loaded||player.current!==local) return;
        local.speed=speedRef.current;
        if(!playingRef.current||window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          local.pause(); playingRef.current=false; setPlaying(false);
        } else if(!document.hidden) local.play();
        setStatus("ready");
      } catch {
        if(alive) {setStatus("error");player.current?.pause();}
      }
    })();
    return ()=>{alive=false;};
  },[exercise,sex,retry]);

  useEffect(()=>{
    const visibility=()=>{const p=player.current;if(!p)return;if(document.hidden)p.pause();else if(playingRef.current)p.play();};
    document.addEventListener("visibilitychange",visibility);
    return ()=>document.removeEventListener("visibilitychange",visibility);
  },[]);
  const toggle=()=>{const p=player.current;if(!p)return;const next=!playingRef.current;playingRef.current=next;setPlaying(next);if(next)p.play();else p.pause();};
  return <section className={styles.player} aria-label={exercise.name+" 3D hareket animasyonu"}>
    <div className={styles.playerHeader}><strong>{exercise.name}</strong><div className={styles.switches} aria-label="Karakter"><button type="button" aria-pressed={sex==="male"} onClick={()=>setSex("male")}>Erkek</button><button type="button" aria-pressed={sex==="female"} onClick={()=>setSex("female")}>Kadın</button></div></div>
    <div className={styles.viewport}>
      <canvas ref={canvas} aria-label={exercise.name+" animasyonunu döndürmek için sürükle"}/>
      {status==="loading"&&<div className={styles.overlay} role="status">3D animasyon yükleniyor…</div>}
      {status==="error"&&<div className={styles.overlay} role="alert"><p>Animasyon açılamadı. WebGL veya bağlantını kontrol et.</p><button type="button" onClick={()=>setRetry(v=>v+1)}>Tekrar dene</button></div>}
    </div>
    <div className={styles.controls}>
      <button type="button" disabled={status!=="ready"} onClick={toggle}>{playing?"Duraklat":"Oynat"}</button>
      <label>Hız <select value={speed} onChange={e=>{const v=Number(e.target.value);speedRef.current=v;setSpeed(v);if(player.current)player.current.speed=v;}}><option value={0.5}>0,5×</option><option value={1}>1×</option><option value={1.5}>1,5×</option></select></label>
      <label>Form <select value={mistakeId} disabled={status!=="ready"} onChange={e=>{setMistakeId(e.target.value);player.current?.compare(exercise.mistakes.find(m=>m.id===e.target.value)??null);}}><option value="">Doğru form</option>{exercise.mistakes.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
    </div>
    <div className={styles.muscles} aria-label="Çalışan kaslar"><button type="button" aria-pressed={!muscle} disabled={status!=="ready"} onClick={()=>{setMuscle(0);player.current?.select(0);}}>Tümü</button>{exercise.muscles.map((m,i)=><button type="button" key={m.name} aria-pressed={muscle===i+1} disabled={status!=="ready"} onClick={()=>{setMuscle(i+1);player.current?.select(i+1);}}>{muscleNames[m.name]||m.name}</button>)}</div>
    <small className={styles.attribution}>3D modeli döndürmek için sürükle. <a href={TALKT0FIT_DATA+"/LICENSE"} target="_blank" rel="noreferrer">MIT lisansı</a> · <a href={TALKT0FIT_DATA+"/equipment/gym3d-LICENSE.txt"} target="_blank" rel="noreferrer">Ekipman lisansı</a></small>
  </section>;
}

type LibraryProps = {
  onSelect?: (exercise:TalktofitExercise)=>void;
  onAddMany?: (exercises:TalktofitExercise[])=>void;
  maxSelection?: number;
  currentId?: string;
};
export function Exercise3DLibrary({onSelect,onAddMany,maxSelection=30,currentId}: LibraryProps) {
  const [query,setQuery]=useState("");
  const [group,setGroup]=useState("");
  const [equipment,setEquipment]=useState("");
  const [recentOnly,setRecentOnly]=useState(false);
  const [recent,setRecent]=useState<string[]>([]);
  const [limit,setLimit]=useState(PAGE_SIZE);
  const [preview,setPreview]=useState<TalktofitExercise|null>(null);
  const [chosen,setChosen]=useState<TalktofitExercise[]>([]);
  const hoverTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const previewRef=useRef<HTMLDivElement>(null);
  const searchRef=useRef<HTMLInputElement>(null);
  const picker=Boolean(onSelect||onAddMany);
  const multi=Boolean(onAddMany);
  const chosenIds=useMemo(()=>new Set(chosen.map(e=>e.id)),[chosen]);
  useEffect(()=>{
    setRecent(readRecent());
    warmExercisePlayer();
    return ()=>{if(hoverTimer.current) clearTimeout(hoverTimer.current);};
  },[]);
  const matches=useMemo(()=>searchExercises({query,group,equipment,recentOnly,recent}),[query,group,equipment,recentOnly,recent]);
  function updateFilter(change:()=>void){change();setLimit(PAGE_SIZE);}
  function openPreview(e:TalktofitExercise){
    if(hoverTimer.current)clearTimeout(hoverTimer.current);
    setPreview(e);
    // On a narrow screen the preview appears before the results.
    if(window.matchMedia("(max-width: 760px)").matches) requestAnimationFrame(()=>previewRef.current?.scrollIntoView({block:"nearest"}));
  }
  function focusPreview(e:TalktofitExercise){
    if(hoverTimer.current)clearTimeout(hoverTimer.current);
    hoverTimer.current=setTimeout(()=>warmPreview(e.id),160);
  }
  function clearHover(){if(hoverTimer.current)clearTimeout(hoverTimer.current);}
  function select(e:TalktofitExercise) {
    if(multi){setChosen(list=>list.some(x=>x.id===e.id)?list.filter(x=>x.id!==e.id):list.length<maxSelection?[...list,e]:list);return;}
    if(onSelect){rememberRecent([e.id]);onSelect(e);return;}
    openPreview(e);
  }
  const reset=()=>{setQuery("");setGroup("");setEquipment("");setRecentOnly(false);setLimit(PAGE_SIZE);searchRef.current?.focus();};
  return <div className={styles.library}>
    <div className={styles.searchBar}>
      <label><span>Hareket ara</span><input ref={searchRef} type="search" value={query} autoFocus={picker} onChange={e=>updateFilter(()=>setQuery(e.target.value))} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(matches.length)select(matches[0]);}}} placeholder="Bench press, göğüs, dambıl…"/></label>
      <label><span>Ekipman (hareket adına göre)</span><select value={equipment} onChange={e=>updateFilter(()=>setEquipment(e.target.value))}><option value="">Tüm ekipmanlar</option>{EQUIPMENT.map(([name])=><option key={name} value={name}>{name}</option>)}</select></label>
    </div>
    <div className={styles.quickGroups} aria-label="Ana kas grubuna göre filtrele">
      <button type="button" aria-pressed={!group} onClick={()=>updateFilter(()=>setGroup(""))}>Tümü</button>
      {GROUPS.map(([name])=><button type="button" key={name} aria-pressed={group===name} onClick={()=>updateFilter(()=>setGroup(name===group?"":name))}>{name}</button>)}
    </div>
    <div className={styles.resultBar}><span role="status">{matches.length} / {EXERCISES_3D.length} hareket</span><div>{picker&&recent.length>0&&<button type="button" aria-pressed={recentOnly} onClick={()=>updateFilter(()=>setRecentOnly(!recentOnly))}>Son seçilenler</button>}{(query||group||equipment||recentOnly)&&<button type="button" onClick={reset}>Temizle</button>}</div></div>
    {multi&&chosen.length>0&&<div className={styles.chosen} aria-label="Seçilen hareketler">{chosen.map(e=><button type="button" key={e.id} onClick={()=>select(e)} aria-label={e.name+" seçimini kaldır"}>{e.name} ×</button>)}</div>}
    <div className={preview?styles.layout:styles.listOnly}>
      <div className={styles.quickList}>
        {matches.slice(0,limit).map(e=>{
          const isChosen=chosenIds.has(e.id), isCurrent=currentId===e.id;
          return <div className={styles.exerciseRow} key={e.id}>
            {picker?<button type="button" className={styles.nameButton} aria-pressed={multi?isChosen:isCurrent} disabled={multi&&!isChosen&&chosen.length>=maxSelection} onClick={()=>select(e)}><strong>{e.name}</strong><small>{e.muscles.slice(0,3).map(m=>muscleNames[m.name]||m.name).join(" · ")}{isCurrent?" · Mevcut hareket":""}</small></button>:<button type="button" className={styles.nameButton} aria-pressed={preview?.id===e.id} onPointerEnter={ev=>{if(ev.pointerType==="mouse")focusPreview(e);}} onPointerLeave={clearHover} onFocus={()=>focusPreview(e)} onBlur={clearHover} onClick={()=>openPreview(e)}><strong>{e.name}</strong><small>{e.muscles.slice(0,3).map(m=>muscleNames[m.name]||m.name).join(" · ")}</small></button>}
            {picker&&<><button type="button" className={styles.previewButton} aria-label={e.name+" animasyonu"} aria-pressed={preview?.id===e.id} onPointerEnter={ev=>{if(ev.pointerType==="mouse")focusPreview(e);}} onPointerLeave={clearHover} onFocus={()=>focusPreview(e)} onBlur={clearHover} onClick={()=>openPreview(e)}>3D</button><button type="button" className={styles.addQuick} disabled={multi&&!isChosen&&chosen.length>=maxSelection} aria-label={e.name+(isChosen?" seçimini kaldır":" seç")} aria-pressed={multi?isChosen:undefined} onClick={()=>select(e)}>{multi?(isChosen?"✓":"+"): "Seç"}</button></>}
          </div>;
        })}
        {!matches.length&&<div className={styles.placeholder}>Aramana uygun hareket yok. <button type="button" onClick={reset}>Filtreleri temizle</button></div>}
        {matches.length>limit&&<button type="button" className={styles.more} onClick={()=>setLimit(n=>n+PAGE_SIZE)}>Daha fazla göster · {matches.length-limit} kaldı</button>}
      </div>
      {preview&&<div className={styles.preview} ref={previewRef}>
        <div className={styles.previewTop}><span>3D önizleme</span><button type="button" onClick={()=>setPreview(null)}>Kapat ×</button></div>
        <Exercise3DPlayer exercise={preview}/>
        {picker&&<button type="button" className={styles.selectExercise} disabled={multi&&!chosenIds.has(preview.id)&&chosen.length>=maxSelection} onClick={()=>select(preview)}>{multi&&chosenIds.has(preview.id)?"Seçimi kaldır":"Bu hareketi seç"}</button>}
      </div>}
    </div>
    {multi&&<div className={styles.batchBar}><span>{chosen.length} / {maxSelection} seçildi</span><button type="button" disabled={!chosen.length} className={styles.selectExercise} onClick={()=>{rememberRecent(chosen.map(e=>e.id));onAddMany?.(chosen);}}>Seçilen {chosen.length} hareketi ekle</button></div>}
  </div>;
}
