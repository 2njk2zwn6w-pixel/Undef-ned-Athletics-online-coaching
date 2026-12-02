"use client";

import { useId } from "react";
import { WarriorV3Back, WarriorV3Front } from "./warrior-v3-layers";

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
  const edgeId = "edge" + uid;
  const maskId = "mask" + uid;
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
        <linearGradient id={edgeId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={p.dark}/><stop offset=".28" stopColor={p.shade}/><stop offset=".46" stopColor={p.light}/><stop offset=".53" stopColor={p.shade}/><stop offset="1" stopColor={p.dark}/>
        </linearGradient>
        <linearGradient id={maskId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#080b10"/><stop offset=".4" stopColor={p.dark}/><stop offset=".8" stopColor={p.shade}/><stop offset="1" stopColor="#05070c"/>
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
      <g opacity=".7">
        <path d="M16 475L64 421L86 447L116 414 M365 475L324 421L291 453L265 427" fill="none" stroke={p.shade} strokeWidth="2"/>
        <path d="M36 453L80 432L96 455 M348 451L308 434L293 455" fill={p.dark} stroke={p.main} strokeOpacity=".5" strokeWidth="2"/>
        <path d="M28 128L45 114L63 126L51 146Z M323 93L337 77L354 93L340 112Z" fill={p.main} opacity=".32"/>
      </g>
      <ellipse cx="190" cy="452" rx="124" ry="19" fill="#000" opacity=".7"/>
      <ellipse cx="190" cy="227" rx="169" ry="225" fill={"url(#" + glowId + ")"}/>
      <path d="M190 29L225 58L190 87L155 58Z M190 368L215 397L190 426L165 397Z" fill="none" stroke={p.glow} strokeOpacity=".42" strokeWidth="1.5"/>
      <path d="M31 240H88 M292 240H349 M42 228L54 240L42 252 M338 228L326 240L338 252" fill="none" stroke={p.glow} strokeOpacity=".36" strokeWidth="1.5"/>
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
      <WarriorV3Back origin={origin} aura={hasAura}/>
      <g transform={"translate(190 0) scale(" + wide + " 1) translate(-190 0)"}>
        <path d="M130 130Q190 112 249 130L283 177L267 302L231 335H149L111 302L99 177Z"
          fill={p.dark} opacity=".55" stroke={p.glow} strokeOpacity=".16" strokeWidth="3"/>
        {/* Legs remain anatomically separated underneath the torso. */}
        <path d="M134 278 L183 284 L178 391 L158 447 L120 442 L116 366Z"
          fill={"url(#" + metalId + ")"} stroke={p.dark} strokeWidth="4"/>
        <path d="M197 284 L246 278 L264 366 L260 442 L222 447 L202 391Z"
          fill={"url(#" + metalId + ")"} stroke={p.dark} strokeWidth="4"/>
        <path d="M137 298L174 315L169 366L153 408L124 394L119 352Z M243 298L206 315L211 366L227 408L256 394L261 352Z"
          fill={"url(#" + edgeId + ")"} stroke={p.glow} strokeOpacity=".54" strokeWidth="2"/>
        <path d="M139 303L158 326L150 373 M241 303L222 326L230 373" fill="none" stroke={p.light} strokeOpacity=".72" strokeWidth="2"/>
        <path d="M143 399L160 408L151 425L127 423Z M237 399L220 408L229 425L253 423Z" fill={p.dark} stroke={p.glow} strokeOpacity=".5" strokeWidth="2"/>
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
        <path d="M89 197Q102 208 100 225L82 268 M291 197Q278 208 280 225L298 268" stroke={p.glow} strokeOpacity=".36" strokeWidth="3" fill="none"/>
        <path d="M73 239L101 246L94 282L68 282Z M279 246L307 239L312 282L286 282Z"
          fill={"url(#" + maskId + ")"} stroke={p.main} strokeWidth="2"/>
        <path d="M75 248L96 253 M284 253L305 248" stroke={p.glow} strokeOpacity=".6" strokeWidth="2"/>
        <path d="M135 142 Q190 128 245 142 L265 190 L244 272 L220 299 L161 299 L136 272 L115 190Z"
          fill={hasArmor ? "url(#" + metalId + ")" : "url(#" + skinId + ")"}
          stroke={hasArmor ? p.light : "#442d27"} strokeWidth="4"/>
        {/* Origin-specific starter combat harness remains visible even before loot is unlocked. */}
        <path d="M121 177L150 152L183 173L190 192L156 220L125 204Z M259 177L230 152L197 173L190 192L224 220L255 204Z"
          fill={"url(#" + edgeId + ")"} stroke={p.glow} strokeWidth={hasArmor ? 3.5 : 1.8} strokeOpacity=".84"/>
        <path d="M148 168L171 182L158 199L137 191Z M232 168L209 182L222 199L243 191Z"
          fill={p.dark} stroke={p.light} strokeOpacity=".52" strokeWidth="1.5"/>
        <path d="M157 219L188 207L190 264L162 271L146 239Z M223 219L192 207L190 264L218 271L234 239Z"
          fill={"url(#" + maskId + ")"} opacity=".94" stroke={p.main} strokeWidth="2"/>
        <path d="M169 225L185 220 M211 225L195 220 M163 247L184 255 M217 247L196 255"
          stroke={p.glow} strokeOpacity=".64" strokeWidth="2" fill="none"/>
        <path d="M179 182L190 172L201 182L201 201L190 210L179 201Z" fill={p.dark} stroke={p.glow} strokeWidth="2.3"/>
        {origin === "iron" ? <path d="M184 184H196V201H184Z M178 192H202" stroke={p.light} strokeWidth="2.5" fill="none"/> :
          origin === "void" ? <path d="M185 183L197 190L185 201L190 192L181 191Z" fill={p.glow}/> :
          <path d="M180 196L183 186L190 191L197 186L200 196L190 201Z" fill={p.glow}/>}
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
        <path d="M122 142L83 147L66 179L106 199L141 170Z M258 142L297 147L314 179L274 199L239 170Z"
          fill={p.dark} stroke={p.main} strokeWidth="4"/>
        <path d={origin === "iron" ? "M123 140L82 147L55 197L97 219L140 188Z" :
          origin === "void" ? "M122 143L84 113L59 197L102 213L142 183Z" :
          "M125 142L82 116L51 172L93 218L144 181Z"}
          fill={"url(#" + metalId + ")"} stroke={p.glow} strokeWidth={hasShoulder ? 5 : 2}/>
        <path d={origin === "iron" ? "M257 140L298 147L325 197L283 219L240 188Z" :
          origin === "void" ? "M258 143L296 113L321 197L278 213L238 183Z" :
          "M255 142L298 116L329 172L287 218L236 181Z"}
          fill={"url(#" + metalId + ")"} stroke={p.glow} strokeWidth={hasShoulder ? 5 : 2}/>
        <path d="M69 183L96 196L132 166 M311 183L284 196L248 166" fill="none" stroke={p.light} strokeOpacity=".7" strokeWidth="2"/>
        <path d="M77 194L103 206L92 218L67 208Z M303 194L277 206L288 218L313 208Z" fill={p.shade} stroke={p.glow} strokeOpacity=".62" strokeWidth="2"/>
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
        <path d="M154 93L162 86L182 91L183 98 M226 93L218 86L198 91L197 98" fill="none" stroke="#292020" strokeWidth="3" strokeLinecap="round"/>
        <path d="M156 104L181 107L174 113L161 112Z M224 104L199 107L206 113L219 112Z" fill={p.dark} stroke={p.glow} strokeWidth="1.5"/>
        <path d="M163 108L175 109 M205 109L217 108" stroke={p.glow} strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M188 111L183 126L193 128" fill="none" stroke="#422b24" strokeWidth="2.4"/>
        <path d="M175 133L185 138H195L205 133L201 141L190 145L179 141Z" fill="#3b2925" opacity=".86"/>
        <path d="M181 131Q190 134 199 131" fill="none" stroke={p.glow} strokeOpacity=".45" strokeWidth="1.5"/>
        <path d="M157 121L167 135L176 142 M223 121L213 135L204 142" fill="none" stroke="#392720" strokeOpacity=".55" strokeWidth="2"/>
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
      <WarriorV3Front origin={origin} armor={hasArmor} helmet={hasHead} weapon={hasWeapon}/>
      {/* Equipment-specific engraved marks and silhouettes distinguish actual loot, not just occupied slots. */}
      <g aria-hidden="true" pointerEvents="none">
        {equipped.chest === "king_chest" && <g fill="none" stroke="#ffe0a2" strokeWidth="3"><path d="M158 218L190 238L222 218M165 256L190 277L215 256"/><path d="M190 211V284"/></g>}
        {equipped.chest === "void_chest" && <g fill="none" stroke="#b69bff" strokeWidth="3"><path d="M161 222L190 252L219 222M171 265L190 249L209 265"/><circle cx="190" cy="242" r="11"/></g>}
        {equipped.chest === "reign_chest" && <g fill="none" stroke="#ffb977" strokeWidth="4"><path d="M165 217L190 245L215 217M190 245V281"/></g>}
        {equipped.head === "king_crown" && <g fill="#f6d58c" stroke="#ffe5b1" strokeWidth="2"><path d="M149 57L139 17L168 37L190 4L212 37L241 17L231 57Z"/><path d="M178 48L190 29L202 48L190 58Z"/></g>}
        {equipped.shoulder === "guard_shoulders" && <g fill="#31323b" stroke="#d9be85" strokeWidth="3"><path d="M62 155L32 121L42 188L81 221L115 190Z"/><path d="M318 155L348 121L338 188L299 221L265 190Z"/></g>}
        {equipped.hand === "titan_hands" && <g fill="#6d5e63" stroke="#ead398" strokeWidth="3"><path d="M53 289L102 294L103 335L64 339Z M278 294L327 289L316 339L277 335Z"/></g>}
        {equipped.boot === "void_boots" && <g fill="none" stroke="#ad8cff" strokeWidth="4"><path d="M104 441L128 457L167 455 M276 441L252 457L213 455"/></g>}
        {equipped.leg === "titan_legs" && <g fill="none" stroke="#d4b47b" strokeWidth="4"><path d="M125 334L163 351L145 396M255 334L217 351L235 396"/></g>}
        {equipped.aura === "king_aura" && <g fill="none" stroke="#ffe09a" strokeWidth="3" opacity=".85"><circle cx="190" cy="230" r="163" strokeDasharray="18 10"/><path d="M190 31L201 52L190 73L179 52Z"/></g>}
        {equipped.aura === "guard_aura" && <g fill="none" stroke="#e4b87e" strokeWidth="3" opacity=".75"><path d="M55 93L94 60L82 114M325 93L286 60L298 114M65 388L92 429L112 393M315 388L288 429L268 393"/></g>}
        {hasWeapon && <g transform="translate(315 0)">
          {equipped.weapon === "shadow_edge" || equipped.weapon === "guard_weapon" ? <path d="M-20 285L-8 135L28 88L15 161L9 290Z" fill="#272335" stroke="#c7a1ff" strokeWidth="3"/> :
           equipped.weapon === "reign_weapon" ? <g><path d="M-1 309L4 115L15 20L26 115L31 309Z" fill="#463029" stroke="#ffdf8a" strokeWidth="4"/><path d="M-26 255H56" stroke="#ffe2a3" strokeWidth="9"/></g> :
           equipped.weapon === "discipline_blade" ? <g><path d="M-4 299L7 84L15 33L23 84L34 299Z" fill="#2c333a" stroke="#d6bd8b" strokeWidth="4"/><path d="M-26 238H55" stroke="#ffd38b" strokeWidth="7"/></g> : null}
        </g>}
      </g>
      <g opacity=".8">
        <path d="M84 474H296" stroke={p.glow} strokeWidth="1" strokeOpacity=".42"/>
        <path d="M111 476H269" stroke={p.light} strokeWidth="2" strokeOpacity=".22"/>
      </g>
      {hasTitle && <g>
        <path d="M78 474H302L286 496H94Z" fill={p.dark} stroke={p.glow} strokeWidth="2"/>
        <text x="190" y="489" textAnchor="middle" fill={p.light} fontSize="11" fontWeight="800" letterSpacing="2">UNDEFEAT CHAMPION</text>
      </g>}
    </svg>
  );
}
