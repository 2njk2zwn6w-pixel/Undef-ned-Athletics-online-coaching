const test=require('node:test');
const assert=require('node:assert/strict');
const {parseVoiceCommand}=require('../src/voice-commands.ts');
const {readLanguage,copy,speechLocale}=require('../src/language.ts');
test('language choice is explicit, defaults Turkish and rejects arbitrary values',()=>{
 assert.equal(readLanguage('en'),'en');assert.equal(readLanguage('tr'),'tr');assert.equal(readLanguage('ru'),'tr');
 assert.equal(copy('en','Hesap','Account'),'Account');assert.equal(copy('tr','Hesap','Account'),'Hesap');
 assert.equal(speechLocale('tr'),'tr-TR');assert.equal(speechLocale('en'),'en-US');
});
test('bilingual commands navigate only defined native actions',()=>{
 for(const [s,expected] of [
 ['Hareketleri aç!',{kind:'tab',tab:'catalog'}],['Open exercise library',{kind:'tab',tab:'catalog'}],
 ['Favorilerimi aç',{kind:'favorites'}],['open favorites',{kind:'favorites'}],
 ['Antrenmanımı aç',{kind:'training'}],['Open workout',{kind:'training'}],
 ['Hareket ara Barbell Squat',{kind:'search',query:'barbell squat'}],['Search for chest',{kind:'search',query:'chest'}],
 ['Sayacı sıfırla',{kind:'timer-reset'}],['Reset timer',{kind:'timer-reset'}],
 ['60 saniye başlat',{kind:'timer-start',seconds:60}],['otuz saniye başlat',{kind:'timer-start',seconds:30}],
 ['Start two minutes',{kind:'timer-start',seconds:120}],['Start 90 seconds timer',{kind:'timer-start',seconds:90}],
 ['start timer',{kind:'timer-start'}],['Bench press hareketini bul',{kind:'search',query:'bench press'}],['90 saniyelik dinlenme başlat',{kind:'timer-start',seconds:90}],['iki dakikalık dinlenme başlat',{kind:'timer-start',seconds:120}],['Start a two-minute rest timer',{kind:'timer-start',seconds:120}],['Open my favorites',{kind:'favorites'}]])assert.deepEqual(parseVoiceCommand(s),expected,s);
});
test('commands fail closed for account or workout changes, external destinations, and unsupported timers',()=>{
 for(const s of ['delete account','hesabımı sil','delete my exercises','ödeme yap','open https://example.com','search for https://example.com','30 saniye başlat ve hesabımı sil','start 9999 minutes','start -30 seconds','start 17 seconds','constructor','__proto__','a'.repeat(121),null])assert.equal(parseVoiceCommand(s),null,String(s));
});
test('voice build declares explicit microphone permission only and rejects WebView audio capture',()=>{
 const config=require('../app.config.js')({config:{}});
 assert.deepEqual(config.android.permissions,['android.permission.RECORD_AUDIO']);
 assert.ok(config.ios.infoPlist.NSMicrophoneUsageDescription);
 assert.ok(config.ios.infoPlist.NSSpeechRecognitionUsageDescription);
 assert.ok(config.android.blockedPermissions.includes('android.permission.ACCESS_FINE_LOCATION'));
 const {denyWebViewMicrophone}=require('../plugins/local-voice.cjs');
 const input='public void onPermissionRequest(final PermissionRequest request) {\n    }';
 const output=denyWebViewMicrophone(input);
 assert.match(output,/RESOURCE_AUDIO_CAPTURE\.equals\(resource\).*request\.deny\(\)/);
 assert.equal(denyWebViewMicrophone(output),output);
 assert.throws(()=>denyWebViewMicrophone('unknown handler'),/review microphone isolation/);
});
test('web/native locale bridge validates the origin, schema and only allows Turkish/English',()=>{
 const {readWebLanguageMessage,webLanguageScript,WEB_LANGUAGE_KEY}=require('../src/language.ts');
 const {STAGING_ORIGIN}=require('../src/security.ts');
 const msg=JSON.stringify({type:'ua-language',language:'en'});
 assert.equal(readWebLanguageMessage(msg,STAGING_ORIGIN+'/login',STAGING_ORIGIN),'en');
 for(const [raw,url] of [[msg,'https://evil.example'],[msg,STAGING_ORIGIN+'.evil.example'],['{"type":"ua-language","language":"es"}',STAGING_ORIGIN],['{"type":"voice","language":"en"}',STAGING_ORIGIN],['{"type":"ua-language","language":"en","command":"delete"}',STAGING_ORIGIN]])assert.equal(readWebLanguageMessage(raw,url,STAGING_ORIGIN),null);
 const injected=webLanguageScript('tr',STAGING_ORIGIN);
 assert.ok(injected.includes(WEB_LANGUAGE_KEY));assert.ok(injected.includes(STAGING_ORIGIN));assert.ok(injected.includes('window.location.origin'));
});

test('locale bridge skips duplicate storage writes and events after the page has synchronized',()=>{
 const vm=require('node:vm');
 const {webLanguageScript,WEB_LANGUAGE_KEY}=require('../src/language.ts');
 const {STAGING_ORIGIN}=require('../src/security.ts');
 const state=new Map([[WEB_LANGUAGE_KEY,'tr']]);
 let writes=0,events=0;
 const document={documentElement:{lang:'tr'}};
 const window={location:{origin:STAGING_ORIGIN},localStorage:{getItem:key=>state.get(key)??null,setItem:(key,value)=>{writes++;state.set(key,value)}},dispatchEvent:event=>{assert.equal(event.type,'ua-language');events++}};
 const context={window,document,Event:class{constructor(type){this.type=type}}};
 const inject=lang=>vm.runInNewContext(webLanguageScript(lang,STAGING_ORIGIN),context);
 inject('tr');assert.equal(writes,0);assert.equal(events,0);
 inject('en');assert.equal(writes,1);assert.equal(events,1);assert.equal(state.get(WEB_LANGUAGE_KEY),'en');
 inject('en');assert.equal(writes,1);assert.equal(events,2); // notify until document confirms language
 document.documentElement.lang='en';inject('en');assert.equal(writes,1);assert.equal(events,2);
 window.location.origin='https://untrusted.example';inject('tr');assert.equal(writes,1);assert.equal(events,2);
});
