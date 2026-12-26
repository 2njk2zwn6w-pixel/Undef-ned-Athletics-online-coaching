const test=require('node:test');
const assert=require('node:assert/strict');
const {createRestAlertQueue}=require('../src/rest-notification-queue.ts');
const defer=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}};
test('schedule failure after a native side effect cleans up the leftover notification',async()=>{
 let pending=null,fail=true,cancels=0;
 const queue=createRestAlertQueue({
  cancel:async()=>{cancels++;pending=null},
  schedule:async deadline=>{pending=deadline;if(fail)throw Error('native schedule failure')}
 },()=>1000);
 await assert.rejects(queue.update(3000),/native schedule failure/);
 assert.equal(pending,null);assert.equal(cancels,2);
 fail=false;
 assert.equal(await queue.update(4000),true);assert.equal(pending,4000);
});
test('cleanup of failed schedule finishes before a replacement timer is scheduled',async()=>{
 const blocked=defer(),started=defer(),events=[];
 const queue=createRestAlertQueue({
  cancel:async()=>{events.push('cancel')},
  schedule:async deadline=>{events.push(deadline);if(deadline===3000){started.resolve();await blocked.promise;throw Error('native failure')}}
 },()=>1000);
 const first=queue.update(3000);await started.promise;
 const second=queue.update(4000);blocked.resolve();
 await assert.rejects(first,/native failure/);assert.equal(await second,true);
 assert.deepEqual(events,['cancel',3000,'cancel','cancel',4000]);
});
test('failed cleanup preserves original error and subsequent reset can recover',async()=>{
 let cancels=0,pending=null;
 const queue=createRestAlertQueue({
  cancel:async()=>{if(++cancels===2)throw Error('cleanup failure');pending=null},
  schedule:async deadline=>{pending=deadline;throw Error('original failure')}
 },()=>1000);
 await assert.rejects(queue.update(3000),/original failure/);
 assert.equal(pending,3000);assert.equal(await queue.update(null),false);assert.equal(pending,null);
});
