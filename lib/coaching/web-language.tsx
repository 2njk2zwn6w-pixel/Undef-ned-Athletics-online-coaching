"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
export type WebLanguage="tr"|"en";
export const WEB_LANGUAGE_KEY="undefined-coaching.staging.web-language.v1";
const valid=(value:unknown):WebLanguage=>value==="en"?"en":"tr";
type LanguageContext={ready:boolean;language:WebLanguage;choose:(lang:WebLanguage)=>void;t:(tr:string,en:string)=>string};
const Context=createContext<LanguageContext>({ready:false,language:"tr",choose:()=>{},t:(tr)=>tr});
export function WebLanguageProvider({children}:{children:ReactNode}){
 const [language,setLanguage]=useState<WebLanguage>("tr");
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const sync=(initial=false)=>{try{const fromUrl=initial?new URLSearchParams(window.location.search).get("lang"):null;const value=fromUrl==="tr"||fromUrl==="en"?fromUrl:valid(window.localStorage.getItem(WEB_LANGUAGE_KEY));setLanguage(value);window.localStorage.setItem(WEB_LANGUAGE_KEY,value)}catch{}finally{setReady(true)}};
  const refresh=()=>sync();
  sync(true);window.addEventListener("storage",refresh);window.addEventListener("ua-language",refresh);
  return()=>{window.removeEventListener("storage",refresh);window.removeEventListener("ua-language",refresh)};
 },[]);
 useEffect(()=>{if(ready)document.documentElement.lang=language},[ready,language]);
 const choose=(lang:WebLanguage)=>{const value=valid(lang);setLanguage(value);try{window.localStorage.setItem(WEB_LANGUAGE_KEY,value);(window as Window&{ReactNativeWebView?:{postMessage:(message:string)=>void}}).ReactNativeWebView?.postMessage(JSON.stringify({type:"ua-language",language:value}))}catch{}};
 return <Context.Provider value={{ready,language,choose,t:(tr,en)=>language==="en"?en:tr}}>{children}</Context.Provider>;
}
export const useWebLanguage=()=>useContext(Context);
export function WebLanguageSwitch({compact=false}:{compact?:boolean}={}){
 const {ready,language,choose,t}=useWebLanguage();
 return <div role="group" aria-label={t("Dil seçimi","Language selection")} style={{display:"flex",gap:8,justifyContent:"flex-end",marginBottom:8}}>
  {(["tr","en"] as const).map(lang=><button type="button" key={lang} aria-pressed={language===lang} disabled={!ready} aria-label={lang==="tr"?"Türkçe":"English"} lang={lang} onClick={()=>choose(lang)} style={{height:44,padding:"0 13px",borderRadius:9,border:language===lang?"1px solid #d4b77c":"1px solid #555",background:"#13171f",color:language===lang?"#d4b77c":"#f4f1e8",fontWeight:700}}>{compact?lang.toUpperCase():lang==="tr"?"Türkçe":"English"}</button>)}
 </div>;
}
export function WebText({tr,en}:{tr:string;en:string}){
 const {language,t}=useWebLanguage();
 return <span lang={language}>{t(tr,en)}</span>;
}

