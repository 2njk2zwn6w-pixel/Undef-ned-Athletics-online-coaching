"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type BossCode = "obsidian" | "iron" | "void" | "titan" | "king";
const themes: Record<BossCode,{glow:string;edge:string;core:string;weapon:string;label:string}> = {
 obsidian:{glow:"#69bbdc",edge:"#b1bed1",core:"#77d7fa",weapon:"shield",label:"Obsidyen Muhafız"},
 iron:{glow:"#ef773c",edge:"#c2c4ce",core:"#ffbd5c",weapon:"hammer",label:"Demir Hükümdar"},
 void:{glow:"#a879fa",edge:"#a58ad1",core:"#d0a5ff",weapon:"spear",label:"Boşluk Avcısı"},
 titan:{glow:"#edb56e",edge:"#d9bf86",core:"#f3d190",weapon:"axe",label:"Disiplin Titanı"},
 king:{glow:"#f6cf69",edge:"#e4bd69",core:"#ffe2a0",weapon:"scepter",label:"Undefined Kralı"},
};
function safeCode(value:string):BossCode { return Object.prototype.hasOwnProperty.call(themes,value)?value as BossCode:"obsidian"; }
export function BossArt({code,health}:{code:string;health:number}){
 const key=safeCode(code), t=themes[key];
 const damaged=health<=75,critical=health<=25;
 return <svg viewBox="0 0 440 350" role="img" aria-label={t.label+" · özgün arena zırhlı boss çizimi"} style={{width:"100%",maxHeight:355,filter:"drop-shadow(0 12px 25px #0009)"}}>
  <defs>
   <radialGradient id="boss-aura"><stop stopColor={t.glow} stopOpacity=".32"/><stop offset=".64" stopColor={t.glow} stopOpacity=".08"/><stop offset="1" stopColor="#080b12" stopOpacity="0"/></radialGradient>
   <linearGradient id="boss-plate" x1="0" x2=".85" y1="0" y2="1"><stop stopColor="#555b67"/><stop offset=".46" stopColor="#242a35"/><stop offset="1" stopColor="#0b0f18"/></linearGradient>
   <linearGradient id="boss-gold" x1="0" x2="1" y1="0" y2="1"><stop stopColor={t.edge}/><stop offset=".48" stopColor="#806849"/><stop offset="1" stopColor={t.edge}/></linearGradient>
  </defs>
  <ellipse cx="220" cy="171" rx="184" ry="168" fill="url(#boss-aura)"/>
  <ellipse cx="220" cy="298" rx="154" ry="19" fill={t.glow} opacity=".14"/>
  <g fill="none" stroke={t.glow} strokeWidth="1" opacity=".35"><path d="M64 262Q33 150 99 61M376 262Q407 150 341 61"/><ellipse cx="220" cy="165" rx="169" ry="142" strokeDasharray="4 13"/></g>
  {key==="void"&&<g stroke={t.core} fill="none" opacity=".7"><ellipse cx="220" cy="155" rx="102" ry="33" transform="rotate(-19 220 155)"/><ellipse cx="220" cy="155" rx="102" ry="33" transform="rotate(19 220 155)"/></g>}
  <path d="M175 155L115 181 82 306 165 291 220 338 275 291 358 306 325 181 265 155Z" fill="#0b101a" stroke={t.edge} strokeWidth="2" opacity=".85"/>
  <path d="M174 128 138 154 111 226 141 243 172 199 174 328H266L268 199 299 243 329 226 302 154 266 128Z" fill="url(#boss-plate)" stroke={t.edge} strokeWidth="3"/>
  <path d="M175 215 153 343 190 343 219 271 248 343 286 343 267 215" fill="url(#boss-plate)" stroke={t.edge} strokeWidth="3"/>
  <path d="M166 148 220 180 274 148 258 265 220 306 182 265Z" fill="#0b101a" stroke={t.edge} strokeWidth="3"/>
  <path d="M164 166 220 205 276 166M181 249 220 273 259 249" fill="none" stroke="url(#boss-gold)" strokeWidth="5"/>
  <path d="M119 155 79 173 54 239 96 253 145 219 174 156Z" fill="url(#boss-plate)" stroke={t.edge} strokeWidth="3"/>
  <path d="M321 155 361 173 386 239 344 253 295 219 266 156Z" fill="url(#boss-plate)" stroke={t.edge} strokeWidth="3"/>
  <path d="M146 130Q220 77 294 130L275 177 247 192H193L165 177Z" fill="url(#boss-plate)" stroke={t.edge} strokeWidth="3"/>
  {key==="king"?<path d="m146 126-18-76 49 22 43-58 43 58 49-22-18 76-74-18Z" fill="#22202a" stroke={t.edge} strokeWidth="5"/>:
   key==="titan"?<path d="M149 127 92 71 115 144 157 166M291 127 348 71 325 144 283 166" fill="#181c23" stroke={t.edge} strokeWidth="5"/>:
   key==="void"?<path d="M150 131 92 43 174 91 220 33 266 91 348 43 290 131" fill="#151324" stroke={t.glow} strokeWidth="4"/>:
   key==="iron"?<path d="m154 125-13-52 48 22 31-48 31 48 48-22-13 52" fill="#252931" stroke={t.edge} strokeWidth="5"/>:
   <path d="m150 126-29-64 53 37 46-58 46 58 53-37-29 64" fill="#151b26" stroke={t.edge} strokeWidth="4"/>}
  <path d="m185 142 24 9-24 8m70-17-24 9 24 8" fill="none" stroke={t.core} strokeWidth={critical?9:6} strokeLinecap="round"/>
  <path d="m220 168-12 14h24l-12-14" stroke={t.edge} strokeWidth="3" fill="#080c12"/>
  <path d="m220 205 12 16-12 19-12-19Z" fill={t.glow} stroke={t.edge} strokeWidth="2"/>
  <path d="M220 244V304" stroke={t.glow} strokeWidth="4" opacity=".85"/>
  {key==="king"&&<path d="M190 89 203 63l17 14 17-14 13 26Z" fill={t.core}/>}
  {key==="titan"&&<path d="M163 238 220 211 277 238 255 284H185Z" fill="#bd9b5a" opacity=".3"/>}
  {key==="obsidian"&&<g><path d="M339 169 408 198 386 308 335 332 298 295 308 191Z" fill="#141c2c" stroke={t.edge} strokeWidth="5"/><path d="M355 203 375 245 345 299 325 246Z" fill={t.core} opacity=".65"/></g>}
  {key==="iron"&&<g stroke={t.edge} strokeWidth="4" fill="#20242b"><path d="M41 134 105 129 117 175 41 186Z"/><path d="M69 183 80 334" strokeWidth="13"/><path d="M44 139 58 176m24-42 14 42" stroke={t.glow}/></g>}
  {key==="void"&&<g stroke={t.edge} fill="#191524" strokeWidth="4"><path d="M72 42 94 95 76 127 55 95Z"/><path d="M76 120V335" strokeWidth="11"/><path d="M62 74 38 112 72 101 111 112 92 74Z" fill={t.glow}/></g>}
  {key==="titan"&&<g stroke={t.edge} strokeWidth="4" fill="#25212a"><path d="m60 60 66 68-48 58-34-22 20-31-40-37Z"/><path d="M76 166 92 336" strokeWidth="12"/></g>}
  {key==="king"&&<g stroke={t.edge} strokeWidth="4" fill="#211c21"><path d="M45 75 61 38 79 59 97 38 115 75 101 101H59Z"/><path d="M80 98V336" strokeWidth="13"/><circle cx="80" cy="77" r="15" fill={t.core}/></g>}
  {damaged&&<g fill="none" stroke={t.core} strokeWidth={critical?5:3} opacity=".9"><path d="m177 113 13 27-9 25 23 18M273 117l-19 24 10 28-16 20m-66 56 21 12m66-15-21 18"/></g>}
 </svg>;
}

export function BossVisual({code,health}:{code:string;health:number}){
 const [failed,setFailed]=useState(false);
 const safe=safeCode(code);
 useEffect(()=>setFailed(false),[safe]);
 return <div style={{position:"relative",width:"100%",height:355,maxWidth:440}}>
  {failed?<BossArt code={safe} health={health}/>:<Image
    src={safe==="iron"?"/arena/characters/iron-disciple.svg":safe==="void"?"/arena/characters/void-runner.svg":safe==="king"?"/arena/characters/crowned-ascendant.svg":`/arena/boss-${safe}.jpg`}
    alt={themes[safe].label+" sinematik boss karakteri"}
    fill sizes="(max-width: 940px) 90vw, 440px"
    style={{objectFit:"contain",objectPosition:"center bottom"}}
    unoptimized
    onError={()=>setFailed(true)}
  />}
 </div>;
}
