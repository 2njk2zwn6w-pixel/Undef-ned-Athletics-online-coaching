import {normalized} from './security';

export type Movement = {id:string;name:string;muscle:string};
export const muscleLabels:Record<string,string> = {
 Abductors:'Dış bacak',Adductors:'İç bacak',Biceps:'Biceps',Calves:'Baldır',
 Chest:'Göğüs',Core:'Merkez bölge',Forearms:'Ön kol','Front Delts':'Ön omuz',
 Glutes:'Kalça',Hamstrings:'Arka bacak','Hip Flexors':'Kalça fleksörleri',
 Lats:'Kanat','Lower Back':'Bel',Neck:'Boyun',Obliques:'Yan karın',
 Quads:'Ön bacak','Rear Delts':'Arka omuz','Side Delts':'Yan omuz',
 Tibialis:'Ön baldır',Traps:'Trapez',Triceps:'Triceps','Upper Back':'Üst sırt'
};
export const FAVORITES_KEY='undefined-coaching.staging.movement-favorites.v1';
export function cleanFavorites(input:unknown, validIds:ReadonlySet<string>):string[]{
 if(!Array.isArray(input))return [];
 return [...new Set(input.filter((v):v is string=>typeof v==='string'&&validIds.has(v)))];
}
export function toggleFavorite(ids:readonly string[],id:string, validIds:ReadonlySet<string>):string[]{
 if(!validIds.has(id))return [...ids];
 return ids.includes(id)?ids.filter(v=>v!==id):[...ids,id];
}
export function selectMovements(catalog:readonly Movement[], query:string, muscle:string, onlyFavorites:boolean, favoriteIds:ReadonlySet<string>):Movement[]{
 const tokens=normalized(query).split(/\s+/).filter(Boolean);
 return catalog.filter(e=>{
  if((muscle&&e.muscle!==muscle)||(onlyFavorites&&!favoriteIds.has(e.id)))return false;
  const searchable=normalized(e.name+' '+e.muscle+' '+(muscleLabels[e.muscle]||''));
  return tokens.every(t=>searchable.includes(t));
 });
}
