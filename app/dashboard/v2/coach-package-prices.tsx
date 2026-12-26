"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";
import {useCallback,useEffect,useState} from "react";
import {createClient} from "@/utils/supabase/client";

type Plan="month1"|"month3"|"month6"|"month12";
type Level="standard"|"advanced";
type Price={plan_code:Plan;coaching_level:Level;amount_try:number};
type Catalog={coach_id:string;coach_name:string;prices:Price[]};
const terms:{code:Plan;label:string}[]=[
 {code:"month1",label:"1 Ay"},{code:"month3",label:"3 Ay"},{code:"month6",label:"6 Ay"},{code:"month12",label:"12 Ay"}
];
const money=(amount:number)=>new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY",maximumFractionDigits:0}).format(amount);

export default function CoachPackagePrices(){
 const ui=useUiLanguage();

 const [catalog,setCatalog]=useState<Catalog|null>(null);
 const [inputs,setInputs]=useState<Record<string,string>>({});
 const [saving,setSaving]=useState<string|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const load=useCallback(async()=>{
  const {data,error:rpcError}=await createClient().rpc("ua_coach_price_catalog");
  if(rpcError)throw rpcError;
  const next=data as Catalog;
  if(!Array.isArray(next?.prices))throw new Error("Fiyat listesi okunamadı.");
  setCatalog(next);
  setInputs(Object.fromEntries(next.prices.map(p=>[p.plan_code+":"+p.coaching_level,String(p.amount_try)])));
 },[]);
 useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:"Paketler yüklenemedi."));},[load]);
 async function save(p:Price){
  const key=p.plan_code+":"+p.coaching_level;
  const value=Number(inputs[key]);
  if(!Number.isSafeInteger(value)||value<500||value>1000000){
   setError("Fiyat tam sayı olarak 500 ile 1.000.000 TL arasında olmalı.");return;
  }
  setSaving(key);setError("");setNotice("");
  try{
   const {error:rpcError}=await createClient().rpc("ua_set_coach_package_price",{p_plan:p.plan_code,p_level:p.coaching_level,p_amount:value});
   if(rpcError)throw rpcError;
   await load();
   setNotice("Fiyat kaydedildi. Öğrencilerin yeni başvurularında bu fiyat kullanılacak.");
  }catch(e){setError(e instanceof Error?e.message:"Fiyat kaydedilemedi.");}
  finally{setSaving(null);}
 }
 return <section className="v2-card" aria-label={ui("Koç eğitim paketleri ve fiyatları")}>
  <div className="v2-section-heading"><h2>{""+ui("Paketlerim ve Fiyatlarım")+""}</h2><span style={{color:"#d4b77c",fontSize:12}}>{""+ui("SADECE BENİM KOÇLUK FİYATLARIM")+""}</span></div>
  <p className="v2-muted">{""+ui("Normal ve İleri Seviye paketlerini ayrı ayrı belirle. Fiyatların yalnızca senin öğrencilerine gösterilir. Başka koçların fiyatları etkilenmez.")+""}</p>
  {!catalog?<p className="v2-muted">{""+ui("Fiyatlar yükleniyor…")+""}</p>:<div style={{display:"grid",gap:14}}>
   {terms.map(({code,label})=><article key={code} style={{border:"1px solid #d4b77c35",borderRadius:15,padding:15,display:"grid",gap:12}}>
    <strong style={{color:"#e2c58d"}}>{label.toLocaleUpperCase("tr-TR")}</strong>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(175px,1fr))",gap:12}}>
     {(["standard","advanced"] as Level[]).map(level=>{
      const item=catalog.prices.find(p=>p.plan_code===code&&p.coaching_level===level);
      if(!item)return null;
      const key=code+":"+level;
      return <div key={key} style={{display:"grid",gap:7}}>
       <label className="v2-field" htmlFor={"price-"+key}>{level==="standard"?ui("Normal"):ui("İleri Seviye")} (TL)</label>
       <input id={"price-"+key} type="number" min={500} max={1000000} step={1} className="v2-input"
        value={inputs[key]??""} disabled={saving!==null} onChange={e=>setInputs(old=>({...old,[key]:e.target.value}))}/>
       <button type="button" className="v2-button secondary" disabled={saving!==null||Number(inputs[key])===item.amount_try}
        onClick={()=>void save(item)}>{saving===key?ui("Kaydediliyor…"): ui("Fiyatı Kaydet")}</button>
       <small className="v2-muted">{""+ui("Güncel:")+" "}{money(item.amount_try)}</small>
      </div>;
     })}
    </div>
   </article>)}
  </div>}
  {notice&&<p role="status" style={{color:"#d4b77c"}}>{ui(notice)}</p>}
  {error&&<p role="alert" className="v2-error">{ui(error)}</p>}
 </section>;
}

