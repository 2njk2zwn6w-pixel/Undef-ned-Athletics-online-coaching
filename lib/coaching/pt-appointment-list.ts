export const PT_PAGE_SIZE = 20;
export type PtList = "upcoming" | "history";
export type PtStatus = "pending" | "approved" | "rejected" | "cancelled" | "completed";
type PtCursor = { id: string; starts_at: string };
type PtTiming = { status: PtStatus; starts_at: string; ends_at: string };

export function ptListFilter(list: PtList, cutoff: string, cursor?: PtCursor) {
  const group = list === "upcoming"
    ? `and(status.eq.pending,starts_at.gt.${cutoff}),and(status.eq.approved,ends_at.gt.${cutoff})`
    : `status.in.(rejected,cancelled,completed),and(status.eq.pending,starts_at.lte.${cutoff}),and(status.eq.approved,ends_at.lte.${cutoff})`;
  if (!cursor) return group;
  const comparison = list === "upcoming" ? "gt" : "lt";
  // The filters are intersected so a cursor can never admit rows from the other list.
  return `and(or(${group}),or(starts_at.${comparison}.${cursor.starts_at},and(starts_at.eq.${cursor.starts_at},id.${comparison}.${cursor.id})))`;
}

export function mergePtPage<T extends PtCursor>(existing: T[], fetched: T[]) {
  const ids = new Set(existing.map(item => item.id));
  const page = fetched.slice(0, PT_PAGE_SIZE).filter(item => {
    if (ids.has(item.id)) return false;
    ids.add(item.id);
    return true;
  });
  return { rows: [...existing, ...page], hasMore: fetched.length > PT_PAGE_SIZE };
}

export function ptUpcomingTransition(appointment: PtTiming): number | null {
  const value = appointment.status === "pending" ? appointment.starts_at
    : appointment.status === "approved" ? appointment.ends_at : null;
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export function ptHistoryStatus(status: PtStatus) {
  switch (status) {
    case "rejected": return "Reddedildi";
    case "cancelled": return "İptal edildi";
    case "completed": return "Tamamlandı";
    case "approved": return "Onaylı · tarihi geçti";
    case "pending": return "Onay verilmeden tarihi geçti";
  }
}

export function ptIstanbulIso(value: string): string {
  const failure = "Türkiye saatine göre geçerli bir tarih ve saat seç.";
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error(failure);
  const time = new Date(`${value}:00+03:00`);
  if (!Number.isFinite(time.getTime()) ||
      new Date(time.getTime() + 3 * 3600000).toISOString().slice(0, 16) !== value) throw new Error(failure);
  return time.toISOString();
}
