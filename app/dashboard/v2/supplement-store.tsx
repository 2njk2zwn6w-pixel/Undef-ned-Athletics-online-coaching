"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useEffect, useMemo, useState } from "react";

const SHOP = "https://drsupplement.com.tr";
const PRODUCTS = [
  {
    "name": "Alkalizer Pre-Cardio",
    "category": "Performans",
    "url": "https://drsupplement.com.tr/golden-alkalizer-300-gr-30-servis-mango-aromali",
    "localImage": "/supplements/alkalizer.webp",
    "emoji": "🛍️",
    "detail": "Gold Mango"
  },
  {
    "name": "L-Carnitine 1000 ml",
    "category": "Performans",
    "url": "https://drsupplement.com.tr/golden-l-carnitine-1000-ml-30-servis-special-lime-aromali",
    "localImage": "/supplements/l-carnitine.webp",
    "emoji": "🛍️",
    "detail": "Ice Tea — aromayı kontrol edin"
  },
  {
    "name": "PRE-DR Pre-Workout",
    "category": "Performans",
    "url": "https://drsupplement.com.tr/golden-preworkout-300-gram-30-servis-special-lime-aromali",
    "localImage": "/supplements/pre-workout.webp",
    "emoji": "🛍️",
    "detail": "Gold Lime — aromayı kontrol edin"
  },
  {
    "name": "L-Glutamine 300 g",
    "category": "Amino Asit",
    "url": "https://drsupplement.com.tr/golden-glutamin-300-gram-30-servis-cool-lime-aromali",
    "localImage": "/supplements/glutamine.webp",
    "emoji": "🛍️",
    "detail": "Gold Mandarin — aromayı kontrol edin"
  },
  {
    "name": "BCAA 300 g",
    "category": "Amino Asit",
    "url": "https://drsupplement.com.tr/golden-bcaa-300-gram-30-servis-mullberry-aromali",
    "localImage": "/supplements/bcaa.webp",
    "emoji": "🛍️",
    "detail": "Black Mulberry Lemon"
  },
  {
    "name": "Creatine 300 g",
    "category": "Performans",
    "url": "https://drsupplement.com.tr/golden-creatine-monohidrat-300-gram-100-servis",
    "localImage": "/supplements/creatine.webp",
    "emoji": "🛍️",
    "detail": "Gold Pure"
  },
  {
    "name": "Vegan Protein 900 g",
    "category": "Protein",
    "url": "https://drsupplement.com.tr/golden-whey-900-gr-25-servis-vegan-aromali",
    "localImage": "/supplements/vegan-protein.webp",
    "emoji": "🛍️",
    "detail": "Gold Chocolate"
  },
  {
    "name": "Isolated Whey 300 g",
    "category": "Protein",
    "url": "https://drsupplement.com.tr/isolate-whey-300-gr-visne-brownie",
    "localImage": "/supplements/isolate-whey.webp",
    "emoji": "🛍️",
    "detail": "Cherry Brownie"
  },
  {
    "name": "Whey Protein 900 g",
    "category": "Protein",
    "url": "https://drsupplement.com.tr/whey-protein",
    "localImage": "/supplements/whey-protein.webp",
    "emoji": "🛍️",
    "detail": "Chocolate Donut — aromayı kontrol edin"
  },
  {
    "name": "Sporcu Kahvesi 250 g",
    "category": "Beslenme",
    "url": "https://drsupplement.com.tr/dr-supplement-sporcu-kahvesi-250-gr",
    "emoji": "🛍️",
    "detail": "Kahve"
  },
  {
    "name": "Vegetable Mix 300 g",
    "category": "Beslenme",
    "url": "https://detoksfit.com/products/vegetable-mix",
    "localImage": "/supplements/vegetable-mix.jpg",
    "emoji": "🛍️",
    "detail": "Sebze Mix"
  },
  {
    "name": "D-Green Efervesan",
    "category": "Vitamin",
    "url": "https://detoksfit.com/products/d-green-bitkisel-efervesan",
    "localImage": "/supplements/d-green.jpg",
    "emoji": "🛍️",
    "detail": "Yeşil Elma & Limon"
  },
  {
    "name": "Detoksfit Şaset 30",
    "category": "Vitamin",
    "url": "https://detoksfit.com/products/detoksfit-saset",
    "localImage": "/supplements/detoksfit-saset.jpg",
    "emoji": "🛍️",
    "detail": "30 Saşe"
  },
  {
    "name": "Detoksfit Tablet 180",
    "category": "Vitamin",
    "url": "https://detoksfit.com/products/detoksfit-tablet",
    "localImage": "/supplements/detoksfit-tablet.jpg",
    "emoji": "🛍️",
    "detail": "180 Tablet"
  },
  {
    "name": "SuppMeal 1500 g",
    "category": "Beslenme",
    "url": "https://drsupplement.com.tr/suppmeal-ogun-tozu",
    "localImage": "/supplements/suppmeal-ogun-tozu.webp",
    "emoji": "🛍️",
    "detail": "Cookie Crunch — aromayı kontrol edin"
  },
  {
    "name": "Meal Rice 700 g",
    "category": "Beslenme",
    "url": "https://drsupplement.com.tr/rice-meal-700-gr-14-servis-coconut-aromali",
    "localImage": "/supplements/rice-cream.webp",
    "emoji": "🛍️",
    "detail": "Chocolate Donut Cream — aromayı kontrol edin"
  },
  {
    "name": "Citrulline 150 g",
    "category": "Performans",
    "url": "https://drsupplement.com.tr/citrulline-150-gram-150-servis",
    "localImage": "/supplements/citrulline.webp",
    "emoji": "🛍️",
    "detail": "Aromasız"
  },
  {
    "name": "Glow Up Collagen",
    "category": "Beslenme",
    "url": "https://drsupplement.com.tr/glow-up-kolajen-30-servis",
    "localImage": "/supplements/glow-up.webp",
    "emoji": "🛍️",
    "detail": "Collagen"
  },
  {
    "name": "Electrobalance EAA 30 Servis",
    "category": "Amino Asit",
    "url": "https://drsupplement.com.tr/electrobalance-eaa-30-servis",
    "localImage": "/supplements/electrobalance-eaa.webp",
    "emoji": "🛍️",
    "detail": "Royal Pear / Royal Peach"
  },
  {
    "name": "Arginine 300 g",
    "category": "Amino Asit",
    "url": "https://drsupplement.com.tr/arginine-300-gram-lime-aromali",
    "localImage": "/supplements/arginine.webp",
    "emoji": "🛍️",
    "detail": "Gold Lime"
  },
  {
    "name": "Testomaxx",
    "category": "Performans",
    "url": "https://drsupplement.com.tr/testomaxx-man-power-30-servis",
    "emoji": "🛍️",
    "detail": "Male Performance"
  },
  {
    "name": "Rebound 150 g",
    "category": "Performans",
    "url": "https://drsupplement.com.tr/rebound-post-workout-30-servis",
    "localImage": "/supplements/rebound-post-workout.webp",
    "emoji": "🛍️",
    "detail": "Recovery"
  }
];
const categories=["Tümü","Protein","Performans","Amino Asit","Beslenme","Vitamin"];
type Product = (typeof PRODUCTS)[number];
function ProductCard({p}:{p:Product}){
 const ui=useUiLanguage();

  const fallback: string | null = "image" in p && typeof p.image === "string" ? p.image : null;
  const localImage: string | null = "localImage" in p && typeof p.localImage === "string" ? p.localImage : null;
  const [localFailed,setLocalFailed]=useState(false);
  const [image,setImage]=useState<string|null>(fallback);
  const [failed,setFailed]=useState(false);
  const isCategory=/\/(tum-urunler|dr-supplement-urunleri|herbina-urunleri|pages\/[^/]+)$/.test(p.url);
  useEffect(()=>{
    if(isCategory)return;
    let active=true;
    const slug=new URL(p.url).pathname;
    fetch("/api/supplement-image?slug="+encodeURIComponent(slug)+"&store="+(new URL(p.url).hostname === "detoksfit.com" ? "detoksfit" : "drsupplement"),{cache:"force-cache"})
      .then(r=>r.ok?r.json():null).then(data=>{if(active && typeof data?.image==="string" && /^https:\/\//.test(data.image)){setImage(data.image);setFailed(false);}})
      .catch(()=>{});
    return ()=>{active=false;};
  },[isCategory,p.url]);
  return <article style={{border:"1px solid #ffffff22",borderRadius:18,padding:16,background:"linear-gradient(160deg,#222,#111)",display:"flex",flexDirection:"column",gap:10}}>
    <div style={{height:230,display:"grid",placeItems:"center",background:"linear-gradient(135deg,#242018,#383020)",borderRadius:12,fontSize:56,overflow:"hidden"}}>
      {localImage&&!localFailed ? <img src={localImage} alt={p.name+ui(" - orijinal ürün fotoğrafı")} loading="lazy" onError={()=>setLocalFailed(true)} style={{width:"100%",height:"100%",objectFit:"contain",padding:12,boxSizing:"border-box",background:"#fff"}}/> : image&&!failed ? <img src={image} alt={p.name+ui(" - sponsor ürün görseli")} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)} style={{width:"100%",height:"100%",objectFit:"contain",padding:12,boxSizing:"border-box",background:"#fff"}}/> : <span aria-hidden="true">{p.emoji}</span>}
    </div>
    <span style={{color:"#c9a85d",fontSize:11,fontWeight:800,textTransform:"uppercase"}}>{p.category}</span>
    <h3 style={{margin:0,fontSize:18}}>{p.name}</h3>
    <p style={{margin:0,opacity:.7,fontSize:13,flex:1}}>{p.detail}</p>
    <a href={p.url} target="_blank" rel="noopener noreferrer" className="v2-button secondary" style={{textAlign:"center"}}>{isCategory?ui("Kategoriyi incele ↗"):ui("Ürünü incele ↗")}</a>
  </article>;
}
export default function SupplementStore(){
 const ui=useUiLanguage();

  const [filter,setFilter]=useState("Tümü");
  const products=useMemo(()=>PRODUCTS.filter(p=>filter==="Tümü"||p.category===filter),[filter]);
  return <section style={{display:"grid",gap:20}}>
    <div style={{border:"1px solid #c6a45b66",borderRadius:20,padding:"24px 20px",background:"linear-gradient(135deg,#171717,#302817 85%,#171717)"}}>
      <p style={{color:"#cba955",fontWeight:800,letterSpacing:2,fontSize:12,margin:"0 0 8px"}}>{""+ui("UNDEFINED ATHLETICS · RESMÎ MAĞAZALAR")+""}</p>
      <h2 style={{fontSize:"clamp(24px,5vw,34px)",margin:"0 0 10px"}}>{""+ui("Alışveriş · 22 Ürün")+""}</h2>
      <p style={{color:"#ded9cb",margin:"0 0 14px"}}>{""+ui("Seçili 22 ürünü incele. Ürün bağlantıları Doctor Supplement ve Detoksfit resmî mağazalarında açılır.")+""}</p>
      <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:10}}>
        <span style={{border:"1px dashed #d4b46c",borderRadius:10,padding:"10px 16px",fontWeight:800,fontSize:21,color:"#f0d188"}}>ALB10</span>
        <button type="button" className="v2-button secondary" onClick={()=>navigator.clipboard?.writeText("ALB10")}>{""+ui("Kodu kopyala")+""}</button>
        <a className="v2-button" href={SHOP} target="_blank" rel="noopener noreferrer">{""+ui("Sponsor mağazasına git ↗")+""}</a>
      </div>
      <p style={{fontSize:12,opacity:.7,margin:"12px 0 0"}}>{""+ui("İndirim kodunu ödeme sırasında kullanabilirsin. Kampanya koşulları sponsorun sitesine tabidir.")+""}</p>
    </div>
    <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{categories.map(c=><button key={c} type="button" onClick={()=>setFilter(c)} aria-pressed={filter===c} className={filter===c?"v2-button":"v2-button secondary"}>{c}</button>)}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,210px),1fr))",gap:14}}>
      {products.map(p=><ProductCard key={p.name} p={p}/>)}
    </div>
    <p style={{opacity:.65,fontSize:12}}>{""+ui("Ürün ve stok bilgileri için markanın resmî sayfası esas alınır. Mevcut yerel görseller önceliklidir. Yerel görsel bulunamazsa uygun resmî ürün görseli denenir; erişilemiyorsa simge gösterilir. Otomatik fiyat ve stok senkronizasyonu henüz bağlı değildir.")+""}</p>
  </section>;
}

