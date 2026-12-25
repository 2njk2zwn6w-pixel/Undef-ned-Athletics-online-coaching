const test=require('node:test');
const assert=require('node:assert/strict');
const config=require('../app.config.js');
const eas=require('../eas.json');
test('staging profiles cannot produce a store distribution build',()=>{
 assert.deepEqual(Object.keys(eas.build).sort(),['preview','simulator']);
 for(const profile of Object.values(eas.build))assert.equal(profile.distribution,'internal');
 assert.equal(eas.build.preview.android.buildType,'apk');
 const previous=process.env.EAS_BUILD_PROFILE;
 try{
  for(const p of ['preview','simulator']){process.env.EAS_BUILD_PROFILE=p;assert.equal(config({config:{}}).extra.environment,'staging');}
  for(const p of ['production','store-validation','store']){process.env.EAS_BUILD_PROFILE=p;assert.throws(()=>config({config:{}}),/cannot use production or store/);}
 }finally{if(previous===undefined)delete process.env.EAS_BUILD_PROFILE;else process.env.EAS_BUILD_PROFILE=previous;}
});
