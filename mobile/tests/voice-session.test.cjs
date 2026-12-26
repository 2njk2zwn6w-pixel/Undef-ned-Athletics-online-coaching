const test=require('node:test');
const assert=require('node:assert/strict');
const {createVoiceSession}=require('../src/voice-session.ts');
const defer=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}};
const next=()=>new Promise(r=>setImmediate(r));

test('voice session requests correct local locale, permission and returns unexecuted transcript',async()=>{
 const calls=[];
 const session=createVoiceSession({
  available:async locale=>{calls.push('available:'+locale);return true},
  recognize:async locale=>{calls.push('recognize:'+locale);return locale==='tr-TR'?'Hareketleri aç':'Open exercises'},
  cancel:async()=>{}
 },async()=>{calls.push('permission');return true});
 assert.equal(await session.listen('tr'),'Hareketleri aç');
 assert.equal(await session.listen('en'),'Open exercises');
 assert.deepEqual(calls,['available:tr-TR','permission','recognize:tr-TR','available:en-US','permission','recognize:en-US']);
});
test('unavailable voice never requests microphone permission or recognition',async()=>{
 let requests=0;
 const native={available:async()=>false,recognize:async()=>{throw Error('unexpected')},cancel:async()=>{}};
 for(const module of [native,null])await assert.rejects(createVoiceSession(module,async()=>{requests++;return true}).listen('en'),/unavailable/);
 assert.equal(requests,0);
});
test('microphone denial never starts recognition',async()=>{
 let starts=0;
 const session=createVoiceSession({available:async()=>true,recognize:async()=>{starts++;return 'unexpected'},cancel:async()=>{}},async()=>false);
 await assert.rejects(session.listen('tr'),/permission/);
 assert.equal(starts,0);
});
test('cancellation while checking availability does not open permission dialog',async()=>{
 const available=defer();let requests=0;
 const session=createVoiceSession({available:()=>available.promise,recognize:async()=>{throw Error('unexpected')},cancel:async()=>{}},async()=>{requests++;return true});
 const pending=session.listen('tr');await next();session.cancel();available.resolve(true);
 await assert.rejects(pending,/cancelled/);assert.equal(requests,0);
});
test('cancellation while granting permission never starts recognition',async()=>{
 const permission=defer();let starts=0;
 const session=createVoiceSession({available:async()=>true,recognize:async()=>{starts++;return 'unexpected'},cancel:async()=>{}},()=>permission.promise);
 const pending=session.listen('en');await next();session.cancel();permission.resolve(true);
 await assert.rejects(pending,/cancelled/);assert.equal(starts,0);
});
test('duplicate starts fail busy and late native results are rejected after cancel',async()=>{
 const recognized=defer();let cancels=0;
 const session=createVoiceSession({available:async()=>true,recognize:()=>recognized.promise,cancel:async()=>{cancels++}});
 const pending=session.listen('en');await next();
 await assert.rejects(session.listen('tr'),/busy/);
 session.cancel();recognized.resolve('Open exercises');
 await assert.rejects(pending,/cancelled/);await next();assert.equal(cancels,1);
});
test('new session waits for native cancellation and rejects malformed or empty transcript',async()=>{
 const cancelled=defer();let starts=0;
 const session=createVoiceSession({available:async()=>true,recognize:async()=>{starts++;return ' '},cancel:()=>cancelled.promise});
 session.cancel();
 const pending=session.listen('tr');await next();assert.equal(starts,0);
 cancelled.resolve();await assert.rejects(pending,/recognition/);assert.equal(starts,1);
});

test('rejected native cancellation must be retried successfully before permission or recognition',async()=>{
 const calls=[];let cancels=0;
 const session=createVoiceSession({
  available:async()=>{calls.push('available');return true},
  recognize:async()=>{calls.push('recognize');return 'Open exercises'},
  cancel:async()=>{calls.push('cancel');if(++cancels===1)throw Error('native busy')}
 },async()=>{calls.push('permission');return true});
 session.cancel();
 assert.equal(await session.listen('en'),'Open exercises');
 assert.deepEqual(calls,['cancel','cancel','available','permission','recognize']);
});
test('repeated cancellation failures block new microphone use until cancellation succeeds',async()=>{
 let fail=true,cancels=0,starts=0,requests=0;
 const session=createVoiceSession({
  available:async()=>true,
  recognize:async()=>{starts++;return 'Open exercises'},
  cancel:async()=>{cancels++;if(fail)throw Error('native busy')}
 },async()=>{requests++;return true});
 session.cancel();
 await assert.rejects(session.listen('tr'),/unavailable/);
 assert.equal(cancels,2);assert.equal(starts,0);assert.equal(requests,0);
 fail=false;
 assert.equal(await session.listen('en'),'Open exercises');
 assert.equal(cancels,3);assert.equal(starts,1);assert.equal(requests,1);
});
