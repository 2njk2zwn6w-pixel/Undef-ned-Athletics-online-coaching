"use client";

import { useEffect, useRef, useState } from "react";
import { EXERCISES_3D, TALKT0FIT_DATA, type TalktofitExercise } from "@/lib/coaching/talktofit-catalog";
import type { ExercisePlayer } from "@/vendor/talktofit-v2/web/src/player";
import styles from "./exercise-3d.module.css";

type Sex = "male" | "female";
const PAGE_SIZE = 24;
const muscleNames: Record<string,string> = {"Quads":"Ön bacak","Glutes":"Kalça","Adductors":"İç bacak","Hamstrings":"Arka bacak","Lower Back":"Bel","Core":"Merkez","Upper Back":"Üst sırt","Forearms":"Ön kol","Traps":"Trapez","Front Delts":"Ön omuz","Triceps":"Triseps","Side Delts":"Yan omuz","Hip Flexors":"Kalça fleksörleri","Biceps":"Biseps","Calves":"Baldır","Abductors":"Dış kalça","Obliques":"Yan karın","Rear Delts":"Arka omuz","Tibialis":"Ön kaval","Chest":"Göğüs","Lats":"Kanat","Neck":"Boyun"};
const muscles = [...new Set(EXERCISES_3D.flatMap(e => e.muscles.map(m=>m.name)))].sort((a,b)=>(muscleNames[a]||a).localeCompare(muscleNames[b]||b,"tr"));
const normalize = (s:string) => s.toLocaleLowerCase("tr-TR").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");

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

  useEffect(() => {
    let alive=true;
    let local:ExercisePlayer|null=null;
    setStatus("loading"); setMuscle(0); setMistakeId("");
    void (async()=>{
      try {
        const { ExercisePlayer } = await import("@/vendor/talktofit-v2/web/src/player");
        if(!alive||!canvas.current) return;
        local = new ExercisePlayer(canvas.current, {data:TALKT0FIT_DATA, accent:0xcba75b, background:0x121314,
          onMuscle:(value)=>{if(alive){setMuscle(value);local?.select(value);}}});
        player.current=local;
        const loaded=await local.load(exercise.id,sex,exercise.muscles.map(m=>m.share));
        if(!alive||!loaded) return;
        local.speed=speedRef.current;
        if(!playingRef.current||window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          local.pause(); playingRef.current=false; setPlaying(false);
        } else local.play();
        setStatus("ready");
      } catch {
        if(alive) {setStatus("error");local?.dispose();if(player.current===local)player.current=null;local=null;}
      }
    })();
    return ()=>{alive=false;if(player.current===local)player.current=null;local?.dispose();};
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

export function Exercise3DLibrary({onSelect}: {onSelect?: (exercise:TalktofitExercise)=>void}) {
  const [query,setQuery]=useState("");
  const [group,setGroup]=useState("");
  const [page,setPage]=useState(0);
  const [selected,setSelected]=useState<TalktofitExercise|null>(null);
  const words=normalize(query).split(/\s+/).filter(Boolean);
  const matches=EXERCISES_3D.filter(e=>(!group||e.muscles.some(m=>m.name===group))&&words.every(w=>normalize([e.name,...e.muscles.map(m=>m.name+" "+(muscleNames[m.name]||""))].join(" ")).includes(w)));
  const pages=Math.max(1,Math.ceil(matches.length/PAGE_SIZE));
  const pageIndex=Math.min(page,pages-1);
  return <div className={styles.library}>
    <div className={styles.filters}><label>Hareket ara<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Örn. Barbell Squat"/></label><label>Kas grubu<select value={group} onChange={e=>{setGroup(e.target.value);setPage(0);}}><option value="">Tümü</option>{muscles.map(m=><option key={m} value={m}>{muscleNames[m]||m}</option>)}</select></label></div>
    <div className={styles.layout}>
      <div className={styles.list}><p role="status">{matches.length} / {EXERCISES_3D.length} hareket</p>
      {matches.slice(pageIndex*PAGE_SIZE,(pageIndex+1)*PAGE_SIZE).map(e=><button type="button" key={e.id} aria-pressed={selected?.id===e.id} onClick={()=>setSelected(e)}><strong>{e.name}</strong><small>{e.muscles.slice(0,3).map(m=>muscleNames[m.name]||m.name).join(" · ")}</small></button>)}
      {!matches.length&&<p>Aramana uygun hareket yok.</p>}
      <div className={styles.pages}><button type="button" disabled={!pageIndex} onClick={()=>setPage(n=>Math.max(0,n-1))}>Önceki</button><span>{pageIndex+1} / {pages}</span><button type="button" disabled={pageIndex+1>=pages} onClick={()=>setPage(n=>Math.min(pages-1,n+1))}>Sonraki</button></div>
      </div>
      <div className={styles.preview}>{selected?<><Exercise3DPlayer key={selected.id} exercise={selected}/>{onSelect&&<button type="button" className={styles.selectExercise} onClick={()=>onSelect(selected)}>Bu hareketi programa ekle</button>}</>:<div className={styles.placeholder}>Animasyonu görmek için bir hareket seç.</div>}</div>
    </div>
  </div>;
}
