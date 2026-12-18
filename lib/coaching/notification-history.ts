export const NOTIFICATION_PAGE_SIZE = 20;

type NotificationKey = { id: string; created_at: string };
export type NotificationHistory<T extends NotificationKey> = {
  rows: T[];
  hasMore: boolean;
  olderLoaded: boolean;
};

export type NotificationDestination = "messages" | "training" | "nutrition" | "progress" | "game" | "athletes" | "coaching";

export function notificationDestination(value: string | null, isCoach: boolean): NotificationDestination | null {
  switch (value) {
    case "billing": return isCoach ? "athletes" : "progress";
    case "athletes": return isCoach ? value : null;
    case "messages": case "training": case "nutrition": case "progress": case "game": case "coaching": return value;
    default: return null;
  }
}

export function emptyNotificationHistory<T extends NotificationKey>(): NotificationHistory<T> {
  return { rows: [], hasMore: false, olderLoaded: false };
}

export function updateLatestNotificationPage<T extends NotificationKey>(
  current: NotificationHistory<T>, fetched: T[],
): NotificationHistory<T> {
  const latest = fetched.slice(0, NOTIFICATION_PAGE_SIZE);
  const ids = new Set(latest.map(row => row.id));
  // If more than a page arrived while away, reload the first page instead of showing a gap as continuous history.
  if (!current.olderLoaded || !current.rows.some(row => ids.has(row.id))) {
    return { rows: latest, hasMore: fetched.length > NOTIFICATION_PAGE_SIZE, olderLoaded: false };
  }
  return { ...current, rows: [...latest, ...current.rows.filter(row => !ids.has(row.id))] };
}

export function appendNotificationHistoryPage<T extends NotificationKey>(
  current: NotificationHistory<T>, cursor: NotificationKey, fetched: T[],
): NotificationHistory<T> {
  const last = current.rows[current.rows.length - 1];
  if (last?.id !== cursor.id || last.created_at !== cursor.created_at) return current;
  const existing = new Set(current.rows.map(row => row.id));
  return {
    rows: [...current.rows, ...fetched.slice(0, NOTIFICATION_PAGE_SIZE).filter(row => !existing.has(row.id))],
    hasMore: fetched.length > NOTIFICATION_PAGE_SIZE,
    olderLoaded: true,
  };
}
