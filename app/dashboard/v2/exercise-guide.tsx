"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { privateExerciseMediaPath, type PrivateExerciseMediaId } from "@/lib/coaching/private-exercise-media";
import { findExerciseGuide } from "@/lib/coaching/exercise-guides";
import { VERIFIED_ANIMATION_ALIASES } from "@/lib/coaching/verified-animation-aliases";
import { safeExerciseImageUrl, safeVideoUrl } from "@/lib/coaching/workouts";
import styles from "./exercise-guide.module.css";

const GUIDE_OPENED = "undefined:exercise-guide-opened";

/** Show an existing, manually curated illustration when an animated label
 * replaced that movement in a student's saved training plan. */
const legacyNameByAnimation = new Map<string, string>();
for (const [legacyName, animatedName] of Object.entries(VERIFIED_ANIMATION_ALIASES)) {
  if (findExerciseGuide(legacyName) && !legacyNameByAnimation.has(animatedName.toLowerCase())) {
    legacyNameByAnimation.set(animatedName.toLowerCase(), legacyName);
  }
}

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

/** Images mount only when a guide is opened. No animation loops or playback controls. */
function PrivateExercisePreview({src, poster, title}: {src:string; poster?: string; title:string}) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const start = async (event: MouseEvent<HTMLButtonElement>) => {
    // Keep src absent until user action, using the actual tap to call play for iOS.
    const video = event.currentTarget.parentElement?.querySelector("video");
    if (!video) return;
    video.hidden = false;
    video.src = src;
    setPlaying(true);
    video.focus();
    try { await video.play(); } catch {
      // Browser policies may refuse programmatic play; the native controls remain available.
    }
  };
  if (failed) return <p role="status" className="v2-muted">Video açılamadı. Hareketin mevcut görsel rehberini kullanabilirsin.</p>;
  return <div>
    {!playing && <button type="button" className="v2-button secondary" onClick={start}>Hareket videosunu oynat</button>}
    <video hidden={!playing} tabIndex={0} aria-label={title + " hareket videosu"} poster={playing ? poster : undefined}
      controls muted playsInline loop preload="none" onError={()=>setFailed(true)}
      style={{width:"100%",maxHeight:"52vh",background:"#101217",borderRadius:"12px"}}/>
  </div>;
}

export function ExerciseGuide({ exerciseName, videoUrl, imageUrl, privateMediaIds = [] }: { exerciseName: string; videoUrl?: string; imageUrl?: string; privateMediaIds?: readonly PrivateExerciseMediaId[] }) {
  const guide = findExerciseGuide(exerciseName) ?? findExerciseGuide(legacyNameByAnimation.get(exerciseName.trim().toLowerCase()) ?? ""), video = safeVideoUrl(videoUrl);
  const customImageUrl = safeExerciseImageUrl(imageUrl);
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
  const coachVideo = video && <a className={styles.coachVideo} href={video} target="_blank" rel="noopener noreferrer"><span className={styles.videoCopy}><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg><span>Koçun videosunu izle</span></span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg></a>;
  if (!guide && !hasCustomImage) return coachVideo || null;
  const catalogImage = guide?.image && guide.image.src && Number.isFinite(guide.image.width) && guide.image.width > 0 && Number.isFinite(guide.image.height) && guide.image.height > 0 ? guide.image : undefined;
  const image: GuideImage | undefined = customImageUrl ? { src: customImageUrl, alt: `${exerciseName} için koçun eklediği görsel`, width: 1600, height: 900 } : hasCustomImage ? undefined : catalogImage;
  const positionLabels = hasCustomImage ? undefined : guide?.positionLabels;
  const privateSource = privateExerciseMediaPath(guide?.id,privateMediaIds,hasCustomImage);
  const title = customImageUrl ? "Koçun eklediği görsel" : image ? guide?.image.renderMode === "svg-diagram" ? "Şematik pozisyon rehberi" : "3D pozisyon rehberi" : guide ? "Teknik ipuçları" : "Koçun eklediği görsel";

  return <section className={`${styles.guide} ${open ? styles.open : ""}`} aria-label={`${exerciseName} hareket rehberi`}>
    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={id} onClick={toggle}>
      <span className={styles.guideBadge}><PictureIcon /></span><span className={styles.toggleCopy}><strong>{title}</strong><small>{hasCustomImage ? exerciseName : guide?.equipment}</small></span><svg className={styles.chevron} viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><path d={open ? "m5 12 5-5 5 5" : "m5 8 5 5 5-5"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
    {open && <div id={id} className={styles.content}>
      <div className={styles.visualHeading}><span>{hasCustomImage ? "KOÇUN GÖRSELİ" : image ? guide?.image.renderMode === "svg-diagram" ? "ŞEMATİK POZİSYON REHBERİ" : "3D POZİSYON REHBERİ" : "HAREKET DETAYI"}</span><span>{guide?.category ?? exerciseName}</span></div>
      {image ? <VisualGuide key={image.src} image={image} name={exerciseName} variant={hasCustomImage ? undefined : guide?.variant} labels={positionLabels} id={id} custom={hasCustomImage} hasCues={!!guide} /> : <MissingImage invalid={hasCustomImage && !customImageUrl} hasCues={!!guide} />}
      {privateSource && <PrivateExercisePreview key={privateSource} src={privateSource} poster={catalogImage?.src} title={exerciseName}/>}
      {guide && <div className={styles.cues}>
        <span className={styles.variant}>{guide.variant}</span><p className={styles.muscles}>{guide.muscles}</p>
        <ol>{guide.cues.map(cue => <li key={cue}>{cue}</li>)}</ol>
      </div>}
    </div>}
    {coachVideo}
  </section>;
}
