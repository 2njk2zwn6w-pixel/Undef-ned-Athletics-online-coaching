"use client";
import {useEffect,useId,useRef,useState} from "react";
import {Icon,type IconName} from "./icons";
import styles from "./command-core.module.css";
type Entry<T extends string>={id:T;label:string;icon:IconName;badge?:number};
export function CommandCore<T extends string>({entries,current,onNavigate}:{entries:Entry<T>[];current:T;onNavigate:(id:T)=>void}){
 const [open,setOpen]=useState(false);
 const trigger=useRef<HTMLButtonElement>(null);
 const first=useRef<HTMLButtonElement>(null);
 const id=useId();
 const close=()=>{setOpen(false);trigger.current?.focus();};
 useEffect(()=>{if(!open)return;first.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();setOpen(false);trigger.current?.focus();}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);},[open]);
 useEffect(()=>{setOpen(false);},[current]);
 return <div className={styles.root}>
 {open&&<button type="button" className={styles.backdrop} aria-label="Menüyü kapat" onClick={close} tabIndex={-1}/>}
 <div className={styles.orbit} data-open={open}>
 <button ref={trigger} type="button" className={styles.core} aria-label={open?"UA menüsünü kapat":"UA hızlı erişim menüsünü aç"} aria-expanded={open} aria-controls={id} onClick={()=>open?close():setOpen(true)}>
 <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" fill="none" stroke="currentColor" strokeOpacity=".45"/><path d="M23 30 H31 V54 Q31 65 41 65 Q51 65 51 54 V30 H59 V54 Q59 74 41 74 Q23 74 23 54 Z M51 74 L68 29 H75 L91 74 H82 L71 42 L60 74 Z M62 58 H80 L83 65 H59 Z" fill="currentColor"/><path d="M39 15 H61 M39 85 H61" stroke="currentColor"/></svg>
 </button>
 <nav id={id} aria-label="UA hızlı erişim" hidden={!open} className={styles.nodes}>
 {entries.map((entry,i)=>{const angle=(195+150*i/Math.max(1,entries.length-1))*Math.PI/180;return <button ref={i===0?first:undefined} key={entry.id} type="button" className={styles.node} aria-current={current===entry.id?"page":undefined} style={{left:`calc(50% + ${Math.cos(angle)*112}px)`,top:`calc(50% + ${Math.sin(angle)*112}px)`,animationDelay:`${i*35}ms`}} onClick={()=>{close();onNavigate(entry.id);}}><Icon name={entry.icon}/><span>{entry.label}</span>{!!entry.badge&&<b>{entry.badge}</b>}</button>;})}
 </nav></div></div>;
}
