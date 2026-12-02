"use client";

import { useId } from "react";

type Origin = "iron" | "void" | "crown";
type AvatarProps = {
  origin: Origin;
  skin: string;
  hair: string;
  build: string;
  equipped: Record<string, string>;
};

const palette = {
  iron: { main: "#89939e", light: "#d9e0e5", shade: "#323b48", glow: "#f3b972", dark: "#171d26" },
  void: { main: "#6f658d", light: "#c5b2fd", shade: "#302d50", glow: "#a98aff", dark: "#131125" },
  crown: { main: "#bb9753", light: "#ffe3a0", shade: "#584022", glow: "#ffd078", dark: "#1c1921" },
} as const;

const skinColors: Record<string, string> = {
  light: "#dcae91", bronze: "#a66d4e", deep: "#684432",
};
const hairColors: Record<string, string> = {
  short: "#17191e", fade: "#242126", long: "#272126", shaved: "#332923",
};

export function WarriorAvatar({ origin, skin, hair, build, equipped }: AvatarProps) {
  const uid = useId().replace(/:/g, "");
  const metalId = "metal" + uid;
  const skinId = "skin" + uid;
  const glowId = "glow" + uid;
  const auraId = "aura" + uid;
  const p = palette[origin];
  const wide = build === "power" ? 1.14 : build === "lean" ? 0.9 : 1;
  const equippedSlot = (slot: string) => Boolean(equipped[slot]);
  const hasArmor = equippedSlot("chest");
  const hasHead = equippedSlot("head");
  const hasShoulder = equippedSlot("shoulder");
  const hasHand = equippedSlot("hand");
  const hasLeg = equippedSlot("leg");
  const hasBoot = equippedSlot("boot");
  const hasWeapon = equippedSlot("weapon");
  const hasAura = equippedSlot("aura");
  const hasTitle = equippedSlot("title");
  const skinBase = skinColors[skin] ?? skinColors.bronze;
  const hairBase = hairColors[hair] ?? hairColors.short;
  const textOrigin = origin === "iron" ? "IRON DISCIPLE" : origin === "void" ? "VOID RUNNER" : "CROWNED ASCENDANT";

  return (
    <svg viewBox="0 0 380 500" width="100%" height="100%" role="img"
      aria-label={textOrigin + " savaşçısı, " + build + " vücut, " + Object.values(equipped).filter(Boolean).length + " ekipman"}
      xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={metalId} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor={p.light}/><stop offset=".34" stopColor={p.main}/>
          <stop offset=".69" stopColor={p.shade}/><stop offset="1" stopColor={p.dark}/>
        </linearGradient>
        <linearGradient id={skinId} x1="0" x2="1">
          <stop stopColor="#39291f"/><stop offset=".42" stopColor={skinBase}/>
          <stop offset="1" stopColor="#402c25"/>
        </linearGradient>
        <radialGradient id={glowId}>
          <stop stopColor={p.glow} stopOpacity=".4"/>
          <stop offset="1" stopColor={p.glow} stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={auraId} x1="0" y1="1" x2="0" y2="0">
          <stop stopColor={p.glow} stopOpacity="0"/>
          <stop offset=".5" stopColor={p.glow} stopOpacity=".45"/>
          <stop offset="1" stopColor={p.glow} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <ellipse cx="190" cy="452" rx="124" ry="19" fill="#000" opacity=".6"/>
      <ellipse cx="190" cy="227" rx="169" ry="225" fill={"url(#" + glowId + ")"}/>
      <circle cx="190" cy="226" r="153" fill="none" stroke={p.glow} strokeWidth="1" opacity=".22"/>
      <circle cx="190" cy="226" r="132" fill="none" stroke={p.glow} strokeDasharray="2 13" strokeWidth="2" opacity=".38"/>
      {hasAura && <g fill="none" stroke={p.glow} strokeWidth="5" opacity=".7">
        <path d="M95 432 Q18 300 95 121 Q112 77 115 36"/>
        <path d="M278 434 Q362 288 279 121 Q260 76 267 30"/>
        <path d="M83 370 Q60 300 91 238 M292 360 Q321 275 294 210" strokeWidth="2"/>
      </g>}
      {origin === "void" && <path d="M160 158 Q70 165 55 330 L105 395 L142 302 L190 244 L238 302 L275 395 L325 330 Q310 165 220 158Z"
        fill="#211c3a" stroke={p.glow} strokeOpacity=".5" strokeWidth="3"/>}
      {origin === "crown" && <path d="M153 151 Q101 155 76 353 L120 403 L185 283 L255 402 L302 350 Q280 154 224 151Z"
        fill="#3d2d22" stroke={p.glow} strokeOpacity=".55" strokeWidth="3"/>}
      <g transform={"translate(190 0) scale(" + wide + " 1) translate(-190 0)"}>
        {/* Legs remain anatomically separated underneath the torso. */}
        <path d="M134 278 L183 284 L178 391 L158 447 L120 442 L116 366Z"
          fill={"url(#" + metalId + ")"} stroke={p.dark} strokeWidth="4"/>
        <path d="M197 284 L246 278 L264 366 L260 442 L222 447 L202 391Z"
          fill={"url(#" + metalId + ")"} stroke={p.dark} strokeWidth="4"/>
        <path d="M139 298 L166 315 L153 384 M240 298 L213 315 L227 384" stroke={p.light} strokeOpacity=".5" strokeWidth="3" fill="none"/>
        {hasLeg && <g fill={p.main} stroke={p.glow} strokeWidth="3">
          <path d="M126 325 L171 331 L170 379 L151 399 L119 379Z"/>
          <path d="M254 325 L209 331 L210 379 L229 399 L261 379Z"/>
        </g>}
        <path d="M117 421 L157 425 L167 459 L144 466 L103 458Z M223 425 L263 421 L277 458 L236 466 L213 459Z"
          fill={hasBoot ? p.main : "#20232d"} stroke={hasBoot ? p.glow : p.shade} strokeWidth="3"/>
        {hasBoot && <g fill="none" stroke={p.light} strokeWidth="3"><path d="M117 438H157 M223 438H263"/></g>}
        {/* Skin and arms. */}
        <path d="M134 155 Q94 151 79 204 L68 290 L94 308 L127 229 L143 200Z"
          fill={"url(#" + skinId + ")"} stroke="#30251f" strokeWidth="3"/>
        <path d="M246 155 Q286 151 301 204 L312 290 L286 308 L253 229 L237 200Z"
          fill={"url(#" + skinId + ")"} stroke="#30251f" strokeWidth="3"/>
        <path d="M88 205 L76 278 M292 205 L304 278" stroke="#f0bc8b" strokeOpacity=".4" strokeWidth="5"/>
        <path d="M135 142 Q190 128 245 142 L265 190 L244 272 L220 299 L161 299 L136 272 L115 190Z"
          fill={hasArmor ? "url(#" + metalId + ")" : "url(#" + skinId + ")"}
          stroke={hasArmor ? p.light : "#442d27"} strokeWidth="4"/>
        {hasArmor ? <g fill="none" stroke={p.glow} strokeWidth="3">
          <path d="M128 176 L189 199 L252 176 M189 199V270 M152 240L188 257L227 240"/>
          <path d="M154 157L189 175L226 157" strokeWidth="5"/>
          <path d="M165 213L178 226L164 237 M215 213L202 226L216 237"/>
        </g> : <g fill="none" stroke="#3b271f" strokeOpacity=".55" strokeWidth="3">
          <path d="M145 185Q165 203 186 185 M194 185Q218 203 237 185"/>
          <path d="M190 194V265 M159 234L181 244 M221 234L200 244"/>
        </g>}
        <path d="M149 279 L231 279 L225 309 L154 309Z" fill={p.dark} stroke={p.glow} strokeWidth="3"/>
        <path d="M175 278H205V310H175Z" fill={p.main} stroke={p.light} strokeWidth="2"/>
        {/* Shoulder plates vary by origin and are strengthened when equipped. */}
        <path d={origin === "iron" ? "M123 140L82 147L55 197L97 219L140 188Z" :
          origin === "void" ? "M122 143L84 113L59 197L102 213L142 183Z" :
          "M125 142L82 116L51 172L93 218L144 181Z"}
          fill={"url(#" + metalId + ")"} stroke={p.glow} strokeWidth={hasShoulder ? 5 : 2}/>
        <path d={origin === "iron" ? "M257 140L298 147L325 197L283 219L240 188Z" :
          origin === "void" ? "M258 143L296 113L321 197L278 213L238 183Z" :
          "M255 142L298 116L329 172L287 218L236 181Z"}
          fill={"url(#" + metalId + ")"} stroke={p.glow} strokeWidth={hasShoulder ? 5 : 2}/>
        {hasShoulder && <g stroke={p.light} strokeWidth="3" fill="none">
          <path d="M71 176L107 184L126 156 M309 176L273 184L254 156"/>
        </g>}
        <path d="M65 273 L102 281 L99 315 L73 327 L56 305Z M278 281 L315 273 L324 305 L307 327 L281 315Z"
          fill={hasHand ? p.main : skinBase} stroke={hasHand ? p.glow : "#402e25"} strokeWidth="3"/>
        {hasHand && <path d="M68 298L96 306 M285 306L312 298" stroke={p.light} strokeWidth="3"/>}
        {/* Neck and face in front of armor. */}
        <path d="M173 116H207L210 153L190 167L170 153Z" fill={"url(#" + skinId + ")"}/>
        <path d="M153 69 Q190 46 227 69 L233 113 Q229 143 190 151 Q151 143 147 113Z"
          fill={"url(#" + skinId + ")"} stroke="#4a3427" strokeWidth="3"/>
        <path d="M159 103 L180 108 M200 108 L221 103" fill="none" stroke={p.glow} strokeWidth="4" strokeLinecap="round"/>
        <path d="M183 131Q190 135 197 131" fill="none" stroke="#452a23" strokeWidth="2"/>
        {hair !== "shaved" && <path d={hair === "long" ?
          "M147 99Q137 30 190 34Q248 33 233 99L239 158L221 141L220 73Q188 60 158 78L159 141L141 158Z" :
          hair === "fade" ? "M148 84Q151 40 191 42Q232 43 233 82L221 71Q186 64 161 80Z" :
          "M145 88Q144 48 172 40L185 47L205 33L227 47L237 87L222 71L191 76L160 73Z"}
          fill={hairBase} stroke={p.shade} strokeWidth="2"/>}
        {hasHead && <g>
          <path d={origin === "crown" ? "M147 76L137 37L167 52L190 17L214 52L244 37L234 76Z" :
            origin === "void" ? "M147 86L123 35L159 51L190 19L222 51L258 35L233 86Z" :
            "M151 81L139 39L170 53L190 24L210 53L241 39L229 81Z"}
            fill={"url(#" + metalId + ")"} stroke={p.glow} strokeWidth="4"/>
          <path d="M151 88L178 83L190 91L202 83L229 88L224 117L190 135L156 117Z"
            fill={p.dark} opacity=".9" stroke={p.glow} strokeWidth="2"/>
          <path d="M163 105L180 108M200 108L217 105" stroke={p.glow} strokeWidth="5"/>
        </g>}
      </g>
      {hasWeapon && <g transform="translate(295 0)">
        {origin === "void" ? <g><path d="M0 322L42 99L51 40L20 99L-3 324Z" fill={p.main} stroke={p.glow} strokeWidth="3"/><path d="M-23 284L25 293" stroke={p.light} strokeWidth="7"/></g>
          : origin === "crown" ? <g><path d="M7 349L10 68L20 29L30 68L31 349Z" fill={p.main} stroke={p.glow} strokeWidth="3"/><path d="M-17 248L48 248" stroke={p.light} strokeWidth="8"/></g>
          : <g><path d="M9 354L14 97L20 38L26 97L31 354Z" fill={p.main} stroke={p.glow} strokeWidth="3"/><path d="M-12 264L51 264" stroke={p.light} strokeWidth="8"/></g>}
      </g>}
      {hasTitle && <g>
        <path d="M78 474H302L286 496H94Z" fill={p.dark} stroke={p.glow} strokeWidth="2"/>
        <text x="190" y="489" textAnchor="middle" fill={p.light} fontSize="11" fontWeight="800" letterSpacing="2">UNDEFEAT CHAMPION</text>
      </g>}
    </svg>
  );
}
