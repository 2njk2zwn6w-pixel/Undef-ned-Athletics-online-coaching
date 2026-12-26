const test=require('node:test');
const assert=require('node:assert/strict');
const {createVoiceInputGate}=require('../src/voice-input-gate.ts');

test('rapid taps synchronously acquire only one microphone request',()=>{
 const gate=createVoiceInputGate(),first=gate.begin();
 assert.notEqual(first,null);
 assert.equal(gate.begin(),null);
 assert.equal(gate.isCurrent(first),true);
 assert.equal(gate.finish(first),true);
 assert.notEqual(gate.begin(),null);
});
test('manual input or example selection invalidates a pending transcript',()=>{
 const gate=createVoiceInputGate(),first=gate.begin();
 assert.equal(gate.invalidate(),true);
 assert.equal(gate.isCurrent(first),false);
 assert.equal(gate.finish(first),false);
 assert.equal(gate.invalidate(),false);
});
test('old callback cannot end a replacement microphone request',()=>{
 const gate=createVoiceInputGate(),first=gate.begin();
 gate.invalidate();
 const second=gate.begin();
 assert.notEqual(first,second);
 assert.equal(gate.finish(first),false);
 assert.equal(gate.isCurrent(second),true);
 assert.equal(gate.finish(second),true);
});
test('closing or backgrounding invalidates callbacks even after repeated cancellation',()=>{
 const gate=createVoiceInputGate(),first=gate.begin();
 gate.invalidate();gate.invalidate();
 assert.equal(gate.isCurrent(first),false);
 assert.equal(gate.finish(first),false);
 const next=gate.begin();
 assert.notEqual(first,next);
 assert.equal(gate.isCurrent(next),true);
});
test('settled recognition cannot be applied twice',()=>{
 const gate=createVoiceInputGate(),first=gate.begin();
 assert.equal(gate.finish(first),true);
 assert.equal(gate.isCurrent(first),false);
 assert.equal(gate.finish(first),false);
});
