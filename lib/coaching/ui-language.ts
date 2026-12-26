"use client";
import {useWebLanguage} from "./web-language";
import {uiDictionary} from "./ui-dictionary";
export function useUiLanguage(){const {language}=useWebLanguage();return (text:string):string=>language==="en"&&Object.prototype.hasOwnProperty.call(uiDictionary,text)?uiDictionary[text]:text;}
