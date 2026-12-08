"use client";

import { useEffect, useMemo, useState } from "react";

const SHOP = "https://drsupplement.com.tr";
const PRODUCTS = [
  { name:"Whey Protein",category:"Protein",url:SHOP+"/350-gr-whey-chocolatedonut-aromali",image:"https://cdn.myikas.com/images/5acc350f-22b2-45be-901f-346289a7a1df/de88d985-bfad-4541-8822-d2230c017e8e/3840/mockup.webp",localImage:"/supplements/whey-protein.webp",emoji:"🥛",detail:"Protein tozu seçenekleri" },
  { name:"Creatine 300 g",category:"Performans",url:SHOP+"/golden-creatine-monohidrat-300-gram-100-servis",image:"https://cdn.myikas.com/images/5acc350f-22b2-45be-901f-346289a7a1df/1fc82df0-2660-4e19-8275-7c2c32728b84/3840/creatin1.webp",localImage:"/supplements/creatine.webp",emoji:"💪",detail:"Kreatin ürünleri" },
  { name:"PRE-DR",category:"Performans",url:SHOP+"/golden-preworkout-300-gram-30-servis-special-lime-aromali",image:"https://cdn.myikas.com/images/5acc350f-22b2-45be-901f-346289a7a1df/ebfe9ca8-1029-4590-871e-b7fc0afb43ec/3840/chatgpt-image-9-agu-2026-09-58-02.webp",localImage:"/supplements/pre-workout.webp",emoji:"⚡",detail:"Antrenman öncesi ürünler" },
  { name:"Pirinç Unu 700 g",category:"Beslenme",url:SHOP+"/rice-meal-700-gr-14-servis-coconut-aromali",image:"https://cdn.myikas.com/images/5acc350f-22b2-45be-901f-346289a7a1df/070bbd84-ed7a-40a6-83aa-098f80b756c7/3840/cikolata.webp",localImage:"/supplements/rice-cream.webp",emoji:"🌾",detail:"Karbonhidrat ürünleri" },
  { name:"Vitamin ve Mineral",category:"Vitamin",url:SHOP+"/tum-urunler",emoji:"☀️",detail:"Vitamin ve mineral ürünleri" },
  { name:"Avantaj Paketleri",category:"Paket",url:SHOP+"/pages/tum-paketler",emoji:"🎁",detail:"Birlikte sunulan ürün paketleri" },
  { name:"Isolate Whey",category:"Protein",url:SHOP+"/isolate-whey-300-gr-visne-brownie",localImage:"/supplements/isolate-whey.webp",emoji:"🥛",detail:"İzole protein seçenekleri" },
  { name:"Vegan Protein",category:"Protein",url:SHOP+"/golden-whey-900-gr-25-servis-vegan-aromali",localImage:"/supplements/vegan-protein.webp",emoji:"🌱",detail:"Bitkisel protein seçenekleri" },
  { name:"BCAA 4:1:1",category:"Amino Asit",url:SHOP+"/golden-bcaa-300-gram-30-servis-mullberry-aromali",localImage:"/supplements/bcaa.webp",emoji:"💧",detail:"BCAA 300 g" },
  { name:"Glutamin 300 g",category:"Amino Asit",url:SHOP+"/golden-glutamin-300-gram-30-servis-cool-lime-aromali",localImage:"/supplements/glutamine.webp",emoji:"🧪",detail:"Glutamin ürünleri" },
  { name:"Electrobalance EAA",category:"Amino Asit",url:SHOP+"/electrobalance-eaa-30-servis",localImage:"/supplements/electrobalance-eaa.webp",emoji:"💦",detail:"EAA ve elektrolit" },
  { name:"Sitrülin 150 g",category:"Performans",url:SHOP+"/citrulline-150-gram-150-servis",localImage:"/supplements/citrulline.webp",emoji:"⚡",detail:"Sitrülin ürünleri" },
  { name:"L-Carnitine 1000 ml",category:"Performans",url:SHOP+"/golden-l-carnitine-1000-ml-30-servis-special-lime-aromali",localImage:"/supplements/l-carnitine.webp",emoji:"🏃",detail:"L-karnitin seçenekleri" },
  { name:"Glycerol",category:"Performans",url:SHOP+"/glycerol-30-servis-aromasiz",localImage:"/supplements/glycerol.webp",emoji:"💧",detail:"Gliserol ürünleri" },
  { name:"Rebound Post-Workout",category:"Performans",url:SHOP+"/rebound-post-workout-30-servis",localImage:"/supplements/rebound-post-workout.webp",emoji:"🔄",detail:"Antrenman sonrası ürün" },
  { name:"Suppmeal Öğün Tozu",category:"Beslenme",url:SHOP+"/suppmeal-ogun-tozu",localImage:"/supplements/suppmeal-ogun-tozu.webp",emoji:"🥣",detail:"Öğün tozu seçenekleri" },
  { name:"Mass Hack Carboeffect+",category:"Beslenme",url:SHOP+"/mass-hack-carboeffect-20-servis",localImage:"/supplements/mass-hack-carboeffect.webp",emoji:"🌾",detail:"Karbonhidrat ürünü" },
  { name:"Magnezyum Sitrat + B6",category:"Vitamin",url:SHOP+"/tum-urunler",emoji:"☀️",detail:"Magnezyum seçenekleri" },
  { name:"Herbina D3K2",category:"Vitamin",url:SHOP+"/herbina-d3k2",localImage:"/supplements/herbina-d3k2.webp",emoji:"☀️",detail:"D3 ve K2 vitamini" },
  { name:"Omega-3 (GrimSupps)",category:"Vitamin",url:SHOP+"/tum-urunler",emoji:"🐟",detail:"Omega-3 ürünleri" },
  { name:"Herbina Multivitamin",category:"Vitamin",url:SHOP+"/herbina-multivitamin-mineral-tablet",emoji:"💊",detail:"Multivitamin ürünleri" },
  { name:"Herbina Milk Thistle",category:"Vitamin",url:SHOP+"/herbina-milk-thistle---deve-dikeni--enginar--karahindiba-ekstresi-90-kapsul",localImage:"/supplements/herbina-milk-thistle.webp",emoji:"🌿",detail:"Bitkisel içerikli ürün" },
  { name:"Whey + Creatine Paketi",category:"Paket",url:SHOP+"/900-gr-whey-300-gr-creatine-paketi",localImage:"/supplements/whey-creatine-paketi.webp",emoji:"🎁",detail:"Protein ve kreatin paketi" },
  { name:"Sporcu Kahvesi",category:"Beslenme",url:SHOP+"/dr-supplement-urunleri",localImage:"/supplements/sporcu-kahvesi.webp",emoji:"☕",detail:"Sporcu kahvesi ürünü" },
  { name:"Arginine",category:"Amino Asit",url:SHOP+"/dr-supplement-urunleri",localImage:"/supplements/arginine.webp",emoji:"⚡",detail:"L-arjinin" },
  { name:"Alkalizer",category:"Performans",url:SHOP+"/dr-supplement-urunleri",localImage:"/supplements/alkalizer.webp",emoji:"🥭",detail:"Gold Mango" },
  { name:"Glow Up",category:"Beslenme",url:SHOP+"/dr-supplement-urunleri",localImage:"/supplements/glow-up.webp",emoji:"✨",detail:"Glow Up ürünü" },
  { name:"Whey Rice Paketi",category:"Paket",url:SHOP+"/pages/tum-paketler",emoji:"🎁",detail:"Protein ve pirinç unu paketi" },
];
const categories=["Tümü","Protein","Performans","Amino Asit","Beslenme","Vitamin","Paket"];
type Product = (typeof PRODUCTS)[number];
function ProductCard({p}:{p:Product}){
  const fallback=("image" in p && p.image) ? p.image : null;
  const localImage=("localImage" in p && p.localImage) ? p.localImage : null;
  const [localFailed,setLocalFailed]=useState(false);
  const [image,setImage]=useState<string|null>(fallback);
  const [failed,setFailed]=useState(false);
  const isCategory=/\/(tum-urunler|dr-supplement-urunleri|herbina-urunleri|pages\/[^/]+)$/.test(p.url);
  useEffect(()=>{
    if(isCategory)return;
    let active=true;
    const slug=new URL(p.url).pathname;
    fetch("/api/supplement-image?slug="+encodeURIComponent(slug),{cache:"force-cache"})
      .then(r=>r.ok?r.json():null).then(data=>{if(active && typeof data?.image==="string" && /^https:\/\//.test(data.image)){setImage(data.image);setFailed(false);}})
      .catch(()=>{});
    return ()=>{active=false;};
  },[isCategory,p.url]);
  return <article style={{border:"1px solid #ffffff22",borderRadius:18,padding:16,background:"linear-gradient(160deg,#222,#111)",display:"flex",flexDirection:"column",gap:10}}>
    <div style={{height:230,display:"grid",placeItems:"center",background:"linear-gradient(135deg,#242018,#383020)",borderRadius:12,fontSize:56,overflow:"hidden"}}>
      {localImage&&!localFailed ? <img src={localImage} alt={p.name+" - orijinal ürün fotoğrafı"} loading="lazy" onError={()=>setLocalFailed(true)} style={{width:"100%",height:"100%",objectFit:"contain",padding:12,boxSizing:"border-box",background:"#fff"}}/> : image&&!failed ? <img src={image} alt={p.name+" - sponsor ürün görseli"} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)} style={{width:"100%",height:"100%",objectFit:"contain",padding:12,boxSizing:"border-box",background:"#fff"}}/> : <span aria-hidden="true">{p.emoji}</span>}
    </div>
    <span style={{color:"#c9a85d",fontSize:11,fontWeight:800,textTransform:"uppercase"}}>{p.category}</span>
    <h3 style={{margin:0,fontSize:18}}>{p.name}</h3>
    <p style={{margin:0,opacity:.7,fontSize:13,flex:1}}>{p.detail}</p>
    <a href={p.url} target="_blank" rel="noopener noreferrer" className="v2-button secondary" style={{textAlign:"center"}}>{isCategory?"Kategoriyi incele ↗":"Ürünü incele ↗"}</a>
  </article>;
}
export default function SupplementStore(){
  const [filter,setFilter]=useState("Tümü");
  const products=useMemo(()=>PRODUCTS.filter(p=>filter==="Tümü"||p.category===filter),[filter]);
  return <section style={{display:"grid",gap:20}}>
    <div style={{border:"1px solid #c6a45b66",borderRadius:20,padding:"24px 20px",background:"linear-gradient(135deg,#171717,#302817 85%,#171717)"}}>
      <p style={{color:"#cba955",fontWeight:800,letterSpacing:2,fontSize:12,margin:"0 0 8px"}}>UNDEFINED ATHLETICS × DR SUPPLEMENT</p>
      <h2 style={{fontSize:"clamp(24px,5vw,34px)",margin:"0 0 10px"}}>Supplement Store</h2>
      <p style={{color:"#ded9cb",margin:"0 0 14px"}}>Sponsor mağazamızdaki ürünleri keşfet. Satın alma işlemleri Dr. Supplement'in resmî sitesinde tamamlanır.</p>
      <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:10}}>
        <span style={{border:"1px dashed #d4b46c",borderRadius:10,padding:"10px 16px",fontWeight:800,fontSize:21,color:"#f0d188"}}>ALB10</span>
        <button type="button" className="v2-button secondary" onClick={()=>navigator.clipboard?.writeText("ALB10")}>Kodu kopyala</button>
        <a className="v2-button" href={SHOP} target="_blank" rel="noopener noreferrer">Sponsor mağazasına git ↗</a>
      </div>
      <p style={{fontSize:12,opacity:.7,margin:"12px 0 0"}}>İndirim kodunu ödeme sırasında kullanabilirsin. Kampanya koşulları sponsorun sitesine tabidir.</p>
    </div>
    <div style={{display:"flex",flexWrap:"wrap",gap:8}}>{categories.map(c=><button key={c} type="button" onClick={()=>setFilter(c)} aria-pressed={filter===c} className={filter===c?"v2-button":"v2-button secondary"}>{c}</button>)}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,210px),1fr))",gap:14}}>
      {products.map(p=><ProductCard key={p.name} p={p}/>)}
    </div>
    <p style={{opacity:.65,fontSize:12}}>Ürün ve stok bilgileri için sponsorun resmî sayfası esas alınır. Ürün kartları mevcutsa sponsorun resmî ürün sayfasındaki görseli otomatik yükler. Yerel fotoğraf yüklenemezse resmî sponsor sayfası görseli denenir; o da erişilemezse kategori simgesi gösterilir. Bazı kartlar doğrudan ürün yerine resmî kategori sayfasını açar. Otomatik fiyat ve stok senkronizasyonu henüz bağlı değildir.</p>
  </section>;
}
