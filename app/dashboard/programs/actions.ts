"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { validateProgram } from "./model";
import type { Program, ProgramKind } from "./model";

const tables = { training: "training_plans", nutrition: "nutrition_plans" } as const;
const columns = {
  training: "id,title,plan_data,is_active",
  nutrition: "id,title,plan_data,is_active,calories,protein_g,carbs_g,fats_g",
};
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function coachContext(athleteId: string, kind: ProgramKind) {
  if (typeof athleteId !== "string" || !uuid.test(athleteId) || (kind !== "training" && kind !== "nutrition")) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [profile, relationship] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("athlete_coaches").select("id").eq("coach_id", user.id).eq("athlete_id", athleteId).maybeSingle(),
  ]);
  if (profile.error || relationship.error) throw new Error("Program izinleri doğrulanamadı.");
  if (profile.data?.role !== "coach" || !relationship.data) return null;
  return { supabase, coachId: user.id, table: tables[kind] };
}

export async function listPrograms(athleteId: string, kind: ProgramKind): Promise<{ programs: Program[] } | { error: string }> {
  try {
    const context = await coachContext(athleteId, kind);
    if (!context) return { error: "Bu sporcunun programlarına erişimin yok." };
    const { supabase, coachId, table } = context;
    const { data, error } = await supabase
      .from(table).select(columns[kind])
      .eq("coach_id", coachId).eq("athlete_id", athleteId)
      .order("created_at", { ascending: false }).order("id")
      .overrideTypes<Program[], { merge: false }>();

    if (error) return { error: "Programlar yüklenemedi. Tekrar dene." };
    return { programs: data ?? [] };
  } catch {
    return { error: "Programlar yüklenemedi. Tekrar dene." };
  }
}

export async function saveProgram(athleteId: string, kind: ProgramKind, programId: string | null, draft: unknown) {
  try {
    const context = await coachContext(athleteId, kind);
    if (!context || (programId !== null && (typeof programId !== "string" || !uuid.test(programId)))) {
      return { error: "Bu programı kaydetme yetkin yok." };
    }

    let values;
    try {
      values = validateProgram(kind, draft);
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Program alanlarını kontrol et." };
    }

    const { supabase, coachId, table } = context;
    const plans = supabase.from(table);
    const change = programId
      ? plans.update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", programId).eq("coach_id", coachId).eq("athlete_id", athleteId)
      : plans.insert({ ...values, coach_id: coachId, athlete_id: athleteId, is_active: true });
    const { data, error } = await change.select("id").maybeSingle();
    if (error || !data) return { error: "Program kaydedilemedi. Tekrar dene." };

    revalidatePath("/dashboard");
    return { success: true };
  } catch {
    return { error: "Program kaydedilemedi. Tekrar dene." };
  }
}

export async function archiveProgram(athleteId: string, kind: ProgramKind, programId: string) {
  try {
    const context = await coachContext(athleteId, kind);
    if (!context || typeof programId !== "string" || !uuid.test(programId)) {
      return { error: "Bu programı pasife alma yetkin yok." };
    }
    const { supabase, coachId, table } = context;
    const { data, error } = await supabase.from(table)
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq("id", programId).eq("coach_id", coachId).eq("athlete_id", athleteId)
      .select("id").maybeSingle();
    if (error || !data) return { error: "Program pasife alınamadı. Tekrar dene." };

    revalidatePath("/dashboard");
    return { success: true };
  } catch {
    return { error: "Program pasife alınamadı. Tekrar dene." };
  }
}
