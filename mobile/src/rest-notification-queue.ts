// One local timer only. Serializes asynchronous native operations so reset or
// rapid restart cannot leave a stale scheduled alert.
export type RestAlertDriver={cancel:()=>Promise<void>;schedule:(deadline:number)=>Promise<void>};
export function createRestAlertQueue(driver:RestAlertDriver, now=Date.now){
 let tail:Promise<unknown>=Promise.resolve(),revision=0;
 return {
  update(deadline:number|null):Promise<boolean>{
   const version=++revision;
   const task=tail.then(async()=>{
    if(version!==revision)return false;
    await driver.cancel();
    if(version!==revision||deadline===null||!Number.isFinite(deadline)||deadline<=now())return false;
    try{
     await driver.schedule(deadline);
    }catch(error){
     // The OS may have registered the notification before reporting failure.
     // Best-effort cleanup runs in the same serial queue, before any new timer.
     try{await driver.cancel()}catch{}
     throw error;
    }
    return version===revision;
   });
   tail=task.catch(()=>false);
   return task;
  }
 };
}
