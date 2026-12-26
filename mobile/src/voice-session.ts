import {speechLocale} from './language';
import type {Language} from './language';

export type LocalRecognizer={
 available(locale:string):Promise<boolean>;
 recognize(locale:string):Promise<string>;
 cancel():Promise<void>;
};

/** The session owns async cancellation; the UI never needs to trust a late native result. */
export function createVoiceSession(native:LocalRecognizer|null,requestPermission?:()=>Promise<boolean>){
 let generation=0;
 let active:number|null=null;
 let cancellation=Promise.resolve(true);
 const enqueueCancellation=()=>{
  cancellation=cancellation.then(async()=>{try{await native?.cancel();return true}catch{return false}});
  return cancellation;
 };
 const ensure=(token:number)=>{if(token!==generation||active!==token)throw Error('cancelled')};
 async function listen(language:Language):Promise<string>{
  if(active!==null)throw Error('busy');
  const token=++generation;
  active=token;
  try{
   const cancelled=await cancellation;
   ensure(token);
   // A rejected native cancellation may leave the microphone active. Retry once; never recognize until cancellation is confirmed.
   if(!cancelled){
    const retried=await enqueueCancellation();
    ensure(token);
    if(!retried)throw Error('unavailable');
   }
   const locale=speechLocale(language);
   if(!native)throw Error('unavailable');
   const available=await native.available(locale);
   ensure(token); // Never show a permission dialog for an already-cancelled session.
   if(!available)throw Error('unavailable');
   if(requestPermission){
    const granted=await requestPermission();
    ensure(token);
    if(!granted)throw Error('permission');
   }
   const result=await native.recognize(locale);
   ensure(token); // A result delivered after cancellation must never become a command.
   if(typeof result!=='string'||!result.trim()||result.length>120)throw Error('recognition');
   return result;
  }finally{
   if(active===token)active=null;
  }
 }
 function cancel():void{
  generation++;
  active=null;
  // Chain cancellations so restarting cannot race an unfinished native cancellation.
  void enqueueCancellation();
 }
 return {listen,cancel};
}
