"use client";

type Origin = "iron" | "void" | "crown";
type Props = { origin: Origin; armor: boolean; helmet: boolean; aura: boolean; weapon: boolean };

const tones = {
  iron: { edge: "#d9ae76", core: "#5a6a7a", dark: "#111722", glow: "#ffce91" },
  void: { edge: "#b59cff", core: "#554880", dark: "#100e24", glow: "#c9a9ff" },
  crown: { edge: "#ffdf8f", core: "#aa803e", dark: "#18101b", glow: "#ffe8ac" }
} as const;

/** Origin-specific silhouettes behind the anatomical base model. No gameplay/stat effects. */
export function WarriorV3Back({ origin, aura }: Pick<Props, "origin" | "aura">) {
  const t = tones[origin];
  return <g aria-hidden="true">
    {origin === "iron" && <g>
      <path d="M119 115L70 124L29 173L55 233L92 207L125 180L153 163ZM261 115L310 124L351 173L325 233L288 207L255 180L227 163Z" fill={t.dark} stroke={t.edge} strokeWidth="2.6"/>
      <path d="M61 133L29 101L49 164L27 192M319 133L351 101L331 164L353 192" stroke={t.core} strokeWidth="10" fill="none"/>
      <path d="M116 297L95 416L134 460L153 347 M264 297L285 416L246 460L227 347" fill={t.dark} stroke={t.core} strokeWidth="3"/>
    </g>}
    {origin === "void" && <g>
      <path d="M147 115Q78 142 41 246L23 382L107 333L140 243L185 170ZM233 115Q302 142 339 246L357 382L273 333L240 243L195 170Z" fill="#211a3c" stroke={t.edge} strokeOpacity=".66" strokeWidth="2.5"/>
      <path d="M119 145L64 192L96 192L47 272L103 239L63 336 M261 145L316 192L284 192L333 272L277 239L317 336" fill="none" stroke={t.glow} strokeOpacity=".44" strokeWidth="4"/>
      <path d="M75 366L47 436M306 366L335 436" stroke={t.edge} strokeWidth="2" strokeDasharray="8 10"/>
    </g>}
    {origin === "crown" && <g>
      <path d="M135 123Q88 133 54 189L28 434L137 359L186 196L241 359L350 434L326 189Q292 133 245 123Z" fill="#322216" stroke={t.edge} strokeWidth="3"/>
      <path d="M84 174L51 395L116 355 M296 174L329 395L264 355" fill="none" stroke={t.core} strokeWidth="16" opacity=".65"/>
      <path d="M190 52L162 17L190 31L218 17Z" fill={t.edge} opacity=".78"/>
      <path d="M79 159L40 132L69 178 M301 159L340 132L311 178" fill="none" stroke={t.glow} strokeWidth="3"/>
    </g>}
    {aura && <g fill="none" stroke={t.glow} strokeLinecap="round" opacity=".7">
      <path d="M49 413Q10 320 55 216Q70 162 57 96" strokeWidth="4"/>
      <path d="M331 413Q370 320 325 216Q310 162 323 96" strokeWidth="4"/>
      <path d="M89 76L99 56M289 76L279 56" strokeWidth="3"/>
    </g>}
  </g>;
}

/** Faction insignia, detailed equipment and mask layers rendered over the warrior. */
export function WarriorV3Front({ origin, armor, helmet, weapon }: Omit<Props, "aura">) {
  const t = tones[origin];
  return <g aria-hidden="true">
    {origin === "iron" && <g>
      <path d="M80 155L53 172L79 223L104 214L132 180L119 143Z M300 155L327 172L301 223L276 214L248 180L261 143Z" fill={t.dark} stroke={t.edge} strokeWidth="3"/>
      <path d="M64 179L90 192L115 158M316 179L290 192L265 158" fill="none" stroke={t.core} strokeWidth="9"/>
      <path d="M78 199L104 207M302 199L276 207" stroke={t.glow} strokeWidth="3"/>
      <path d="M145 237L165 218L186 232V276L163 284L143 269Z M235 237L215 218L194 232V276L217 284L237 269Z" fill={t.dark} stroke={t.edge} strokeWidth="2.6"/>
      <path d="M190 219V281M169 249H211" stroke={t.edge} strokeWidth="4"/>
      <path d="M148 312L172 327L160 388L129 395L124 346Z M232 312L208 327L220 388L251 395L256 346Z" fill={t.dark} stroke={t.core} strokeWidth="4"/>
    </g>}
    {origin === "void" && <g>
      <path d="M82 154L59 121L44 174L72 204L125 174L113 145Z M298 154L321 121L336 174L308 204L255 174L267 145Z" fill={t.dark} stroke={t.edge} strokeWidth="2.6"/>
      <path d="M70 184L110 167 M310 184L270 167" fill="none" stroke={t.glow} strokeWidth="3"/>
      <path d="M158 203L190 223L222 203L236 245L211 278H169L144 245Z" fill={t.dark} stroke={t.edge} strokeWidth="2.6"/>
      <path d="M155 234L177 245L190 235L203 245L225 234L204 267H176Z" fill={t.core} stroke={t.glow} strokeOpacity=".7" strokeWidth="1.5"/>
      <path d="M156 315L174 330L162 398L127 392L119 350Z M224 315L206 330L218 398L253 392L261 350Z" fill={t.dark} stroke={t.edge} strokeWidth="2.2"/>
      <path d="M166 331L148 371M214 331L232 371" stroke={t.glow} strokeWidth="3"/>
    </g>}
    {origin === "crown" && <g>
      <path d="M122 144L89 124L47 172L80 215L139 181Z M258 144L291 124L333 172L300 215L241 181Z" fill={t.dark} stroke={t.edge} strokeWidth="3.5"/>
      <path d="M70 171L95 154L123 168M310 171L285 154L257 168" stroke={t.core} strokeWidth="9" fill="none"/>
      <path d="M157 204L190 217L223 204L242 257L213 289H167L138 257Z" fill={t.dark} stroke={t.edge} strokeWidth="3"/>
      <path d="M153 232L170 219L190 235L210 219L227 232L220 254L190 276L160 254Z" fill={t.core} stroke={t.glow} strokeWidth="2"/>
      <path d="M172 240L172 232L183 237L190 227L197 237L208 232L208 240L190 251Z" fill={t.glow}/>
      <path d="M151 312L174 332L161 397L129 393L117 344Z M229 312L206 332L219 397L251 393L263 344Z" fill={t.dark} stroke={t.edge} strokeWidth="3"/>
      <path d="M140 354L159 366 M240 354L221 366" stroke={t.glow} strokeWidth="3"/>
    </g>}
    {armor && <g>
      <path d="M152 207L190 223L228 207L238 259L209 289H171L142 259Z" fill={t.core} fillOpacity=".36" stroke={t.glow} strokeWidth="2.8"/>
      <path d="M168 253L190 264L212 253" stroke={t.glow} strokeWidth="2" fill="none"/>
    </g>}
    {helmet && <g>
      <path d={origin === "crown" ? "M145 82L135 33L166 49L190 10L214 49L245 33L235 82Z" :
        origin === "void" ? "M146 89L118 43L156 57L190 13L224 57L262 43L234 89Z" :
        "M149 90L137 42L166 54L190 28L214 54L243 42L231 90Z"}
        fill={t.dark} stroke={t.glow} strokeWidth="3"/>
      <path d="M151 94L181 86L190 97L199 86L229 94L223 125L190 141L157 125Z" fill={t.dark} stroke={t.edge} strokeWidth="2.4"/>
      <path d="M162 109L179 112M201 112L218 109" stroke={t.glow} strokeWidth="4" strokeLinecap="round"/>
    </g>}
    {weapon && <g transform="translate(308 0)">
      {origin === "iron" ? <g><path d="M-3 330L10 128L20 35L30 128L26 330Z" fill={t.dark} stroke={t.edge} strokeWidth="3"/><path d="M-18 258H42" stroke={t.glow} strokeWidth="8"/></g>
        : origin === "void" ? <g><path d="M-8 325L13 105L42 38L28 144L12 330Z" fill={t.dark} stroke={t.glow} strokeWidth="3"/><path d="M-16 262L36 273" stroke={t.edge} strokeWidth="6"/></g>
        : <g><path d="M0 339L10 96L20 25L30 96L34 339Z" fill={t.dark} stroke={t.glow} strokeWidth="3"/><path d="M-17 250H49" stroke={t.edge} strokeWidth="9"/></g>}
    </g>}
  </g>;
}
