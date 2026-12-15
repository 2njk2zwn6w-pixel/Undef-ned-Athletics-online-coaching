"use client";

import { useEffect, useMemo, useState } from "react";

type Exercise = { id: string; name: string; bodyPart: string; equipment: string; animated: boolean };
type Props = { exercises: Exercise[] };

const SOURCE = "https://raw.githubusercontent.com/ozansozuozgit/flow-exercise-dataset/main";
const categories: Record<string, string> = {
  chest: "Göğüs", back: "Sırt", shoulders: "Omuz", "upper arms": "Kol",
  "lower arms": "Ön kol", "upper legs": "Bacak", "lower legs": "Baldır",
  waist: "Karın", cardio: "Kardiyo", neck: "Boyun"
};
const media = (id: string, frame: number) => `${SOURCE}/assets/${id}/frame-0${frame}.svg`;
function Animation({ exercise, running }: { exercise: Exercise; running: boolean }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
    if (!running || !exercise.animated) return;
    const timer = window.setInterval(() => setStep(v => (v + 1) % 4), 180);
    return () => window.clearInterval(timer);
  }, [running, exercise.id, exercise.animated]);
  useEffect(() => {
    if (!exercise.animated) return;
    [0, 1, 2].forEach(n => { const image = new Image(); image.src = media(exercise.id, n); });
  }, [exercise.id, exercise.animated]);
  if (!exercise.animated) return <p style={{color:"#adaaa5"}}>Bu hareket için animasyon henüz mevcut değil.</p>;
  const frame = [0, 1, 2, 1][step];
  return <img src={media(exercise.id, frame)} alt={exercise.name + " hareket animasyonu"} width={260} height={260} style={{width:"min(100%,290px)",height:290,objectFit:"contain"}}/>;
}
export default function ExerciseAnimationLibrary({ exercises }: Props) {
  const [query, setQuery] = useState("");
  const [part, setPart] = useState("all");
  const [onlyAnimated, setOnlyAnimated] = useState(true);
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(36);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const shown = useMemo(() => exercises.filter(e => {
    return (!onlyAnimated || e.animated) && (part === "all" || e.bodyPart === part) &&
      (`${e.name} ${e.equipment} ${e.id}`).toLowerCase().includes(query.toLowerCase().trim());
  }), [exercises, query, part, onlyAnimated]);
  useEffect(() => setVisible(36), [query, part, onlyAnimated]);
  const groups = Array.from(new Set(exercises.map(e => e.bodyPart))).sort();
  return <main style={{minHeight:"100vh",background:"#0a0a0d",color:"#f5f1e7",padding:"24px max(18px,calc((100vw - 1100px)/2))",fontFamily:"Arial,sans-serif"}}>
    <a href="/dashboard" style={{color:"#d6b76a",textDecoration:"none"}}>← Panele dön</a>
    <h1 style={{marginBottom:8,fontSize:30}}>Hareket Kütüphanesi</h1>
    <p style={{color:"#aaa5a0"}}>{exercises.length} İngilizce hareket · {exercises.filter(e=>e.animated).length} animasyonlu</p>
    <div style={{display:"flex",gap:10,flexWrap:"wrap",margin:"22px 0"}}>
      <input aria-label="Hareket ara" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Hareket adı veya ID ara" style={{padding:12,border:"1px solid #45403a",borderRadius:8,background:"#16161b",color:"white",flex:"2 1 220px"}}/>
      <select aria-label="Kas grubu" value={part} onChange={e=>setPart(e.target.value)} style={{padding:12,border:"1px solid #45403a",borderRadius:8,background:"#16161b",color:"white",flex:"1 1 150px"}}>
        <option value="all">Tüm kas grupları</option>
        {groups.map(g=><option key={g} value={g}>{categories[g] || g}</option>)}
      </select>
      <label style={{display:"flex",alignItems:"center",gap:8}}><input type="checkbox" checked={onlyAnimated} onChange={e=>setOnlyAnimated(e.target.checked)}/> Sadece animasyonlu</label>
    </div>
    <p style={{color:"#bbb"}}>{shown.length} sonuç</p>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(215px,1fr))",gap:12}}>
      {shown.slice(0,visible).map(e=><button key={e.id} type="button" onClick={()=>{setSelected(e);setPlaying(true);}} style={{textAlign:"left",border:"1px solid #3c3326",background:"#18171a",color:"#f4f2ed",padding:14,borderRadius:12,cursor:"pointer",minHeight:98}}>
        <span style={{color:"#d6b76a",fontSize:12}}>{categories[e.bodyPart] || e.bodyPart} · {e.id}</span>
        <div style={{marginTop:8,fontSize:15,fontWeight:600}}>{e.name}</div>
        <small style={{color:"#b3aba0"}}>{e.animated?"Animasyonu aç":"Yalnızca isim"}</small>
      </button>)}
    </div>
    {shown.length>visible&&<button type="button" onClick={()=>setVisible(v=>v+36)} style={{background:"#b79550",color:"#111",border:0,padding:"12px 18px",borderRadius:8,marginTop:20}}>Daha fazla göster</button>}
    <p style={{fontSize:12,color:"#8c8987",marginTop:24}}>Animasyonlar Flow Exercise Dataset'in SVG karelerinden gösterilir (CC0 beyanı; bağımsız hak ve teknik form doğrulaması yapılmamıştır). Hareket temposu eğitim tavsiyesi değildir.</p>
    {selected&&<div role="dialog" aria-modal="true" aria-label={selected.name} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:50,display:"grid",placeItems:"center",padding:16}} onClick={()=>setSelected(null)}>
      <section onClick={e=>e.stopPropagation()} style={{background:"#19191e",border:"1px solid #574526",borderRadius:14,padding:20,width:"min(100%,430px)",textAlign:"center"}}>
        <button type="button" onClick={()=>setSelected(null)} style={{float:"right",background:"transparent",color:"white",border:0,fontSize:25,cursor:"pointer"}} aria-label="Kapat">×</button>
        <h2 style={{fontSize:19,clear:"both"}}>{selected.name}</h2>
        <p style={{color:"#c5a668"}}>{categories[selected.bodyPart] || selected.bodyPart}</p>
        <div style={{background:"#080808",borderRadius:10,minHeight:300,display:"grid",placeItems:"center"}}>
          <Animation exercise={selected} running={playing&&!reduceMotion}/>
        </div>
        {selected.animated&&<button type="button" onClick={()=>{setReduceMotion(false);setPlaying(v=>!v);}} style={{marginTop:15,padding:"10px 16px",background:"#b79550",border:0,borderRadius:8,color:"#111"}}>{playing&&!reduceMotion?"Durdur":"Oynat"}</button>}
      </section>
    </div>}
  </main>;
}
