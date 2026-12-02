"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./exercise-motion.module.css";

type Illustration = { src: string; width: number; height: number; alt: string };
type MotionAsset = { src: string; mimeType: "video/webm" | "video/mp4" };

const SPEEDS = [0.75, 1, 1.5] as const;

/**
 * A real, locally hosted motion clip takes priority whenever one is supplied.
 * Older two-panel WebP guides remain usable through a clearly labelled
 * two-pose transition. A crossfade is NOT 3D skeletal animation.
 */
export function ExerciseMotion({
  name, image, labels, asset, isometric = false,
}: {
  name: string;
  image: Illustration;
  labels: readonly [string, string];
  asset?: MotionAsset;
  isometric?: boolean;
}) {
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [videoFailed, setVideoFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasClip = Boolean(asset && !videoFailed);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    const player = videoRef.current;
    if (!player || !hasClip) return;
    player.playbackRate = speed;
    if (playing) {
      void player.play().catch(() => setPlaying(false));
    } else {
      player.pause();
    }
  }, [hasClip, playing, speed]);

  const duration = (3.2 / speed).toFixed(2) + "s";
  const style = { "--exercise-cycle": duration } as CSSProperties;
  const modeLabel = hasClip ? "HAREKET ANİMASYONU" : isometric ? "İZOMETRİK DURUŞ" : "İKİ POZİSYON GEÇİŞİ";

  if (imageFailed && !hasClip) {
    return <div className={styles.error} role="status">Hareket görseli yüklenemedi. Koçunun teknik açıklamasını inceleyebilirsin.</div>;
  }

  return <div className={styles.root} style={style}>
    <div className={styles.header}><span className={styles.kicker}>{modeLabel}</span><span className={styles.cycle}>{hasClip ? "Video döngüsü" : isometric ? "Sabit tutuş" : labels[0] + " ↔ " + labels[1]}</span></div>
    <div className={`${styles.canvas} ${playing ? styles.playing : styles.paused} ${isometric ? styles.isometric : ""}`}>
      {hasClip ? <video
        key={asset!.src}
        ref={videoRef}
        className={styles.video}
        muted loop playsInline autoPlay={playing} preload="metadata"
        aria-label={name + " hareketinin döngüsel animasyonu"}
        onError={() => setVideoFailed(true)}
      ><source src={asset!.src} type={asset!.mimeType}/></video> : <>
        <Image className={styles.poseFirst} src={image.src} alt={name + ": " + labels[0]}
          width={image.width} height={image.height} loading="lazy" unoptimized
          sizes="(max-width: 700px) 95vw, 480px" referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}/>
        {!isometric && <Image className={styles.poseSecond} src={image.src} alt=""
          aria-hidden="true" width={image.width} height={image.height}
          loading="lazy" unoptimized sizes="(max-width: 700px) 95vw, 480px"
          referrerPolicy="no-referrer" onError={() => setImageFailed(true)}/>}
      </>}
      {!playing && <div className={styles.pausedLabel} aria-hidden="true">DURAKLATILDI</div>}
    </div>
    <div className={styles.controls}>
      <button type="button" className={styles.controlButton} aria-pressed={playing}
        aria-label={playing ? name + " gösterimini duraklat" : name + " gösterimini oynat"}
        onClick={() => setPlaying(value => !value)}>
        <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>{playing ? "Duraklat" : "Oynat"}
      </button>
      <button type="button" className={styles.controlButton}
        aria-label={name + " gösterim hızını değiştir. Mevcut hız " + speed + " kat"}
        onClick={() => setSpeed(value => SPEEDS[(SPEEDS.indexOf(value as typeof SPEEDS[number]) + 1) % SPEEDS.length])}>
        Hız: {speed.toLocaleString("tr-TR")}×
      </button>
      <span className={styles.disclaimer}>{hasClip ? "Hareketi kontrollü uygula." : isometric ? "Plank sırasında duruş değişmez." : "İki sabit 3D pozun geçişidir; ara hareket kareleri içermez."}</span>
    </div>
  </div>;
}
