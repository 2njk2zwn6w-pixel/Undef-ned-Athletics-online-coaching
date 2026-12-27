"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { safeExerciseImageUrl, safeVideoUrl } from "@/lib/coaching/workouts";
import styles from "./exercise-guide.module.css";
import { resolveProgramExercise3D } from "@/lib/coaching/talktofit-catalog";
import { Exercise3DPlayer } from "./exercise-3d";
import { drawMotion, findLegacyMotionGuide, type MotionGuide } from "@/lib/coaching/legacy-motion-guides";

const GUIDE_OPENED = "undefined:exercise-guide-opened";

type GuideImage = { src: string; alt: string; width: number; height: number };

function PictureIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.5" /><circle cx="8.5" cy="9" r="1.5" fill="currentColor" /><path d="m4 17 5-5 4 4 3-3 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function ExpandIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M4 4l6 6m10-6-6 6M4 20l6-6m10 6-6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function PositionLabels({ labels }: { labels: readonly [string, string] }) {
  return <figcaption className={styles.positions}>{labels.map((label, index) => <span key={index}><small aria-hidden="true">0{index + 1}</small><strong>{label}</strong></span>)}</figcaption>;
}

function MissingImage({ failed = false, invalid = false, hasCues = false, custom = false }: { failed?: boolean; invalid?: boolean; hasCues?: boolean; custom?: boolean }) {
  return <div className={styles.emptyImage} role={failed || invalid ? "status" : undefined}><span className={styles.emptyIcon}><PictureIcon /></span><div><span>{invalid ? "Görsel bağlantısı geçersiz" : failed ? "Görsel yüklenemedi" : "Görsel eklenmedi"}</span><p>{invalid || custom && failed ? "Koçundan görsel bağlantısını kontrol etmesini iste." : hasCues ? "Teknik ipuçlarını aşağıdan inceleyebilirsin." : "Koçun geçerli bir görsel eklediğinde burada açabilirsin."}</p></div></div>;
}

function VisualGuide({ image, name, variant, labels, id, custom = false, hasCues = false }: { image: GuideImage; name: string; variant?: string; labels?: readonly [string, string]; id: string; custom?: boolean; hasCues?: boolean }) {
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const splitPositions = !custom && labels?.length === 2;
  if (failed) return <MissingImage failed custom={custom} hasCues={hasCues} />;

  return <>
    <figure className={styles.visual}>
      <div className={styles.imageWrap}>
        <Image className={styles.image} src={image.src} width={image.width} height={image.height} alt={image.alt} loading="lazy" unoptimized referrerPolicy="no-referrer" sizes="(max-width: 700px) 100vw, 720px" onError={() => setFailed(true)} />
        <button type="button" className={styles.expand} aria-label={`${name} görselini büyüt`} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><ExpandIcon /><span>Büyüt</span></button>
      </div>
      {labels && <PositionLabels labels={labels} />}
    </figure>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby={`${id}-image-title`} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.dialogHeader}><div><span>{custom ? "KOÇUN EKLEDİĞİ GÖRSEL" : image.src.startsWith("/exercises/diagrams/") ? "ŞEMATİK HAREKET REHBERİ" : "3D POZİSYON REHBERİ"}</span><h3 id={`${id}-image-title`}>{name}</h3>{variant && <p>{variant}</p>}</div><button type="button" className={styles.close} aria-label="Görseli kapat" onClick={() => dialog.current?.close()} autoFocus><svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></button></div>
      <figure className={`${styles.dialogFigure} ${splitPositions ? styles.desktopDiptych : ""}`}>
        <Image className={styles.dialogImage} src={image.src} width={image.width} height={image.height} alt={image.alt} loading="lazy" unoptimized referrerPolicy="no-referrer" sizes="96vw" onError={() => { dialog.current?.close(); setFailed(true); }} />
        {labels && <PositionLabels labels={labels} />}
      </figure>
      {splitPositions && <div className={styles.mobilePositions}>
        {labels.map((label, index) => <figure key={index} className={styles.positionFigure}>
          <div className={styles.positionFrame}>
            <Image className={`${styles.positionImage} ${index === 1 ? styles.secondPosition : ""}`} src={image.src} width={image.width} height={image.height} alt={`${name} · ${label}. Hareket pozisyonu görseli.`} loading="lazy" unoptimized referrerPolicy="no-referrer" sizes="200vw" onError={() => { dialog.current?.close(); setFailed(true); }} />
          </div>
          <figcaption className={styles.positionCaption}><span aria-hidden="true">0{index + 1}</span><strong>{label}</strong></figcaption>
        </figure>)}
      </div>}
    </dialog>
  </>;
}

/** Original illustrated playback for exact movements unavailable in the 3D catalog. */
function LegacyMotionPlayer({guide}:{guide:MotionGuide}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const elapsed=useRef(0);
  const [playing,setPlaying]=useState(false);
  useEffect(()=>{
    const context=canvas.current?.getContext("2d");
    if(!context)return;
    drawMotion(context,guide,elapsed.current);
    if(!playing)return;
    let raf=0,last:number|undefined;
    const tick=(time:number)=>{
      if(last!==undefined)elapsed.current+=Math.min((time-last)/1000,.1);
      last=time;drawMotion(context,guide,elapsed.current);
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(raf);
  },[guide,playing]);
  return <div style={{padding:16,display:"grid",gap:12}}>
    <canvas ref={canvas} width={320} height={266} role="img" aria-label={guide.name+" animasyonlu teknik gösterimi"} style={{width:"100%",maxWidth:560,height:"auto",margin:"auto",display:"block",borderRadius:12}}/>
    <button type="button" aria-pressed={playing} onClick={()=>setPlaying(v=>!v)} style={{padding:"10px 16px",border:"1px solid #b89b66",borderRadius:10,background:"#20232a",color:"#f0e2c9",cursor:"pointer"}}>{playing?"Duraklat":"Oynat"}</button>
    <p style={{margin:0,fontSize:13,lineHeight:1.6,color:"var(--v2-muted,#a0a5ae)"}}>{guide.cue}</p>
    <small style={{color:"var(--v2-muted,#a0a5ae)"}}>Şematik 2D teknik rehber · 3D katalogda birebir karşılığı bulunmuyor.</small>
  </div>;
}

/** 3D clips take priority; exact local motion guides cover unavailable movements. */
export function ExerciseGuide({ exerciseName, videoUrl, imageUrl }: { exerciseName: string; videoUrl?: string; imageUrl?: string }) {
  const exercise3D = resolveProgramExercise3D(exerciseName);
  const legacyMotion = exercise3D ? undefined : findLegacyMotionGuide(exerciseName);
  const video = safeVideoUrl(videoUrl), customImageUrl = safeExerciseImageUrl(imageUrl);
  const hasCustomImage = !!imageUrl?.trim();
  const rawId = useId(), id = `guide-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpened = (event: Event) => { if ((event as CustomEvent<string>).detail !== id) setOpen(false); };
    window.addEventListener(GUIDE_OPENED, onOpened);
    return () => window.removeEventListener(GUIDE_OPENED, onOpened);
  }, [id]);

  const toggle = () => {
    if (open) { setOpen(false); return; }
    window.dispatchEvent(new CustomEvent(GUIDE_OPENED, { detail: id }));
    setOpen(true);
  };
  const coachVideo = video && <a className={styles.coachVideo} href={video} target="_blank" rel="noopener noreferrer"><span className={styles.videoCopy}><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg><span>Koçun videosunu izle</span></span></a>;
  if (!exercise3D && !legacyMotion && !hasCustomImage) return coachVideo || null;
  const image: GuideImage | undefined = customImageUrl ? { src: customImageUrl, alt: `${exerciseName} için koçun eklediği görsel`, width: 1600, height: 900 } : undefined;
  return <section className={`${styles.guide} ${open ? styles.open : ""}`} aria-label={`${exerciseName} hareket rehberi`}>
    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={id} onClick={toggle}>
      <span className={styles.guideBadge}><PictureIcon /></span><span className={styles.toggleCopy}><strong>{exercise3D ? "3D hareket animasyonu" : legacyMotion ? "Animasyonlu teknik rehber (2D)" : "Koçun eklediği görsel"}</strong><small>{exercise3D?.name ?? legacyMotion?.name ?? exerciseName}</small></span><svg className={styles.chevron} viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><path d={open ? "m5 12 5-5 5 5" : "m5 8 5 5 5-5"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
    {open && <div id={id} className={styles.content}>
      {exercise3D && <Exercise3DPlayer key={exercise3D.id} exercise={exercise3D}/>}
      {legacyMotion && <LegacyMotionPlayer key={legacyMotion.name} guide={legacyMotion}/>}
      {image ? <VisualGuide key={image.src} image={image} name={exerciseName} id={id} custom/> : hasCustomImage ? <MissingImage invalid/> : null}
    </div>}
    {coachVideo}
  </section>;
}
