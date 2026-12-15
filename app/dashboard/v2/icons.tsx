import type { SVGProps, ReactNode } from "react";
export type IconName = "home" | "people" | "training" | "nutrition" | "progress" | "profile" | "message" | "plus" | "check" | "refresh" | "logout" | "search" | "camera" | "moon" | "calendar" | "trophy" | "backpack" | "medal" | "swords" | "settings" | "bell" | "shopping-bag";
const paths: Record<IconName, ReactNode> = {
  home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>,
  people: <><circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v3"/></>,
  training: <><path d="M7 12h10M2 12h2m16 0h2"/><rect x="4" y="6" width="3" height="12" rx="1"/><rect x="17" y="6" width="3" height="12" rx="1"/></>,
  nutrition: <><path d="M7 3v6a3 3 0 0 1-6 0V3m3 0v18M19 21V3c-4 2-5 7-4 11h4"/></>,
  progress: <path d="M3 3v18h18M7 15l5-5 4 3 5-8"/>,
  profile: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
  message: <><path d="M21 11a9 9 0 0 1-9 9H3l2-5a9 9 0 1 1 16-4Z"/><path d="M8 10h8m-8 4h5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  refresh: <path d="M20 7a9 9 0 1 0 1 9M20 3v5h-5"/>,
  logout: <path d="M10 4H4v16h6m4-13 5 5-5 5m-4-5h9"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  camera: <><path d="M8 5 9.5 3h5L16 5h4a2 2 0 0 1 2 2v12H2V7a2 2 0 0 1 2-2Z"/><circle cx="12" cy="12" r="4"/></>,
  moon: <path d="M20.8 14a9 9 0 0 1-10.7-10.8A9 9 0 1 0 20.8 14Z"/>,
  trophy: <><path d="M7 4h10v7a5 5 0 0 1-10 0V4ZM7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4M12 16v5m-4 0h8"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18M8 15h1m6 0h1m-8 3h1"/></>,
  backpack: <><path d="M5 9V7a7 7 0 0 1 14 0v2M9 6V4a3 3 0 0 1 6 0v2"/><rect x="4" y="8" width="16" height="14" rx="3"/><path d="M4 16h16M9 12h6v4H9z"/></>,
  medal: <><circle cx="12" cy="15" r="5"/><path d="m8 2 4 8 4-8m-12 0 5 9m11-9-5 9m-5 4 2 2 3-4"/></>,
  swords: <><path d="m4 3 8 8m0-7 8 8M4 3l1 5 5 5M12 4l-1 5-6 6m-3 2 5 5m15-5-5 5M13 13l8-8-2-2-8 8"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9Z"/><path d="M10 21h4"/></>,
  "shopping-bag": <><path d="M4 8h16l-1 13H5L4 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M10 2h4l.6 2.3 1.7.8 2.1-1.1 2.8 2.8-1.1 2.1.8 1.7L23 11v4l-2.3.6-.8 1.7 1.1 2.1-2.8 2.8-2.1-1.1-1.7.8L14 23h-4l-.6-2.3-1.7-.8-2.1 1.1-2.8-2.8 1.1-2.1-.8-1.7L1 15v-4l2.3-.6.8-1.7L3 6.6l2.8-2.8 2.1 1.1 1.7-.8z"/></>,
};
export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
