"use client";

import { useMemo, useState } from "react";

const SHOP = "https://drsupplement.com.tr";
const PRODUCTS = [
  { name:"Whey Protein",category:"Protein",url:SHOP+"/350-gr-whey-chocolatedonut-aromali",emoji:"🥛",detail:"Protein tozu seçenekleri" },
  { name:"Creatine 300 g",category:"Performans",url:SHOP+"/golden-creatine-monohidrat-300-gram-100-servis",emoji:"💪",detail:"Kreatin ürünleri" },
  { name:"PRE-DR",category:"Performans",url:SHOP+"/golden-preworkout-300-gram-30-servis-special-lime-aromali",emoji:"⚡",detail:"Antrenman öncesi ürünler" },
  { name:"Pirinç Unu 700 g",category:"Beslenme",url:SHOP+"/rice-meal-700-gr-14-servis-coconut-aromali",emoji:"🌾",detail:"Karbonhidrat ürünleri" },
  { name:"Vitamin ve Mineral",category:"Vitamin",url:SHOP+"/tum-urunler",emoji:"☀️",detail:"Vitamin ve mineral ürünleri" },
  { name:"Avantaj Paketleri",category:"Paket",url:SHOP+"/pages/tum-paketler",emoji:"🎁",detail:"Birlikte sunulan ürün paketleri" },
];
const categories=["Tümü","Protein","Performans","Beslenme","Vitamin","Paket"];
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
      {products.map(p=><article key={p.name} style={{border:"1px solid #ffffff22",borderRadius:18,padding:16,background:"linear-gradient(160deg,#222,#111)",display:"flex",flexDirection:"column",gap:10}}>
        <div aria-hidden="true" style={{height:125,display:"grid",placeItems:"center",background:"linear-gradient(135deg,#242018,#383020)",borderRadius:12,fontSize:56}}>{p.emoji}</div>
        <span style={{color:"#c9a85d",fontSize:11,fontWeight:800,textTransform:"uppercase"}}>{p.category}</span>
        <h3 style={{margin:0,fontSize:18}}>{p.name}</h3><p style={{margin:0,opacity:.7,fontSize:13,flex:1}}>{p.detail}</p>
        <a href={p.url} target="_blank" rel="noopener noreferrer" className="v2-button secondary" style={{textAlign:"center"}}>Ürünleri incele ↗</a>
      </article>)}
    </div>
    <p style={{opacity:.65,fontSize:12}}>Ürün ve stok bilgileri için sponsorun resmî sayfası esas alınır. Bu ilk sürüm kategori vitrini; otomatik ürün görseli, fiyat ve stok senkronizasyonu henüz bağlı değildir.</p>
  </section>;
}
