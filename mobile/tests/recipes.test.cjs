const {test}=require('node:test');
const assert=require('node:assert/strict');
const {RECIPES,RECIPE_CATEGORIES,selectRecipes,cleanRecipeFavorites,toggleRecipeFavorite,scaledAmount}=require('../src/recipes.ts');
test('recipe catalog has unique IDs, complete bilingual content and valid quantities',()=>{
 assert.equal(RECIPES.length,8);assert.equal(new Set(RECIPES.map(r=>r.id)).size,8);
 for(const r of RECIPES){assert.ok(RECIPE_CATEGORIES[r.category]);assert.ok(r.minutes>0&&r.servings>0);assert.ok(r.ingredients.length>=3&&r.steps.length>=2);
 for(const x of [r.name,...r.steps,...r.allergens,...r.ingredients.flatMap(i=>[i.name,i.unit])])assert.ok(x.tr.trim()&&x.en.trim());
 for(const i of r.ingredients)assert.ok(i.amount>0);}
});
test('search handles Turkish diacritics, English terms, category and ingredient combinations',()=>{
 const f=new Set();assert.deepEqual(selectRecipes('ispanak','',false,f).map(r=>r.id),['spinach-omelet']);
 assert.deepEqual(selectRecipes('chicken rice','main',false,f).map(r=>r.id),['chicken-rice']);
 assert.deepEqual(selectRecipes('pirinc kakao','dessert',false,f).map(r=>r.id),['cocoa-rice']);
 assert.equal(selectRecipes('', 'breakfast',false,f).length,2);
 assert.equal(selectRecipes('not a recipe','',false,f).length,0);
});
test('favorites are validated, deduplicated and filter results',()=>{
 assert.deepEqual(cleanRecipeFavorites(['banana-oats','banana-oats',null,'invalid']),['banana-oats']);
 assert.deepEqual(cleanRecipeFavorites({}),[]);
 const ids=toggleRecipeFavorite([], 'chicken-rice');assert.deepEqual(ids,['chicken-rice']);
 assert.deepEqual(selectRecipes('','',true,new Set(ids)).map(r=>r.id),ids);
 assert.deepEqual(toggleRecipeFavorite(ids,'chicken-rice'),[]);
 assert.deepEqual(toggleRecipeFavorite(ids,'invalid'),ids);
});
test('adjusting serving count scales ingredients without invalid quantities',()=>{
 assert.equal(scaledAmount(150,2,3),225);assert.equal(scaledAmount(1,2,1),0.5);
 assert.throws(()=>scaledAmount(1,0,1),RangeError);assert.throws(()=>scaledAmount(1,1,9),RangeError);
});
