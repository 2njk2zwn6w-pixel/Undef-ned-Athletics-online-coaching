import type {Language} from './language';
import nutrients from './recipe-nutrients.json';
type Localized = Record<Language,string>;
export type RecipeCategory = 'breakfast'|'main'|'snack'|'dessert';
export type Nutrition = {kcal:number;protein:number;carbs:number;fat:number};
export type Ingredient = {amount:number;unit:Localized;name:Localized;foodKey:keyof typeof nutrients};
export type Recipe = {id:string;category:RecipeCategory;name:Localized;minutes:number;servings:number;ingredients:Ingredient[];steps:Localized[];allergens:Localized[]};
const l=(tr:string,en:string):Localized=>({tr,en});
const g=l('g','g'),ml=l('ml','ml'),piece=l('adet','piece(s)'),tsp=l('çay kaşığı','tsp');
const i=(amount:number,unit:Localized,tr:string,en:keyof typeof nutrients):Ingredient=>({amount,unit,name:l(tr,en),foodKey:en});
export const RECIPE_CATEGORIES:Record<RecipeCategory,Localized>={
 breakfast:l('Kahvaltı','Breakfast'),main:l('Ana öğün','Main meal'),snack:l('Ara öğün','Snack'),dessert:l('Tatlı','Dessert')
};
export const RECIPE_FAVORITES_KEY='undefined-coaching.staging.recipe-favorites.v1';
export const RECIPES:Recipe[]=[
 {id:'banana-oats',category:'breakfast',name:l('Muzlu yulaf kasesi','Banana oat bowl'),minutes:10,servings:1,
 ingredients:[i(60,g,'yulaf ezmesi','rolled oats'),i(200,ml,'tam yağlı süt','whole milk'),i(1,piece,'muz','banana'),i(10,g,'fıstık ezmesi','peanut butter')],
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
 ingredients:[i(250,g,'haşlanmış süzülmüş nohut','cooked drained chickpeas'),i(150,g,'salatalık','cucumber'),i(150,g,'domates','tomato'),i(40,g,'beyaz peynir','white cheese'),i(2,tsp,'zeytinyağı','olive oil'),i(1,piece,'limon suyu (1 limondan)','lemon juice')],
 steps:[l('Sebzeleri yıka ve doğra.','Wash and chop vegetables.'),l('Nohut ve peynirle karıştır.','Mix with chickpeas and cheese.'),l('Zeytinyağı ve limon suyu ekleyip servis et.','Dress with olive oil and lemon juice and serve.')],allergens:[l('Süt','Milk')]},
 {id:'yogurt-fruit',category:'snack',name:l('Yoğurtlu meyve kasesi','Yogurt fruit bowl'),minutes:5,servings:1,
 ingredients:[i(200,g,'sade yoğurt','plain yogurt'),i(100,g,'çilek','strawberries'),i(20,g,'ceviz','walnuts')],
 steps:[l('Çilekleri yıka ve dilimle.','Wash and slice strawberries.'),l('Yoğurdu kaseye al, çilek ve cevizi ekle.','Spoon yogurt into a bowl and top with strawberries and walnuts.')],allergens:[l('Süt','Milk'),l('Ceviz','Tree nuts (walnuts)')]},
 {id:'banana-smoothie',category:'snack',name:l('Muzlu kefir smoothie','Banana kefir smoothie'),minutes:5,servings:1,
 ingredients:[i(250,ml,'az yağlı sade kefir','low-fat plain kefir'),i(1,piece,'muz','banana'),i(20,g,'yulaf ezmesi','rolled oats')],
 steps:[l('Tüm malzemeleri blendera al.','Place all ingredients in a blender.'),l('Pürüzsüz olana kadar karıştır ve soğuk servis et.','Blend until smooth and serve cold.')],allergens:[l('Süt','Milk'),l('Yulaf (gluten çapraz teması olabilir)','Oats (possible gluten cross-contact)')]},
 {id:'cocoa-rice',category:'dessert',name:l('Kakaolu pirinç kreması','Cocoa cream of rice'),minutes:12,servings:1,
 ingredients:[i(50,g,'pirinç unu','rice flour'),i(250,ml,'tam yağlı süt','whole milk'),i(5,g,'kakao','cocoa powder'),i(1,piece,'muz','banana')],
 steps:[l('Pirinç unu, kakao ve sütü soğukken tencerede çırp.','Whisk rice flour, cocoa and milk together in a cold saucepan.'),l('Orta-kısık ateşte sürekli karıştırarak koyulaşana kadar pişir.','Cook over medium-low heat, stirring until thickened.'),l('Kaseye alıp dilimlenmiş muzla servis et.','Serve in a bowl with sliced banana.')],allergens:[l('Süt','Milk')]},
 {id:'apple-overnight-oats',category:'breakfast',name:l('Elmalı geceden yulaf','Apple overnight oats'),minutes:10,servings:1,
 ingredients:[i(60,g,'yulaf ezmesi','rolled oats'),i(150,g,'sade yoğurt','plain yogurt'),i(100,ml,'tam yağlı süt','whole milk'),i(1,piece,'elma','apple'),i(2,g,'toz tarçın','ground cinnamon')],
 steps:[l('Yulaf, yoğurt, süt ve tarçını kapaklı bir kavanozda karıştır.','Mix oats, yogurt, milk and cinnamon in a lidded jar.'),l('Elmayı yıka, doğra ve üzerine ekle.','Wash and chop apple and add it on top.'),l('Buzdolabında gece boyunca beklet, soğuk tüket.','Refrigerate overnight and serve cold.')],allergens:[l('Süt','Milk'),l('Yulaf (gluten çapraz teması olabilir)','Oats (possible gluten cross-contact)')]},
 {id:'banana-pancakes',category:'breakfast',name:l('Muzlu yulaf pankek','Banana oat pancakes'),minutes:20,servings:2,
 ingredients:[i(100,g,'yulaf ezmesi','rolled oats'),i(2,piece,'yumurta','eggs'),i(2,piece,'muz','banana'),i(50,ml,'tam yağlı süt','whole milk'),i(1,tsp,'zeytinyağı','olive oil')],
 steps:[l('Muzun yarısını ez; yulaf, süt ve yumurta ile karıştır.','Mash half of the banana amount and mix with oats, milk and eggs.'),l('Tavayı yağla, küçük pankekler halinde iki yüzünü tamamen pişir.','Oil a pan and cook small pancakes fully on both sides.'),l('Kalan muzu dilimleyip pankeklerin üzerinde servis et.','Slice remaining banana and serve on top.')],allergens:[l('Yumurta','Egg'),l('Süt','Milk'),l('Yulaf (gluten çapraz teması olabilir)','Oats (possible gluten cross-contact)')]},
 {id:'lentil-bulgur',category:'main',name:l('Mercimekli bulgur kasesi','Lentil and bulgur bowl'),minutes:20,servings:2,
 ingredients:[i(250,g,'haşlanmış mercimek','cooked lentils'),i(250,g,'pişmiş bulgur','cooked bulgur'),i(100,g,'havuç','carrots'),i(15,g,'maydanoz','parsley'),i(2,tsp,'zeytinyağı','olive oil')],
 steps:[l('Havucu yıkayıp küçük doğra ve yağda yumuşat.','Wash and dice carrot, then sauté in oil.'),l('Pişmiş bulgur ve mercimeği ekleyip ısıt.','Add cooked bulgur and lentils and heat through.'),l('Doğranmış maydanozla servis et.','Serve topped with chopped parsley.')],allergens:[l('Buğday (gluten)','Wheat (gluten)')]},
 {id:'turkey-wrap',category:'main',name:l('Hindi dürüm','Turkey wrap'),minutes:15,servings:1,
 ingredients:[i(120,g,'pişmiş hindi göğsü','cooked turkey breast'),i(60,g,'tam buğday lavaş','whole-wheat tortilla'),i(50,g,'marul','lettuce'),i(60,g,'domates','tomato'),i(40,g,'sade yoğurt','plain yogurt')],
 steps:[l('Lavaşın üzerine yoğurdu sür.','Spread yogurt on the tortilla.'),l('Yıkanmış marul, doğranmış domates ve pişmiş hindi dilimlerini ekle.','Add washed lettuce, chopped tomato and cooked turkey slices.'),l('Sıkıca sar, ikiye kes ve servis et.','Roll tightly, cut in half and serve.')],allergens:[l('Buğday (gluten)','Wheat (gluten)'),l('Süt','Milk')]},
 {id:'tuna-potato',category:'main',name:l('Ton balıklı patates salatası','Tuna potato salad'),minutes:15,servings:2,
 ingredients:[i(200,g,'suda konserve ton balığı (süzülmüş)','canned tuna in water, drained'),i(300,g,'haşlanmış patates','boiled potatoes'),i(150,g,'salatalık','cucumber'),i(150,g,'domates','tomato'),i(2,tsp,'zeytinyağı','olive oil')],
 steps:[l('Pişmiş patatesi ve yıkanmış sebzeleri doğra.','Dice boiled potatoes and washed vegetables.'),l('Konserve ton balığının suyunu süzüp sebzelere ekle.','Drain canned tuna and add to vegetables.'),l('Zeytinyağıyla karıştırıp servis et.','Toss with olive oil and serve.')],allergens:[l('Balık','Fish')]},
 {id:'hummus-toast',category:'snack',name:l('Humuslu ekmek ve havuç','Hummus toast and carrots'),minutes:10,servings:1,
 ingredients:[i(80,g,'humus','hummus'),i(70,g,'tam buğday ekmeği','whole-wheat bread'),i(100,g,'havuç','carrots')],
 steps:[l('Ekmeği dilimleyip kızart.','Slice and toast the bread.'),l('Humusu ekmeğe sür, yıkanmış havucu çubuk doğra.','Spread hummus on bread and cut washed carrot into sticks.'),l('Birlikte servis et.','Serve together.')],allergens:[l('Buğday (gluten)','Wheat (gluten)'),l('Susam (humus içeriğini kontrol et)','Sesame (check hummus ingredients)')]},
 {id:'apple-almond-yogurt',category:'snack',name:l('Elma, badem ve yoğurt','Apple, almonds and yogurt'),minutes:5,servings:1,
 ingredients:[i(1,piece,'elma','apple'),i(200,g,'sade yoğurt','plain yogurt'),i(25,g,'badem','almonds')],
 steps:[l('Elmayı yıkayıp dilimle.','Wash and slice apple.'),l('Yoğurt ve bademle birlikte servis et.','Serve with yogurt and almonds.')],allergens:[l('Süt','Milk'),l('Badem','Tree nuts (almonds)')]},
 {id:'chocolate-chia',category:'dessert',name:l('Kakaolu chia pudingi','Chocolate chia pudding'),minutes:10,servings:2,
 ingredients:[i(300,g,'sade yoğurt','plain yogurt'),i(100,ml,'tam yağlı süt','whole milk'),i(40,g,'chia tohumu','chia seeds'),i(10,g,'kakao','cocoa powder'),i(100,g,'ahududu','raspberries')],
 steps:[l('Yoğurt, süt, chia ve kakaoyu karıştır.','Mix yogurt, milk, chia and cocoa.'),l('Kapalı kapta buzdolabında en az dört saat kıvam almasını bekle.','Refrigerate in a covered container for at least four hours until thickened.'),l('Yıkanmış ahududuyla servis et.','Serve with washed raspberries.')],allergens:[l('Süt','Milk')]}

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

// Reference energy and macronutrients per 100 g from USDA FoodData Central SR Legacy (April 2018).
// Uses edible medium fruit, large egg, USDA oil tsp and milk/kefir cup mass; values are approximate.
export function nutritionFor(recipe:Recipe,servings:number):Nutrition{
 if(!Number.isInteger(servings)||servings<1||servings>8||recipe.servings<1)throw new RangeError('Invalid serving count');
 const total:Nutrition={kcal:0,protein:0,carbs:0,fat:0};
 for(const ingredient of recipe.ingredients){
  const source=nutrients[ingredient.foodKey];
  if(!source)throw new Error('Missing nutrient record: '+ingredient.foodKey);
  const factor=ingredient.amount*source.gramsPerUnit*servings/recipe.servings/100;
  for(const key of ['kcal','protein','carbs','fat'] as const)total[key]+=source[key]*factor;
 }
 return total;
}
export const NUTRITION_SOURCE='USDA FoodData Central · SR Legacy (2018)';
