"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { archiveProgram, listPrograms, saveProgram } from "./actions";
import { emptyDraft, emptyRow, emptySection, macroLabels, openProgram } from "./model";
import type { MacroField, Program, ProgramKind, ProgramRow, ProgramSection } from "./model";

function moved<T>(items: T[], index: number, direction: -1 | 1) {
  const destination = index + direction;
  if (destination < 0 || destination >= items.length) return items;
  const result = [...items];
  [result[index], result[destination]] = [result[destination], result[index]];
  return result;
}

function RowActions({ label, index, count, move, remove }: {
  label: string;
  index: number;
  count: number;
  move: (direction: -1 | 1) => void;
  remove: () => void;
}) {
  return <div className="program-actions">
    <button type="button" className="tab" aria-label={`${label} yukarı taşı`} disabled={index === 0} onClick={() => move(-1)}>↑</button>
    <button type="button" className="tab" aria-label={`${label} aşağı taşı`} disabled={index === count - 1} onClick={() => move(1)}>↓</button>
    <button type="button" className="tab" aria-label={`${label} kaldır`} disabled={count === 1} onClick={remove}>Kaldır</button>
  </div>;
}

const rowInputs = {
  training: [
    { field: "name", label: "Egzersiz adı", placeholder: "Bench Press" },
    { field: "sets", label: "Set", placeholder: "3", inputMode: "numeric" },
    { field: "reps", label: "Tekrar", placeholder: "8–12" },
    { field: "rir", label: "RIR (isteğe bağlı)", placeholder: "2", inputMode: "numeric" },
  ],
  nutrition: [
    { field: "name", label: "Besin adı", placeholder: "Pirinç" },
    { field: "amount", label: "Porsiyon", placeholder: "150 g" },
  ],
} as const;

function ProgramEditor({ athleteId, kind }: { athleteId: string; kind: ProgramKind }) {
  const training = kind === "training";
  const sectionLabel = training ? "Gün" : "Öğün";
  const rowLabel = training ? "Egzersiz" : "Besin";
  const [draft, setDraft] = useState(emptyDraft);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [programId, setProgramId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [archiveId, setArchiveId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const pending = useRef(false);
  const loadVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    setLoading(true);
    setLoadError("");
    try {
      const result = await listPrograms(athleteId, kind);
      if (version !== loadVersion.current) return;
      if ("error" in result) setLoadError(result.error);
      else setPrograms(result.programs);
    } catch {
      if (version === loadVersion.current) setLoadError("Programlar yüklenemedi. Tekrar dene.");
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, [athleteId, kind]);

  useEffect(() => {
    void load();
    return () => { loadVersion.current++; };
  }, [load]);

  function changeSections(update: (sections: ProgramSection[]) => ProgramSection[]) {
    setDraft(current => ({ ...current, sections: update(current.sections) }));
  }

  function changeSection(key: string, update: (section: ProgramSection) => ProgramSection) {
    changeSections(sections => sections.map(section => section.key === key ? update(section) : section));
  }

  function startEdit(program: Program) {
    const existing = openProgram(kind, program);
    setArchiveId(null);
    if (!existing) {
      setNotice({ text: "Bu eski programın veri biçimi düzenleyiciyle uyumlu değil. Kayıt korundu.", error: true });
      return;
    }
    setNotice(null);
    setProgramId(program.id);
    setDraft(existing);
  }

  async function mutate(operation: "save" | "archive", id: string | null) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const result = operation === "archive" && id
        ? await archiveProgram(athleteId, kind, id)
        : await saveProgram(athleteId, kind, id, draft);
      if (result.error) {
        setNotice({ text: result.error, error: true });
        return;
      }
      if (operation === "save") {
        setProgramId(null);
        setDraft(emptyDraft());
      }
      setArchiveId(null);
      setNotice({ text: operation === "save" ? "Program kaydedildi." : "Program pasife alındı." });
      await load();
    } catch {
      setNotice({ text: "İşlem tamamlanamadı. Tekrar dene.", error: true });
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void mutate("save", programId);
  }

  return <div className="program-editor">
    <h3>Kayıtlı programlar</h3>
    {loading && <p className="note" role="status">Programlar yükleniyor…</p>}
    {loadError && <div className="program-actions">
      <span className="form-message error" role="alert">{loadError}</span>
      <button type="button" className="tab" disabled={busy} onClick={() => void load()}>Tekrar dene</button>
    </div>}
    {!loading && !loadError && !programs.length && <p className="note">Henüz program yok.</p>}
    {programs.length > 0 && <ul className="program-list">
      {programs.map(program => <li key={program.id} className="program-list-item">
        <div><strong>{program.title}</strong><small>{program.is_active ? "Aktif" : "Pasif"}</small></div>
        {archiveId === program.id ? <div className="program-actions">
          <button type="button" className="tab" disabled={busy} onClick={() => void mutate("archive", program.id)}>Pasife almayı onayla</button>
          <button type="button" className="tab" disabled={busy} onClick={() => setArchiveId(null)}>Vazgeç</button>
        </div> : <div className="program-actions">
          <button type="button" className="tab" disabled={busy} onClick={() => startEdit(program)}>Düzenle</button>
          {program.is_active && <button type="button" className="tab" disabled={busy} onClick={() => setArchiveId(program.id)}>Pasife al</button>}
        </div>}
      </li>)}
    </ul>}

    <h3>{programId ? "Programı düzenle" : "Yeni program"}</h3>
    <form onSubmit={submit}>
      <fieldset className="program-fields" disabled={busy}>
        <label>Program adı
          <input required value={draft.title} onChange={event => {
            const title = event.target.value;
            setDraft(current => ({ ...current, title }));
          }} maxLength={120} />
        </label>
        {!training && <div className="program-inputs">
          {(Object.keys(macroLabels) as MacroField[]).map(field => <label key={field}>{macroLabels[field]}
            <input inputMode={field === "calories" ? "numeric" : "decimal"} value={draft.macros[field]}
              onChange={event => {
                const value = event.target.value;
                setDraft(current => ({ ...current, macros: { ...current.macros, [field]: value } }));
              }} />
          </label>)}
        </div>}
        {draft.sections.map((section, sectionIndex) => <fieldset key={section.key} className="program-section">
          <legend>{sectionLabel} {sectionIndex + 1}</legend>
          <div className="program-section-header">
            <label>{sectionLabel} adı
              <input required maxLength={120} value={section.label}
                onChange={event => {
                  const label = event.target.value;
                  changeSection(section.key, item => ({ ...item, label }));
                }} />
            </label>
            <RowActions label={`${sectionLabel} ${sectionIndex + 1}`} index={sectionIndex} count={draft.sections.length}
              move={direction => changeSections(items => moved(items, sectionIndex, direction))}
              remove={() => changeSections(items => items.filter(item => item.key !== section.key))} />
          </div>
          {section.rows.map((row, rowIndex) => <fieldset className="program-line" key={row.key}>
            <legend>{rowLabel} {rowIndex + 1}</legend>
            <div className="program-inputs">
              {rowInputs[kind].map(input => <label key={input.field}>{input.label}
                <input required={input.field !== "rir"} maxLength={input.field === "name" ? 120 : 60}
                  placeholder={input.placeholder} inputMode={"inputMode" in input ? input.inputMode : undefined}
                  value={row[input.field]}
                  onChange={event => {
                    const value = event.target.value;
                    changeSection(section.key, item => ({
                      ...item,
                      rows: item.rows.map((line): ProgramRow => line.key === row.key ? { ...line, [input.field]: value } : line),
                    }));
                  }} />
              </label>)}
            </div>
            <RowActions label={`${sectionLabel} ${sectionIndex + 1}, ${rowLabel.toLowerCase()} ${rowIndex + 1}`}
              index={rowIndex} count={section.rows.length}
              move={direction => changeSection(section.key, item => ({ ...item, rows: moved(item.rows, rowIndex, direction) }))}
              remove={() => changeSection(section.key, item => ({ ...item, rows: item.rows.filter(line => line.key !== row.key) }))} />
          </fieldset>)}
          <button className="tab" type="button"
            onClick={() => changeSection(section.key, item => ({ ...item, rows: [...item.rows, emptyRow()] }))}>
            {rowLabel} ekle
          </button>
        </fieldset>)}
        <div className="program-actions">
          <button className="tab" type="button" onClick={() => changeSections(items => [...items, emptySection()])}>{sectionLabel} ekle</button>
          <button className="primary-btn">{busy ? "İşleniyor…" : programId ? "Değişiklikleri kaydet" : "Programı kaydet"}</button>
          {programId && <button className="tab" type="button" onClick={() => {
            setProgramId(null);
            setDraft(emptyDraft());
            setNotice(null);
          }}>Düzenlemeyi iptal et</button>}
        </div>
      </fieldset>
    </form>
    <p className={notice?.error ? "form-message error" : "form-message"} role="status">{notice?.text}</p>
  </div>;
}

export default function AthletePrograms({ athleteId }: { athleteId: string }) {
  const [kind, setKind] = useState<ProgramKind>("training");
  const [showNutrition, setShowNutrition] = useState(false);

  return <div>
    <div className="program-actions">
      <button type="button" className={kind === "training" ? "tab active" : "tab"}
        aria-pressed={kind === "training"} onClick={() => setKind("training")}>Antrenman</button>
      <button type="button" className={kind === "nutrition" ? "tab active" : "tab"}
        aria-pressed={kind === "nutrition"} onClick={() => { setShowNutrition(true); setKind("nutrition"); }}>Beslenme</button>
    </div>
    <div hidden={kind !== "training"}><ProgramEditor key={`${athleteId}-training`} athleteId={athleteId} kind="training" /></div>
    {showNutrition && <div hidden={kind !== "nutrition"}><ProgramEditor key={`${athleteId}-nutrition`} athleteId={athleteId} kind="nutrition" /></div>}
  </div>;
}
