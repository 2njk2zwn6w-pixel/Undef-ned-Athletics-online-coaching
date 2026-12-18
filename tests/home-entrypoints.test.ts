import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

const read = (name: string) => readFileSync(new URL("../app/dashboard/v2/" + name, import.meta.url), "utf8");
const workspace = read("workspace.tsx");
const actions = read("home-actions.tsx");
const center = read("coach-command-center.tsx");
const styles = read("workspace.module.css");

test("the athlete and coach open existing destinations, with Sunday-only home Form Check for athletes", () => {
  assert.match(actions, /tab: "formcheck", label: "Form kontrolleri"[\s\S]*tab: "athletes", label: "Öğrenciler"[\s\S]*tab: "training", label: "Program hazırla"[\s\S]*tab: "messages", label: "Mesajlar"/);
  assert.match(actions, /tab: "training", label: "Antrenmanım"[\s\S]*tab: "nutrition", label: "Öğünlerim"[\s\S]*isSunday \? \[\{ tab: "formcheck", label: "Form Check Gönder"/);
  assert.match(workspace, /timeZone: "Europe\/Istanbul"[^\n]+=== "Sun"/);
  assert.match(actions, /onClick=\{\(\) => onSelect\(action\.tab\)\}/);
  assert.match(workspace, /onSelect=\{navigateFromHome\}/);
});

test("primary actions precede announcement, summary and promotional copy in DOM order", () => {
  const position = workspace.indexOf("<HomeActions");
  for (const component of ["<AnnouncementBoard", "<DailyMission", "<CoachCommandCenter", "Tanıtımı göster"]) {
    assert.ok(position > 0 && position < workspace.indexOf(component));
  }
  assert.match(workspace, /<details[^>]*><summary><strong>Koçluk alanı hakkında/);
  assert.match(workspace, /heading\.current\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(workspace, /<h1 ref=\{heading\} tabIndex=\{-1\}>/);
});

test("pending and unread labels use verified counts, and reported views refresh the header total", () => {
  assert.match(workspace, /pending=\{ready && !error \? stats\.pending : null\}/);
  assert.match(workspace, /unread=\{ready && !error \? stats\.unread : null\}/);
  assert.match(actions, /pending == null \? undefined : pending === 0 \? "Bekleyen yok" :/);
  assert.match(actions, /unread != null && unread > 0 \? `\$\{unread\} okunmamış`/);
  assert.ok(center.indexOf("Bekleyen Form Check") < center.indexOf("Koçluk özeti ve mesajlar"));
  assert.match(workspace, /onViewed=\{refresh\}/);
  assert.match(center, /onViewed\?\.\(\)/);
});

test("narrow home styles use flexible in-flow text; the four bottom-dock slots stay independent", () => {
  assert.match(styles, /\.homeActions\.athleteQuickNav\s*\{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(styles, /\.homeActions\.coachPrimaryActions button small \{\s*display: block;\s*position: static;/);
  assert.match(styles, /\.homeActions\.athleteQuickNav \.sundayAction\s*\{ grid-column: 1 \/ -1; min-height: 44px/);
  assert.match(styles, /\.bottomNav button:nth-child\(3\) \{grid-column:4;\}/);
  assert.match(styles, /\.bottomNav button:nth-child\(4\) \{grid-column:5;\}/);
  assert.match(workspace, /<CommandCore coach=\{coach\} unreadCount=\{stats\.unread \+ unreadAlerts\}/);
});
