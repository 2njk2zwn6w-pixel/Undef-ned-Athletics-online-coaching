export type ProgramKind = "training" | "nutrition";

const macroFields = ["calories", "protein_g", "carbs_g", "fats_g"] as const;
export type MacroField = typeof macroFields[number];

export const macroLabels: Record<MacroField, string> = {
  calories: "Kalori",
  protein_g: "Protein (g)",
  carbs_g: "Karbonhidrat (g)",
  fats_g: "Yağ (g)",
};

export type Program = {
  id: string;
  title: string;
  plan_data: unknown;
  is_active: boolean;
} & Partial<Record<MacroField, number | null>>;

export type ProgramRow = {
  key: string;
  name: string;
  sets: string;
  reps: string;
  rir: string;
  amount: string;
};

export type ProgramSection = {
  key: string;
  label: string;
  rows: ProgramRow[];
};

export type ProgramDraft = {
  title: string;
  sections: ProgramSection[];
  macros: Record<MacroField, string>;
};

export function emptyRow(): ProgramRow {
  return { key: crypto.randomUUID(), name: "", sets: "", reps: "", rir: "", amount: "" };
}

export function emptySection(): ProgramSection {
  return { key: crypto.randomUUID(), label: "", rows: [emptyRow()] };
}

export function emptyDraft(): ProgramDraft {
  return { title: "", sections: [emptySection()], macros: { calories: "", protein_g: "", carbs_g: "", fats_g: "" } };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasKnownFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return isRecord(value) && Object.keys(value).every(key => fields.includes(key));
}

function asText(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return value == null ? "" : null;
}

export function openProgram(kind: ProgramKind, program: Program): ProgramDraft | null {
  if (!Array.isArray(program.plan_data)) return null;

  const draft = emptyDraft();
  draft.title = program.title;
  for (const field of macroFields) draft.macros[field] = String(program[field] ?? "");

  const training = kind === "training";
  const titleField = training ? "day" : "meal";
  const rowsField = training ? "exercises" : "foods";
  const rowFields = training ? ["name", "sets", "reps", "rir"] as const : ["name", "amount"] as const;
  const sections: ProgramSection[] = [];

  for (const item of program.plan_data) {
    if (!hasKnownFields(item, [titleField, rowsField])) return null;
    const label = asText(item[titleField]);
    const savedRows = item[rowsField];
    if (label === null || !Array.isArray(savedRows)) return null;

    const rows: ProgramRow[] = [];
    for (const savedRow of savedRows) {
      if (!hasKnownFields(savedRow, rowFields)) return null;
      const row = emptyRow();
      for (const field of rowFields) {
        const value = asText(savedRow[field]);
        if (value === null) return null;
        row[field] = value;
      }
      rows.push(row);
    }
    sections.push({ key: crypto.randomUUID(), label, rows: rows.length ? rows : [emptyRow()] });
  }

  if (sections.length) draft.sections = sections;
  return draft;
}

function requiredText(value: unknown, label: string, maxLength = 120) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    throw new Error(`${label} alanına 1–${maxLength} karakter gir.`);
  }
  return value.trim();
}

function nonNegativeNumber(value: unknown, label: string, max: number, integer: boolean) {
  const numberPattern = integer ? /^\d+$/ : /^\d+(?:[.,]\d{1,2})?$/;
  if (typeof value !== "string" || !numberPattern.test(value.trim())) {
    throw new Error(`${label} için geçerli bir sayı gir.`);
  }
  const parsed = Number(value.trim().replace(",", "."));
  if (parsed > max) throw new Error(`${label} en fazla ${max} olabilir.`);
  return parsed;
}

export function validateProgram(kind: ProgramKind, input: unknown) {
  if (!isRecord(input) || !Array.isArray(input.sections) || !input.sections.length) {
    throw new Error("Programa en az bir gün veya öğün ekle.");
  }

  const title = requiredText(input.title, "Program adı");
  const plan_data = input.sections.map(section => {
    if (!isRecord(section) || !Array.isArray(section.rows) || !section.rows.length) {
      throw new Error("Her gün veya öğüne en az bir satır ekle.");
    }

    if (kind === "nutrition") {
      return {
        meal: requiredText(section.label, "Öğün adı"),
        foods: section.rows.map(row => {
          if (!isRecord(row)) throw new Error("Besin satırı geçersiz.");
          return { name: requiredText(row.name, "Besin adı"), amount: requiredText(row.amount, "Porsiyon", 60) };
        }),
      };
    }

    return {
      day: requiredText(section.label, "Gün adı"),
      exercises: section.rows.map(row => {
        if (!isRecord(row)) throw new Error("Egzersiz satırı geçersiz.");
        const sets = nonNegativeNumber(row.sets, "Set", Number.MAX_SAFE_INTEGER, true);
        if (!sets) throw new Error("Set sayısı en az 1 olmalı.");
        return {
          name: requiredText(row.name, "Egzersiz adı"),
          sets,
          reps: requiredText(row.reps, "Tekrar", 60),
          rir: row.rir === "" ? null : nonNegativeNumber(row.rir, "RIR", Number.MAX_SAFE_INTEGER, true),
        };
      }),
    };
  });

  if (kind === "training") return { title, plan_data };
  const macros = isRecord(input.macros) ? input.macros : {};
  const nutrition = Object.fromEntries(macroFields.map(field => {
    const value = macros[field];
    const isCalories = field === "calories";
    const parsed = value == null || (typeof value === "string" && !value.trim())
      ? null
      : nonNegativeNumber(value, macroLabels[field], isCalories ? 2147483647 : 99999.99, isCalories);
    return [field, parsed];
  }));
  return { title, plan_data, ...nutrition };
}
