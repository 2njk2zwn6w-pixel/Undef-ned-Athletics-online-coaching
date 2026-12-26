export type Language = 'tr' | 'en';
export const LANGUAGE_KEY = 'undefined-coaching.staging.language.v1';
export function readLanguage(value: unknown): Language {
 return value === 'en' ? 'en' : 'tr';
}
export function copy(language: Language, turkish: string, english: string): string {
 return language === 'en' ? english : turkish;
}
export function speechLocale(language: Language): 'tr-TR' | 'en-US' {
 return language === 'en' ? 'en-US' : 'tr-TR';
}

export const WEB_LANGUAGE_KEY = 'undefined-coaching.staging.web-language.v1';
export function webLanguageScript(language:Language,origin:string):string {
 const value=readLanguage(language);
 return `(function(){try{if(window.location.origin===${JSON.stringify(origin)}){var key=${JSON.stringify(WEB_LANGUAGE_KEY)},value=${JSON.stringify(value)},changed=window.localStorage.getItem(key)!==value;if(changed)window.localStorage.setItem(key,value);if(changed||document.documentElement.lang!==value)window.dispatchEvent(new Event("ua-language"));}}catch(e){}})();true;`;
}
export function readWebLanguageMessage(raw:unknown,url:unknown,origin:string):Language|null{
 if(typeof raw!=='string'||raw.length>100||typeof url!=='string')return null;
 try{
  const parsedUrl=new URL(url);
  if(parsedUrl.origin!==origin||parsedUrl.username||parsedUrl.password)return null;
  const data=JSON.parse(raw);
  if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==2||data.type!=='ua-language')return null;
  return data.language==='tr'||data.language==='en'?data.language:null;
 }catch{return null}
}
