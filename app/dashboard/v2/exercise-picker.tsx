"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EXERCISES_3D, findExercise3D } from "@/lib/coaching/talktofit-catalog";
import { safeExerciseImageUrl } from "@/lib/coaching/workouts";
import { Icon } from "./icons";
import styles from "./exercise-picker.module.css";
import { Exercise3DLibrary } from "./exercise-3d";

export function ExercisePicker({ exerciseName, imageUrl, onSelect3D }: {
  exerciseName: string; imageUrl?: string; onSelect3D: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const current = findExercise3D(exerciseName);
  const customImage = Boolean(imageUrl?.trim());
  const validCustomImage = Boolean(safeExerciseImageUrl(imageUrl));

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, [open]);

  const restoreFocus = () => triggerRef.current?.focus({ preventScroll: true });
  function closePicker() {
    setOpen(false);
    dialogRef.current?.close();
    restoreFocus();
  }

  return <div className={styles.picker}>
    <div className={styles.editorRow}>
      <button type="button" ref={triggerRef} className={styles.trigger} aria-haspopup="dialog" aria-expanded={open}
        onClick={() => { setNotice(""); setOpen(true); }}>
        <Icon name="training" width={19} height={19}/>Hareket kütüphanesinden seç
      </button>
      <div className={styles.source}>
        <span>Görsel kaynağı</span>
        <strong>{customImage ? validCustomImage ? "Özel görsel bağlantısı" : "Özel bağlantıyı kontrol et" : current ? "3D animasyon kütüphanesi" : "Henüz eklenmedi"}</strong>
        <small>{customImage ? validCustomImage ? "Koçun eklediği görsel." : "Geçerli bir HTTPS bağlantısı gerekli." : current ? current.name : "Kütüphaneden bir hareket seçebilirsin."}</small>
      </div>
    </div>
    {notice && <p className={styles.notice} role="status"><Icon name="check" width={16} height={16}/>{notice}</p>}
    {open && createPortal(<dialog ref={dialogRef} className={styles.dialog} aria-labelledby={id+"-title"} aria-describedby={id+"-policy"}
      onCancel={event => { event.preventDefault(); closePicker(); }}
      onClose={() => { setOpen(false); restoreFocus(); }}
      onClick={event => { if (event.target === event.currentTarget) closePicker(); }}>
      <div className={styles.dialogContent}>
        <header className={styles.header}>
          <div><span className={styles.eyebrow}>UNDEFINED · HAREKET KÜTÜPHANESİ</span><h2 id={id+"-title"}>Hareketi görerek seç.</h2><p>{EXERCISES_3D.length} 3D hareket · Kadın ve erkek animasyonları</p></div>
          <button type="button" className={styles.closeButton} onClick={closePicker} aria-label="Hareket kütüphanesini kapat"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg></button>
        </header>
        <div className={styles.results}>
          <p id={id+"-policy"} className={styles.policy}>Hareketi değiştirmek özel görsel, video ve teknik notu temizler. Set hedeflerin korunur.</p>
          <Exercise3DLibrary onSelect={e=>{onSelect3D(e.name);setNotice(e.name+" seçildi. Set hedeflerin korundu.");closePicker();}}/>
        </div>
        <footer className={styles.footer}><span>Mevcut hareketi tekrar seçersen notların ve özel medyan korunur.</span><button type="button" onClick={closePicker}>Vazgeç</button></footer>
      </div>
    </dialog>, document.body)}
  </div>;
}
