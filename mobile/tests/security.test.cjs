const test=require('node:test');
const assert=require('node:assert/strict');
const {trustedNavigation,safeTab,remainingSeconds,normalized,STAGING_ORIGIN}=require('../src/security.ts');
const fs=require('node:fs');
test('staging origin is strict and production and payment routes are blocked',()=>{
 assert.ok(trustedNavigation(STAGING_ORIGIN+'/dashboard#training'));
 for(const url of ['https://undef-ned-athletics-online-coaching-production.up.railway.app/dashboard','https://evil.example/','https://evil.example/?next='+STAGING_ORIGIN,STAGING_ORIGIN+'.evil.example/dashboard','http://'+STAGING_ORIGIN.slice(8),STAGING_ORIGIN+'/dashboard#coaching',STAGING_ORIGIN+'/dashboard#pricing',STAGING_ORIGIN+'/dashboard#shop',STAGING_ORIGIN+'/api/private','file:///x','javascript:alert(1)'])assert.equal(trustedNavigation(url),false,url);
 assert.throws(()=>safeTab('//evil.example'));
 assert.equal(safeTab('/account-deletion'),STAGING_ORIGIN+'/account-deletion');
});
test('offline catalog has 680 unique original movement IDs',()=>{
 const c=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../src/catalog.json'),'utf8')); assert.equal(c.length,680);assert.equal(new Set(c.map(e=>e.id)).size,680);assert.equal(new Set(c.map(e=>e.name)).size,680);
});
test('rest timer uses absolute deadline',()=>{assert.equal(remainingSeconds(12000,1000),11);assert.equal(remainingSeconds(1000,12000),0);assert.equal(normalized('  GÖĞÜS  '),'gogus')});
test('catalog includes every muscle and finds original names and Turkish muscle labels',()=>{
 const {muscleLabels,selectMovements}=require('../src/catalog-tools.ts');
 const c=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../src/catalog.json'),'utf8'));
 assert.equal(Object.keys(muscleLabels).length,22);
 assert.ok(c.every(e=>muscleLabels[e.muscle]));
 const chest=selectMovements(c,'göğüs','',false,new Set());assert.ok(chest.length>0&&chest.every(e=>e.muscle==='Chest'));
 assert.ok(selectMovements(c,'barbell squat','',false,new Set()).some(e=>e.id==='barbell-squat'));
 assert.ok(selectMovements(c,'','Upper Back',false,new Set()).length>0);
 assert.equal(selectMovements(c,'','',true,new Set(['barbell-squat'])).length,1);
});
test('favorites accept only known catalog IDs and deduplicate stored values',()=>{
 const {cleanFavorites,toggleFavorite}=require('../src/catalog-tools.ts');
 const ids=new Set(['one','two']);
 assert.deepEqual(cleanFavorites(['one','one','two','private-token',42],ids),['one','two']);
 assert.deepEqual(cleanFavorites({email:'private'},ids),[]);
 assert.deepEqual(toggleFavorite(['one'],'two',ids),['one','two']);
 assert.deepEqual(toggleFavorite(['one'],'one',ids),[]);
 assert.deepEqual(toggleFavorite(['one'],'unknown',ids),['one']);
});
