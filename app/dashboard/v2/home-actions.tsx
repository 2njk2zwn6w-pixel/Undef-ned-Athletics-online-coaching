"use client";

import { Icon, type IconName } from "./icons";
import styles from "./workspace.module.css";

type HomeDestination = "athletes" | "training" | "nutrition" | "formcheck" | "messages" | "progress";
type Action = { tab: HomeDestination; label: string; icon: IconName; hint?: string; tone?: "priority" };
export function HomeActions({ coach, isSunday, pending, unread, onSelect }: {
  coach: boolean;
  isSunday: boolean;
  pending: number | null;
  unread: number | null;
  onSelect: (tab: HomeDestination) => void;
}) {
  const actions: Action[] = coach ? [
    { tab: "formcheck", label: "Form kontrolleri", icon: "camera", tone: "priority", hint: pending == null ? undefined : pending === 0 ? "Bekleyen yok" : `${pending} bekliyor` },
    { tab: "athletes", label: "Öğrenciler", icon: "people" },
    { tab: "training", label: "Program hazırla", icon: "training" },
    { tab: "messages", label: "Mesajlar", icon: "message", hint: unread != null && unread > 0 ? `${unread} okunmamış` : undefined },
  ] : [
    { tab: "training", label: "Antrenmanım", icon: "training" },
    { tab: "nutrition", label: "Öğünlerim", icon: "nutrition" },
    ...(isSunday ? [{ tab: "formcheck", label: "Form Check Gönder", icon: "camera", tone: "priority" } as const] : []),
  ];

  return <nav className={`${styles.homeActions} ${coach ? styles.coachPrimaryActions : styles.athleteQuickNav}`} aria-label={coach ? "Koç hızlı erişim" : "Bugünkü hızlı işlemler"}>
    {actions.map(action => <button type="button" key={action.tab} onClick={() => onSelect(action.tab)} data-priority={action.tone} className={action.tone === "priority" && !coach ? styles.sundayAction : undefined}>
      <Icon name={action.icon} width={21} height={21}/>
      <span>{action.label}{action.hint && <small>{action.hint}</small>}</span>
    </button>)}
    {!coach && <button type="button" className={styles.homeProgressLink} onClick={() => onSelect("progress")}><Icon name="progress" width={17} height={17}/><span>Gelişimim</span></button>}
  </nav>;
}
