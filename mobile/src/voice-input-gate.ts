/** Synchronous ownership of a voice-panel request, independent of React render timing. */
export function createVoiceInputGate(){
 let generation=0;
 let active:number|null=null;
 return {
  begin():number|null{
   if(active!==null)return null;
   active=++generation;
   return active;
  },
  isCurrent(token:number):boolean{return active===token},
  finish(token:number):boolean{
   if(active!==token)return false;
   active=null;
   return true;
  },
  invalidate():boolean{
   const wasActive=active!==null;
   generation++;
   active=null;
   return wasActive;
  }
 };
}
