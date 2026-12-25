const test=require('node:test');
const assert=require('node:assert/strict');
const draft=require('../privacy-manifest-draft.cjs');
const config=require('../app.config.js')({config:{}});
test('iOS staging privacy manifest includes known linked coaching data and no tracking claim beyond the draft scope',()=>{
 const types=draft.NSPrivacyCollectedDataTypes;
 assert.deepEqual(config.ios.privacyManifests,draft);
 assert.equal(types.length,9);
 assert.equal(new Set(types.map(t=>t.NSPrivacyCollectedDataType)).size,9);
 for(const type of ['Name','EmailAddress','UserID','Health','Fitness','PhotosorVideos','EmailsOrTextMessages','OtherUserContent','GameplayContent']){
  const row=types.find(t=>t.NSPrivacyCollectedDataType==='NSPrivacyCollectedDataType'+type);
  assert.ok(row,type);assert.equal(row.NSPrivacyCollectedDataTypeLinked,true);
  assert.equal(row.NSPrivacyCollectedDataTypeTracking,false);
  assert.deepEqual(row.NSPrivacyCollectedDataTypePurposes,['NSPrivacyCollectedDataTypePurposeAppFunctionality']);
 }
 assert.equal(draft.NSPrivacyTracking,false);assert.deepEqual(draft.NSPrivacyTrackingDomains,[]);
});
