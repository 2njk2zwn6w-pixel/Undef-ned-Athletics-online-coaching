"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon, type IconName } from "./icons";
import styles from "./command-core.module.css";

export type CommandTab = "overview" | "athletes" | "nutrition" | "game" | "progress" | "profile" | "notifications" | "coaching" | "appointments";
export type GameDestination = "character" | "inventory" | "achievements" | "boss";

type Action = { label: string; icon: IconName; tab: CommandTab; destination?: GameDestination };
const athleteActions: Action[] = [
  { label: "Karakter", icon: "profile", tab: "game", destination: "character" },
  { label: "Envanter", icon: "backpack", tab: "game", destination: "inventory" },
  { label: "Başarımlar", icon: "medal", tab: "game", destination: "achievements" },
  { label: "Boss Arena", icon: "swords", tab: "game", destination: "boss" },
  { label: "Gelişim", icon: "progress", tab: "progress" },
  { label: "Ayarlar", icon: "settings", tab: "profile" },
];
const coachActions: Action[] = [
  { label: "Sporcular", icon: "people", tab: "athletes" },
  { label: "Beslenme", icon: "nutrition", tab: "nutrition" },
  { label: "Gelişim", icon: "progress", tab: "progress" },
  { label: "Arena", icon: "swords", tab: "game", destination: "boss" },
  { label: "Ayarlar", icon: "settings", tab: "profile" },
  { label: "PT Randevuları", icon: "calendar", tab: "appointments" },
];

export function CommandCore({
  unreadCount,
  coach,
  onSelect,
}: {
  unreadCount: number;
  coach: boolean;
  onSelect: (tab: CommandTab, destination?: GameDestination) => void;
}) {
  const [open, setOpen] = useState(false);
  const core = useRef<HTMLButtonElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const firstItem = useRef<HTMLButtonElement>(null);
  const count = Math.max(0, unreadCount);
  const actions = coach ? coachActions : athleteActions;

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => firstItem.current?.focus());
    function handleKeydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        window.requestAnimationFrame(() => core.current?.focus());
      }
      if (event.key !== "Tab") return;
      const buttons = Array.from(host.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled]):not([tabindex="-1"])') ?? []);
      if (!buttons.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKeydown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeydown);
    };
  }, [open]);

  function choose(tab: CommandTab, destination?: GameDestination) {
    setOpen(false);
    onSelect(tab, destination);
  }

  return <div ref={host} className={[styles.host, open ? styles.expanded : ""].join(" ")}
    role={open ? "dialog" : undefined} aria-modal={open ? true : undefined}
    aria-label={open ? "UA Command Core dairesel hızlı menü" : undefined}>
    {open && <button className={styles.backdrop} type="button" tabIndex={-1}
      onClick={() => { setOpen(false); core.current?.focus(); }} aria-label="UA menüsünü kapat" />}
    {open && <div className={styles.header}>
      <span className={styles.eyebrow}>UNDEFINED ATHLETICS</span>
      <strong>COMMAND CORE</strong>
      <span className={styles.hint}>Rotanı seç. Kontrol sende.</span>
    </div>}
    {open && <nav id="ua-command-wheel" className={styles.wheel} aria-label="Dairesel hızlı erişim">
      <div aria-hidden="true" className={styles.outerRing} />
      <div aria-hidden="true" className={styles.innerRing} />
      {actions.map((action, index) =>
        <button key={action.label} ref={index === 0 ? firstItem : undefined} type="button"
          className={styles.action}
          style={{ "--angle": String(index * 60) + "deg", "--order": index } as CSSProperties}
          onClick={() => choose(action.tab, action.destination)}>
          <span className={styles.actionIcon}><Icon name={action.icon} width={23} height={23}/></span>
          <span className={styles.actionLabel}>{action.label}</span>
        </button>)}
    </nav>}
    {open && <div className={styles.shortcuts} aria-label="Diğer hızlı bağlantılar">
      <button type="button" className={styles.notifications} onClick={() => choose("appointments")}>
        <Icon name="calendar" width={17} height={17}/>
        PT Randevuları
      </button>
      <button type="button" className={styles.notifications}
        onClick={() => choose(coach ? "overview" : "coaching")}>
        <Icon name={coach ? "home" : "training"} width={17} height={17}/>
        {coach ? "Koç ana ekranı" : "Uzaktan Eğitim"}
      </button>
      <button type="button" className={styles.notifications}
        onClick={() => choose("notifications")} aria-label="Bildirim merkezine git">
        <Icon name="calendar" width={17} height={17}/>
        Bildirimler{count ? " · " + (count > 99 ? "99+" : count) : ""}
      </button>
    </div>}
    <button ref={core} type="button"
      className={[styles.core, count > 0 ? styles.hasUnread : ""].join(" ")}
      aria-expanded={open} aria-controls="ua-command-wheel"
      aria-label={open ? "UA dairesel menüyü kapat" : "Tüm sayfalar: UA dairesel menüyü aç" +
        (count ? ", " + count + " okunmamış bildirim veya mesaj" : "")}
      onClick={() => setOpen(v => !v)}>
      <span className={styles.coreGlow} aria-hidden="true"/>
      <span className={styles.monogram} aria-hidden="true">U<span>A</span></span>
      <span className={styles.coreCaption} aria-hidden="true">{open ? "KAPAT" : "CORE"}</span>
      {count > 0 && <span className={styles.unreadCount} aria-hidden="true">{count > 99 ? "99+" : count}</span>}
    </button>
  </div>;
}
