import type {Language} from './language';
type Localized = Record<Language,string>;
export type RecipeCategory = 'breakfast'|'main'|'snack'|'dessert';
export type Ingredient = {amount:number;unit:Localized;name:Localized};
export type Recipe = {id:string;category:RecipeCategory;name:Localized;minutes:number;servings:number;ingredients:Ingredient[];steps:Localized[];allergens:Localized[]};
const l=(tr:string,en:string):Localized=>({tr,en});
const g=l('g','g'),ml=l('ml','ml'),piece=l('adet','piece(s)'),tsp=l('çay kaşığı','tsp');
const i=(amount:number,unit:Localized,tr:string,en:string):Ingredient=>({amount,unit,name:l(tr,en)});
export const RECIPE_CATEGORIES:Record<RecipeCategory,Localized>={
 breakfast:l('Kahvaltı','Breakfast'),main:l('Ana öğün','Main meal'),snack:l('Ara öğün','Snack'),dessert:l('Tatlı','Dessert')
};
export const RECIPE_FAVORITES_KEY='undefined-coaching.staging.recipe-favorites.v1';
export const RECIPES:Recipe[]=[
 {id:'banana-oats',category:'breakfast',name:l('Muzlu yulaf kasesi','Banana oat bowl'),minutes:10,servings:1,
 ingredients:[i(60,g,'yulaf ezmesi','rolled oats'),i(200,ml,'süt','milk'),i(1,piece,'muz','banana'),i(10,g,'fıstık ezmesi','peanut butter')],
 steps:[l('Yulaf ve sütü küçük bir tencerede karıştır.','Mix oats and milk in a small saucepan.'),l('Orta ateşte karıştırarak 5–7 dakika pişir.','Cook over medium heat, stirring, for 5–7 minutes.'),l('Kaseye al; dilimlenmiş muz ve fıstık ezmesini ekle.','Serve in a bowl with sliced banana and peanut butter.')],allergens:[l('Süt','Milk'),l('Yer fıstığı','Peanuts'),l('Yulaf (gluten çapraz teması olabilir)','Oats (possible gluten cross-contact)')]},
 {id:'spinach-omelet',category:'breakfast',name:l('Ispanaklı omlet','Spinach omelet'),minutes:15,servings:1,
 ingredients:[i(2,piece,'yumurta','eggs'),i(60,g,'ıspanak','spinach'),i(40,g,'beyaz peynir','white cheese'),i(1,tsp,'zeytinyağı','olive oil')],
 steps:[l('Ispanağı yıka ve doğra; yağda yumuşat.','Wash and chop spinach; sauté in oil.'),l('Yumurtaları çırpıp tavaya dök, peyniri ekle.','Beat eggs, pour into the pan and add cheese.'),l('Yumurta tamamen pişene kadar kısık ateşte pişir.','Cook on low heat until the eggs are fully set.')],allergens:[l('Yumurta','Egg'),l('Süt','Milk')]},
 {id:'chicken-rice',category:'main',name:l('Tavuklu pilav kasesi','Chicken and rice bowl'),minutes:30,servings:2,
 ingredients:[i(300,g,'çiğ tavuk göğsü','raw chicken breast'),i(150,g,'kuru pirinç','dry rice'),i(200,g,'brokoli','broccoli'),i(300,ml,'su','water'),i(2,tsp,'zeytinyağı','olive oil')],
 steps:[l('Pirinci yıka ve suyla paket talimatına göre pişir.','Rinse rice and cook in water according to package directions.'),l('Tavuğu ayrı tavada yağla pişir; iç sıcaklığı 74 °C olmalı.','Cook chicken separately in oil to an internal temperature of 74°C / 165°F.'),l('Brokoliyi buharda pişir, pilav ve tavukla kaselere paylaştır.','Steam broccoli and divide it into bowls with rice and chicken.')],allergens:[]},
 {id:'salmon-potato',category:'main',name:l('Fırında somon ve patates','Baked salmon and potatoes'),minutes:35,servings:2,
 ingredients:[i(300,g,'somon fileto','salmon fillets'),i(400,g,'patates','potatoes'),i(150,g,'kabak','zucchini'),i(2,tsp,'zeytinyağı','olive oil')],
 steps:[l('Fırını 200 °C’ye ısıt; patatesleri küçük küpler halinde kes.','Preheat oven to 200°C / 400°F; dice potatoes.'),l('Patates ve kabağı yağla karıştırıp tepsiye yay; 15 dakika pişir.','Toss potatoes and zucchini with oil, spread on a tray and bake for 15 minutes.'),l('Somonu ekle ve balığın iç sıcaklığı 63 °C olana kadar pişir.','Add salmon and bake until the fish reaches an internal temperature of 63°C / 145°F.')],allergens:[l('Balık','Fish')]},
 {id:'chickpea-salad',category:'main',name:l('Nohutlu Akdeniz salatası','Mediterranean chickpea salad'),minutes:15,servings:2,
 ingredients:[i(250,g,'haşlanmış süzülmüş nohut','cooked drained chickpeas'),i(150,g,'salatalık','cucumber'),i(150,g,'domates','tomato'),i(40,g,'beyaz peynir','white cheese'),i(2,tsp,'zeytinyağı','olive oil'),i(1,piece,'limon','lemon')],
 steps:[l('Sebzeleri yıka ve doğra.','Wash and chop vegetables.'),l('Nohut ve peynirle karıştır.','Mix with chickpeas and cheese.'),l('Zeytinyağı ve limon suyu ekleyip servis et.','Dress with olive oil and lemon juice and serve.')],allergens:[l('Süt','Milk')]},
 {id:'yogurt-fruit',category:'snack',name:l('Yoğurtlu meyve kasesi','Yogurt fruit bowl'),minutes:5,servings:1,
 ingredients:[i(200,g,'sade yoğurt','plain yogurt'),i(100,g,'çilek','strawberries'),i(20,g,'ceviz','walnuts')],
 steps:[l('Çilekleri yıka ve dilimle.','Wash and slice strawberries.'),l('Yoğurdu kaseye al, çilek ve cevizi ekle.','Spoon yogurt into a bowl and top with strawberries and walnuts.')],allergens:[l('Süt','Milk'),l('Ceviz','Tree nuts (walnuts)')]},
 {id:'banana-smoothie',category:'snack',name:l('Muzlu kefir smoothie','Banana kefir smoothie'),minutes:5,servings:1,
 ingredients:[i(250,ml,'sade kefir','plain kefir'),i(1,piece,'muz','banana'),i(20,g,'yulaf ezmesi','rolled oats')],
 steps:[l('Tüm malzemeleri blendera al.','Place all ingredients in a blender.'),l('Pürüzsüz olana kadar karıştır ve soğuk servis et.','Blend until smooth and serve cold.')],allergens:[l('Süt','Milk'),l('Yulaf (gluten çapraz teması olabilir)','Oats (possible gluten cross-contact)')]},
 {id:'cocoa-rice',category:'dessert',name:l('Kakaolu pirinç kreması','Cocoa cream of rice'),minutes:12,servings:1,
 ingredients:[i(50,g,'pirinç unu','rice flour'),i(250,ml,'süt','milk'),i(5,g,'kakao','cocoa powder'),i(1,piece,'muz','banana')],
 steps:[l('Pirinç unu, kakao ve sütü soğukken tencerede çırp.','Whisk rice flour, cocoa and milk together in a cold saucepan.'),l('Orta-kısık ateşte sürekli karıştırarak koyulaşana kadar pişir.','Cook over medium-low heat, stirring until thickened.'),l('Kaseye alıp dilimlenmiş muzla servis et.','Serve in a bowl with sliced banana.')],allergens:[l('Süt','Milk')]}
];
const ids=new Set(RECIPES.map(r=>r.id));
const normalize=(value:string)=>value.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();
export function cleanRecipeFavorites(value:unknown):string[]{
 return Array.isArray(value)?[...new Set(value.filter((id):id is string=>typeof id==='string'&&ids.has(id)))]:[];
}
export function toggleRecipeFavorite(previous:string[],id:string):string[]{
 const clean=cleanRecipeFavorites(previous);if(!ids.has(id))return clean;
 return clean.includes(id)?clean.filter(x=>x!==id):[...clean,id];
}
export function selectRecipes(query:string,category:RecipeCategory|'',favoritesOnly:boolean,favorites:ReadonlySet<string>):Recipe[]{
 const words=normalize(query).split(/\s+/).filter(Boolean);
 return RECIPES.filter(r=>{
  if(category&&r.category!==category||favoritesOnly&&!favorites.has(r.id))return false;
  const haystack=normalize([r.name.tr,r.name.en,RECIPE_CATEGORIES[r.category].tr,RECIPE_CATEGORIES[r.category].en,...r.ingredients.flatMap(x=>[x.name.tr,x.name.en])].join(' '));
  return words.every(w=>haystack.includes(w));
 });
}
export function scaledAmount(amount:number,baseServings:number,servings:number):number{
 if(!Number.isFinite(amount)||amount<=0||!Number.isInteger(baseServings)||baseServings<1||!Number.isInteger(servings)||servings<1||servings>8)throw new RangeError('Invalid recipe quantity');
 return Math.round(amount*servings/baseServings*100)/100;
}
