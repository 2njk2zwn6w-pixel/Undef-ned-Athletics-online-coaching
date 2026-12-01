"use client";

import { useEffect, useId, useRef, useState } from "react";
import { canAnimateGuide, exercisePose, findExerciseGuide, repetitionAmount, type ExerciseGuide as GuideDefinition, type GuideLimb, type GuidePoint, type GuideProp } from "@/lib/coaching/exercise-guides";
import { safeVideoUrl } from "@/lib/coaching/workouts";
import styles from "./exercise-guide.module.css";

const GUIDE_OPENED = "undefined:exercise-guide-opened";

function PlayIcon({ paused = false }: { paused?: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">{paused ? <><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" /><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" /></> : <path d="m8 4 12 8-12 8V4Z" fill="currentColor" />}</svg>;
}

function Equipment({ item, gold }: { item: GuideProp; gold: string }) {
  const { kind, a, b, width } = item;
  if (kind === "barbell") {
    const half = (width ?? 110) / 2;
    return <g transform={`translate(${a[0]} ${a[1]}) rotate(${item.angle ?? 0})`}>
      <path d={`M${-half - 6} 0H${half + 6}`} stroke="#b8bec6" strokeWidth="4" strokeLinecap="round" />
      {[-half, half].map(x => <g key={x}><rect x={x - 7} y="-20" width="14" height="40" rx="5" fill="#23272d" stroke={`url(#${gold})`} strokeWidth="2" /><path d={`M${x - 2} -14V14`} stroke="#7c828b" strokeWidth="2" /></g>)}
    </g>;
  }
  if (kind === "dumbbell") return <g transform={`translate(${a[0]} ${a[1]}) rotate(${item.angle ?? 0})`}><path d="M-17 0H17" stroke="#d3d8de" strokeWidth="4" />{[-15, 15].map(x => <rect key={x} x={x - 5} y="-10" width="10" height="20" rx="3" fill="#262a30" stroke={`url(#${gold})`} strokeWidth="1.5" />)}</g>;
  if (kind === "roller") return <g><circle cx={a[0]} cy={a[1]} r="12" fill="#24282d" stroke="#d7bd88" strokeWidth="2" /><circle cx={a[0]} cy={a[1]} r="4" fill="#6d737b" /></g>;
  if (kind === "handle") return <path d={`M${a[0] - 10} ${a[1] - 4}L${a[0]} ${a[1] + 7}L${a[0] + 10} ${a[1] - 4}`} stroke="#dac69d" strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" />;
  if (!b) return null;
  if (kind === "cable") return <g><path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke="#88909b" strokeWidth="1.8" /><circle cx={a[0]} cy={a[1]} r="5" fill="#24282e" stroke="#79818b" strokeWidth="2" /></g>;
  return <g><path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={kind === "pad" ? "#15181d" : "#353b44"} strokeWidth={(width ?? (kind === "pad" ? 12 : 5)) + 3} strokeLinecap="round" /><path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke={kind === "pad" ? "#484e58" : "#555e6c"} strokeWidth={width ?? (kind === "pad" ? 12 : 5)} strokeLinecap="round" /></g>;
}

function Limb({ limb, metal, gold }: { limb: GuideLimb; metal: string; gold: string }) {
  const [a, b, c] = limb.points; const width = limb.kind === "leg" ? 18 : 13;
  const stroke = limb.far ? "#606975" : `url(#${metal})`;
  const segment = (from: GuidePoint, to: GuidePoint, thickness: number, active: boolean) => <g><path d={`M${from[0]} ${from[1]}L${to[0]} ${to[1]}`} stroke="#171b21" strokeWidth={thickness + 4} strokeLinecap="round" /><path d={`M${from[0]} ${from[1]}L${to[0]} ${to[1]}`} stroke={active && !limb.far ? `url(#${gold})` : stroke} strokeWidth={thickness} strokeLinecap="round" /></g>;
  return <g opacity={limb.far ? .58 : 1}>{segment(a, b, width, limb.active === "upper")}{segment(b, c, width - 3, limb.active === "lower")}<circle cx={b[0]} cy={b[1]} r={limb.kind === "leg" ? 6 : 4.6} fill={limb.far ? "#6c7480" : "#bdc3cb"} stroke="#353c46" strokeWidth="1.5" /><circle cx={c[0]} cy={c[1]} r={limb.kind === "leg" ? 4.5 : 4} fill={limb.far ? "#6c7480" : "#c6ccd3"} /></g>;
}

function MovementDrawing({ guide, phase, prefix }: { guide: GuideDefinition; phase: number; prefix: string }) {
  const amount = repetitionAmount(phase), pose = exercisePose(guide.pattern, amount);
  const metal = `${prefix}-metal`, gold = `${prefix}-gold`, floor = `${prefix}-floor`;
  const [sx, sy] = pose.shoulder, [hx, hy] = pose.hip, [headX, headY] = pose.head;
  const headAngle = Math.atan2(sy - headY, sx - headX) * 180 / Math.PI - 90;
  return <svg className={styles.canvas} viewBox="0 0 400 280" role="img" aria-label={`${guide.name}: ${guide.variant}. ${guide.viewLabel}. ${guide.pattern === "plank" ? "Sabit ön kol plank pozisyonu." : guide.phases[phase < .5 ? 0 : 1]}`}>
    <defs>
      <linearGradient id={metal} x1="0" x2="1" y1="0" y2=".7"><stop offset="0" stopColor="#d2d6de" /><stop offset=".45" stopColor="#a1a9b6" /><stop offset="1" stopColor="#697481" /></linearGradient>
      <linearGradient id={gold} x1="0" x2="1" y1="0" y2=".7"><stop offset="0" stopColor="#f0ddba" /><stop offset=".45" stopColor="#cbb28a" /><stop offset="1" stopColor="#967650" /></linearGradient>
      <radialGradient id={floor}><stop offset="0" stopColor="#7f8a9a" stopOpacity=".14" /><stop offset="1" stopColor="#7f8a9a" stopOpacity="0" /></radialGradient>
    </defs>
    <ellipse cx="205" cy="255" rx="164" ry="16" fill={`url(#${floor})`} />
    <path d="M26 258H374M50 277 105 246M160 277 177 246M270 277 249 246M380 277 321 246" stroke="#566071" strokeOpacity=".13" strokeWidth="1" />
    {pose.props.filter(item => !item.front).map((item, index) => <Equipment key={index} item={item} gold={gold} />)}
    {pose.limbs.filter(limb => limb.far).map((limb, index) => <Limb key={index} limb={limb} metal={metal} gold={gold} />)}
    {pose.limbs.filter(limb => !limb.far && limb.kind === "leg").map((limb, index) => <Limb key={index} limb={limb} metal={metal} gold={gold} />)}
    <path d={`M${headX} ${headY}L${sx} ${sy}`} stroke="#87909d" strokeWidth="13" strokeLinecap="round" />
    {pose.front ? <g><path d={`M${sx - 23} ${sy - 1}Q${sx} ${sy - 12} ${sx + 23} ${sy - 1}L${hx + 15} ${hy - 1}Q${hx} ${hy + 13} ${hx - 15} ${hy - 1}Z`} fill={`url(#${metal})`} stroke="#252c35" strokeWidth="3" /><path d={`M${sx - 16} ${sy + 5}Q${sx} ${sy - 1} ${sx + 16} ${sy + 5}L${sx + 12} ${sy + 32}Q${sx} ${sy + 39} ${sx - 12} ${sy + 32}Z`} fill={pose.accentTorso ? `url(#${gold})` : "#8995a4"} opacity=".82" /><path d={`M${sx} ${sy + 5}V${hy - 8}`} stroke="#39424f" strokeOpacity=".35" strokeWidth="1" /></g> : <g><path d={`M${sx} ${sy}L${hx} ${hy}`} stroke="#212731" strokeWidth="34" strokeLinecap="round" /><path d={`M${sx} ${sy}L${hx} ${hy}`} stroke={`url(#${metal})`} strokeWidth="29" strokeLinecap="round" />{pose.accentTorso && <path d={`M${sx} ${sy}L${sx + (hx - sx) * .55} ${sy + (hy - sy) * .55}`} stroke={`url(#${gold})`} strokeWidth="25" strokeLinecap="round" opacity=".85" />}<path d={`M${sx - 4} ${sy + 3}L${hx - 4} ${hy - 3}`} stroke="#f3f3f1" strokeOpacity=".15" strokeWidth="3" strokeLinecap="round" /></g>}
    <g transform={`translate(${headX} ${headY}) rotate(${pose.front ? 0 : headAngle})`}><ellipse rx="13" ry="15" fill={`url(#${metal})`} stroke="#28313d" strokeWidth="2.5" />{pose.front ? <><path d="M-7 -2H-3M3 -2H7M-3 7H3" stroke="#4c5868" strokeWidth="1.4" strokeLinecap="round" /></> : <><path d="m11 -4 4 7-5 1" fill="#b9c0c9" stroke="#697684" strokeWidth="1" /><path d="M-2 0v4" stroke="#687382" strokeWidth="2" strokeLinecap="round" /></>}</g>
    {pose.limbs.filter(limb => !limb.far && limb.kind === "arm").map((limb, index) => <Limb key={index} limb={limb} metal={metal} gold={gold} />)}
    {pose.feet.map(([a, b], index) => <g key={index}><path d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke="#171b22" strokeWidth="12" strokeLinecap="round" /><path d={`M${a[0]} ${a[1] - 2}L${b[0]} ${b[1] - 2}`} stroke="#d7dce3" strokeWidth="7" strokeLinecap="round" /></g>)}
    {pose.props.filter(item => item.front).map((item, index) => <Equipment key={index} item={item} gold={gold} />)}
    {guide.pattern === "plank" && <g><circle cx="335" cy="82" r={15 + amount * 7} fill="none" stroke="#d8c29d" strokeWidth="1.5" opacity={.35 + amount * .35} /><circle cx="335" cy="82" r="4" fill="#d8c29d" /><text x="335" y="118" textAnchor="middle" fill="#a8b0bc" fontSize="10" letterSpacing="1.3">NEFES</text></g>}
  </svg>;
}

/** A closed guide does no animation work; only the currently opened guide plays. */
export function ExerciseGuide({ exerciseName, videoUrl }: { exerciseName: string; videoUrl?: string }) {
  const guide = findExerciseGuide(exerciseName), video = safeVideoUrl(videoUrl);
  const rawId = useId(), id = `movement-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [open, setOpen] = useState(false), [playing, setPlaying] = useState(false), [phase, setPhase] = useState(0), [speed, setSpeed] = useState(1);
  const [reduced, setReduced] = useState(false), [visible, setVisible] = useState(true), [pageVisible, setPageVisible] = useState(true);
  const phaseRef = useRef(0), stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReduced(query.matches); if (query.matches) setPlaying(false); };
    update(); query.addEventListener("change", update);
    const onOpened = (event: Event) => { if ((event as CustomEvent<string>).detail !== id) { setOpen(false); setPlaying(false); } };
    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility); window.addEventListener(GUIDE_OPENED, onOpened);
    return () => { query.removeEventListener("change", update); document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener(GUIDE_OPENED, onOpened); };
  }, [id]);
  useEffect(() => {
    if (!open || !stage.current) return;
    const observer = new IntersectionObserver(entries => setVisible(entries[0]?.isIntersecting ?? false), { threshold: .05 });
    observer.observe(stage.current); return () => observer.disconnect();
  }, [open]);
  useEffect(() => {
    if (!guide || !canAnimateGuide(open, playing, visible && pageVisible, reduced)) return;
    let frame = 0, previous = 0, lastPaint = 0;
    const tick = (time: number) => {
      if (previous) phaseRef.current = (phaseRef.current + Math.min(time - previous, 100) / guide.durationMs * speed) % 1;
      previous = time;
      if (time - lastPaint >= 1000 / 30) { setPhase(phaseRef.current); lastPaint = time; }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick); return () => window.cancelAnimationFrame(frame);
  }, [guide, open, playing, visible, pageVisible, reduced, speed]);

  const seek = (value: number) => { setPlaying(false); phaseRef.current = value; setPhase(value); };
  const toggle = () => {
    if (open) { setOpen(false); setPlaying(false); return; }
    window.dispatchEvent(new CustomEvent(GUIDE_OPENED, { detail: id }));
    setOpen(true); setVisible(true); setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  const coachVideo = video && <a className={styles.coachVideo} href={video} target="_blank" rel="noopener noreferrer"><span>Koçun videosunu izle</span><span aria-hidden="true">↗</span></a>;
  if (!guide) return coachVideo || null;
  return <section className={`${styles.guide} ${open ? styles.open : ""}`} aria-label={`${exerciseName} hareket rehberi`}>
    <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={id} onClick={toggle}>
      <span className={styles.playBadge}><PlayIcon /></span><span className={styles.toggleCopy}><strong>Hareket rehberi</strong><small>Şematik animasyon · {guide.equipment}</small></span><span className={styles.chevron} aria-hidden="true">{open ? "−" : "+"}</span>
    </button>
    {open && <div id={id} className={styles.content}>
      <div className={styles.stage} ref={stage}>
        <div className={styles.stageTop}><span>{guide.viewLabel}</span><span>{guide.pattern === "plank" ? "İZOMETRİK TUTUŞ" : "HAREKET AKIŞI"}</span></div>
        <MovementDrawing guide={guide} phase={phase} prefix={id} />
        <div className={styles.phase}><span className={styles.phaseDot} /><span>{guide.phases[phase < .5 ? 0 : 1]}</span></div>
      </div>
      <div className={styles.controls}>
        <button type="button" className={styles.playControl} disabled={reduced} aria-label={`${exerciseName} animasyonunu ${playing ? "duraklat" : "oynat"}`} onClick={() => setPlaying(value => !value)}><PlayIcon paused={playing} /><span>{playing ? "Duraklat" : "Oynat"}</span></button>
        <label className={styles.scrubber}><span className={styles.srOnly}>{exerciseName} animasyon konumu</span><input type="range" min="0" max="100" step="1" value={Math.round(phase * 100)} onChange={event => seek(Number(event.target.value) / 100)} /></label>
        <button type="button" className={styles.speed} aria-label={`Animasyon hızı: ${speed === 1 ? "normal" : "yarım"}. Değiştir`} onClick={() => setSpeed(value => value === 1 ? .5 : 1)}>{speed === 1 ? "1×" : "0,5×"}</button>
      </div>
      {reduced && <p className={styles.reduced}>Hareket azaltma açık. Pozisyonları sürükleyerek inceleyebilirsin.</p>}
      <div className={styles.cues}>
        <span className={styles.variant}>{guide.variant}</span><p className={styles.muscles}>{guide.muscles}</p>
        <ol>{guide.cues.map(cue => <li key={cue}>{cue}</li>)}</ol>
      </div>
      {coachVideo}
    </div>}
  </section>;
}
