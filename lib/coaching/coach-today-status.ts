export type CoachTodayLoadPhase = "idle" | "loading" | "ready" | "error";
export type ScopedCoachTodayLoad = { scope: string; status: Exclude<CoachTodayLoadPhase, "idle"> } | null;

export function coachTodayLoadScope(date: string, idsKey: string) {
  return date + ":" + idsKey;
}

export function coachTodayLoadPhase(load: ScopedCoachTodayLoad, scope: string): CoachTodayLoadPhase {
  return load?.scope === scope ? load.status : "idle";
}

export function coachTodaySummary(phase: CoachTodayLoadPhase, closed: number, total: number) {
  if (!total) return "Aktif öğrenci yok";
  if (phase === "ready") return `${closed}/${total} gün sonu bildirildi`;
  if (phase === "error") return "Kayıtlar yüklenemedi";
  if (phase === "loading") return "Yükleniyor…";
  return "Kayıtlar henüz yüklenmedi";
}
