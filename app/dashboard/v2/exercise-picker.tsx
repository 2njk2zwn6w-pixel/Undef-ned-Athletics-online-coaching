"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EXERCISE_GUIDES, findExerciseGuide, normalizeExerciseAlias, type ExerciseGuide } from "@/lib/coaching/exercise-guides";
import { UA_ANIMATIONS_ENABLED } from "@/lib/coaching/ua-animation-release";
import { safeExerciseImageUrl } from "@/lib/coaching/workouts";
import { Icon } from "./icons";
import styles from "./exercise-picker.module.css";
import { Exercise3DLibrary } from "./exercise-3d";
import { findExercise3D } from "@/lib/coaching/talktofit-catalog";
import threeStyles from "./exercise-3d.module.css";

const categories = Array.from(new Set(EXERCISE_GUIDES.map(guide => guide.category)));
const searchIndex = new Map(EXERCISE_GUIDES.map(guide => [guide.id, normalizeExerciseAlias([
  guide.name, ...guide.aliases, guide.category, guide.muscles, guide.equipment, guide.variant,
].join(" "))]));

function GuideCard({ guide, selected, onSelect }: { guide: ExerciseGuide; selected: boolean; onSelect: () => void }) {
  const [imageFailed, setImageFailed] = useState(false);
  return <button type="button" className={`${styles.card} ${selected ? styles.selected : ""}`} aria-pressed={selected} onClick={onSelect}>
    <span className={styles.thumbnail}>
      {imageFailed ? <span className={styles.imageFallback}><Icon name="training"/><span>Görsel yüklenemedi</span></span> : <Image
        src={guide.image.src} width={guide.image.width} height={guide.image.height} alt={guide.image.alt}
        loading="lazy" unoptimized sizes="(max-width: 580px) 100vw, (max-width: 900px) 50vw, 33vw"
        onError={() => setImageFailed(true)}
      />}
      {selected && <span className={styles.current}><Icon name="check" width={15} height={15}/>Mevcut hareket</span>}
    </span>
    <span className={styles.cardBody}>
      <span className={styles.category}>{guide.category}</span>
      <strong>{guide.name}</strong>
      <span className={styles.variant}>{guide.variant}</span>
      <span className={styles.equipment}><Icon name="training" width={17} height={17}/>{guide.equipment}</span>
      <span className={styles.selectLabel}>{selected ? "Bu hareketi kullan" : "Hareketi seç"}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg></span>
    </span>
  </button>;
}

export function ExercisePicker({ exerciseName, imageUrl, onSelect, onSelect3D }: {
  exerciseName: string; imageUrl?: string; onSelect: (guide: ExerciseGuide) => void; onSelect3D?: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode,setMode] = useState<"3d"|"legacy">("3d");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [notice, setNotice] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const currentGuide = findExerciseGuide(exerciseName);
  const current3D = findExercise3D(exerciseName);
  const customImage = Boolean(imageUrl?.trim());
  const validCustomImage = Boolean(safeExerciseImageUrl(imageUrl));
  const terms = normalizeExerciseAlias(query).split(" ").filter(Boolean);
  const matches = EXERCISE_GUIDES.filter(guide => (!category || guide.category === category)
    && terms.every(term => searchIndex.get(guide.id)!.includes(term)));

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    searchRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, [open]);

  const restoreFocus = () => triggerRef.current?.focus({ preventScroll: true });
  function closePicker() {
    dialogRef.current?.close();
    setOpen(false);
    restoreFocus();
  }
  function selectGuide(guide: ExerciseGuide) {
    const sameGuide = currentGuide?.id === guide.id;
    onSelect(guide);
    setNotice(sameGuide
      ? `${guide.name} seçili. Özel görsel, video, teknik not ve set hedeflerin korundu.`
      : `${guide.name} seçildi. Özel görsel, video ve teknik not temizlendi; set hedeflerin korundu.`);
    closePicker();
  }

  return <div className={styles.picker}>
    <div className={styles.editorRow}>
      <button type="button" ref={triggerRef} className={styles.trigger} aria-haspopup="dialog" aria-expanded={open}
        onClick={() => { setQuery(""); setCategory(""); setNotice(""); setMode(onSelect3D ? "3d" : "legacy"); setOpen(true); }}>
        <Icon name="training" width={19} height={19}/>Hareket kütüphanesinden seç
      </button>
      <div className={styles.source}>
        <span>Görsel kaynağı</span>
        <strong>{customImage ? validCustomImage ? "Özel görsel bağlantısı" : "Özel bağlantıyı kontrol et" : current3D ? "3D animasyon kütüphanesi" : currentGuide ? "Hareket kütüphanesi" : "Henüz eklenmedi"}</strong>
        <small>{customImage ? validCustomImage ? "Özel görsel, kütüphane görselinin yerine gösterilir." : "Görsel için geçerli bir HTTPS bağlantısı gerekli." : current3D ? current3D.name : currentGuide ? currentGuide.variant : "Kütüphaneden seçebilir veya özel bir hareket adı yazabilirsin."}</small>
      </div>
    </div>
    {notice && <p className={styles.notice} role="status"><Icon name="check" width={16} height={16}/>{notice}</p>}
    {open && createPortal(<dialog ref={dialogRef} className={styles.dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-policy`}
      onCancel={event => { event.preventDefault(); closePicker(); }}
      onClose={() => { setOpen(false); restoreFocus(); }}
      onClick={event => { if (event.target === event.currentTarget) closePicker(); }}>
      <div className={styles.dialogContent}>
        <header className={styles.header}>
          <div><span className={styles.eyebrow}>UNDEFINED · HAREKET KÜTÜPHANESİ</span><h2 id={`${id}-title`}>Hareketi görerek seç.</h2><p>680 canlı 3D hareket · {UA_ANIMATIONS_ENABLED ? "mevcut Undefined Athletics animasyonları" : "mevcut görsel rehberler"}</p></div>
          <button type="button" className={styles.closeButton} onClick={closePicker} aria-label="Hareket kütüphanesini kapat"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
        </header>
        {onSelect3D && <div className={threeStyles.tabs}><button type="button" aria-pressed={mode==="3d"} onClick={()=>setMode("3d")}>3D hareketler · 680</button><button type="button" aria-pressed={mode==="legacy"} onClick={()=>setMode("legacy")}>Mevcut rehberler · {EXERCISE_GUIDES.length}</button></div>}
        {mode==="3d"&&onSelect3D ? <div className={styles.results}><p id={`${id}-policy`} className={styles.policy}>Hareketi değiştirmek özel görsel, video ve teknik notu temizler. Set hedeflerin korunur.</p><Exercise3DLibrary onSelect={e=>{onSelect3D(e.name);setNotice(e.name+" seçildi. Set hedeflerin korundu.");closePicker();}}/></div> : <>
        <div className={styles.filters}>
          <label className={styles.search}><span className={styles.srOnly}>Hareket, kas grubu veya ekipman ara</span><Icon name="search" width={20} height={20}/><input ref={searchRef} type="search" value={query} maxLength={120}
            onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); if (event.key === "Escape") { event.preventDefault(); closePicker(); } }}
            placeholder="Hareket, kas grubu veya ekipman ara"/></label>
          <div className={styles.categories} aria-label="Kas grubuna göre filtrele">
            <button type="button" aria-pressed={!category} onClick={() => setCategory("")}>Tümü <span>{EXERCISE_GUIDES.length}</span></button>
            {categories.map(item => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <p id={`${id}-policy`} className={styles.policy}>Hareketi değiştirmek özel görsel, video ve teknik notu temizler. Set hedeflerin korunur.</p>
        </div>
        <div className={styles.resultsHeader}><span role="status" aria-live="polite">{matches.length} hareket{category ? ` · ${category}` : ""}</span>{(query || category) && <button type="button" onClick={() => { setQuery(""); setCategory(""); }}>Filtreleri temizle</button>}</div>
        <div className={styles.results}>
          {matches.length > 0 ? <div className={styles.grid}>{matches.map(guide => <GuideCard key={guide.id} guide={guide} selected={guide.id === currentGuide?.id} onSelect={() => selectGuide(guide)}/>)}</div> : <div className={styles.empty}><Icon name="search" width={32} height={32}/><strong>Bu aramada hareket bulunamadı.</strong><p>Başka bir ad, kas grubu veya ekipman deneyebilirsin. Kütüphanede olmayan hareketlerin adını editörde kendin yazabilirsin.</p><button type="button" className="v2-button secondary" onClick={() => { setQuery(""); setCategory(""); }}>Tüm hareketleri göster</button></div>}
        </div>
        </>}
        <footer className={styles.footer}><span>Mevcut hareketi tekrar seçersen notların ve özel medyan korunur.</span><button type="button" onClick={closePicker}>Vazgeç</button></footer>
      </div>
    </dialog>, document.body)}
  </div>;
}
