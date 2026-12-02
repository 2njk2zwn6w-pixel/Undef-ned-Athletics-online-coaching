"use client";

import {useCallback,useEffect,useMemo,useState} from "react";
import {createClient} from "@/utils/supabase/client";
import styles from "./character.module.css";

type Origin="iron"|"void"|"crown";
type Slot="head"|"shoulder"|"chest"|"hand"|"leg"|"boot"|"weapon"|"aura"|"title";
type Item={code:string;name:string;slot:Slot;origin:string;rarity:string;boss_code:string|null;min_workouts:number;unlocked:boolean};
type Character={origin:Origin;skin:string;hair:string;build:string;equipped:Record<string,string>};
type Inventory={workouts:number;items:Item[];character:Character|null};
const ORIGINS:{id:Origin;name:string;description:string}[]=[
 {id:"iron",name:"Iron Disciple",description:"Disiplinin demirden mirası"},
 {id:"void",name:"Void Runner",description:"Boşluğun içinden doğan irade"},
 {id:"crown",name:"Crowned Ascendant",description:"Taç, yalnızca emeğe boyun eğer"}
];
const SLOT_NAMES:Record<Slot,string>={head:"Başlık",shoulder:"Omuz",chest:"Zırh",hand:"Eldiven",leg:"Bacak",boot:"Bot",weapon:"Silah",aura:"Aura",title:"Unvan"};
const SLOTS=Object.keys(SLOT_NAMES) as Slot[];
const defaultCharacter:Character={origin:"iron",skin:"bronze",hair:"short",build:"athletic",equipped:{}};
const OPTIONS={
 skin:[["light","Açık"],["bronze","Bronz"],["deep","Koyu"]],
 hair:[["short","Kısa"],["fade","Fade"],["long","Uzun"],["shaved","Kazınmış"]],
 build:[["athletic","Atletik"],["power","Güçlü"],["lean","Çevik"]]
} as const;
const rarityLabel:Record<string,string>={common:"Başlangıç",rare:"Nadir",epic:"Epik",legendary:"Efsanevi"};
export function CharacterPanel({userId,active}:{userId:string;active:boolean}){
 const [inventory,setInventory]=useState<Inventory|null>(null);
 const [character,setCharacter]=useState<Character>(defaultCharacter);
 const [loading,setLoading]=useState(false),[saving,setSaving]=useState(false);
 const [error,setError]=useState(""),[message,setMessage]=useState("");
 const [dirty,setDirty]=useState(false);
 const reload=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const db=createClient(); const auth=await db.auth.getUser();
   if(auth.error||auth.data.user?.id!==userId)throw new Error("Oturum doğrulanamadı.");
   const result=await db.rpc("arena_inventory");
   if(result.error)throw result.error;
   const next=result.data as Inventory;
   if(!next||!Array.isArray(next.items))throw new Error("Karakter envanteri okunamadı.");
   setInventory(next);
   setCharacter(next.character?{origin:next.character.origin,skin:next.character.skin,hair:next.character.hair,build:next.character.build,equipped:next.character.equipped||{}}:defaultCharacter);
   setDirty(false);
  }catch(e){setError(e instanceof Error?e.message:"Envanter yüklenemedi.");}
  finally{setLoading(false);}
 },[userId]);
 useEffect(()=>{if(active&&!dirty&&!inventory)void reload();},[active,dirty,inventory,reload]);
 const available=useMemo(()=>inventory?.items.filter(i=>i.unlocked&&(i.origin==="all"||i.origin===character.origin))||[],[inventory,character.origin]);
 const modify=(next:Character)=>{setCharacter(next);setDirty(true);setMessage("");};
 const setOrigin=(origin:Origin)=>{
  const valid=Object.fromEntries(Object.entries(character.equipped).filter(([,code])=>
    inventory?.items.some(i=>i.code===code&&(i.origin==="all"||i.origin===origin))));
  modify({...character,origin,equipped:valid});
 };
 const save=async()=>{
  setSaving(true);setError("");setMessage("");
  try{
   const result=await createClient().rpc("arena_save_character",{
    p_origin:character.origin,p_skin:character.skin,p_hair:character.hair,p_build:character.build,p_equipped:character.equipped
   });
   if(result.error)throw result.error;
   setDirty(false);setMessage("Karakterin kaydedildi. Ekipmanlar yalnızca kozmetiktir.");
   await reload();
  }catch(e){setError(e instanceof Error?e.message:"Karakter kaydedilemedi.");}
  finally{setSaving(false);}
 };
 const selected=(slot:Slot)=>available.find(i=>i.code===character.equipped[slot])?.name||"Boş";
 const outfit=Object.values(character.equipped).filter(Boolean).length;
 return <section className={styles.root} aria-label="Undefeat karakter ve ekipman">
  <div className={styles.heading}><div><p className={styles.kicker}>UNDEFEAT · CHARACTER VAULT</p><h2>Şampiyonunu inşa et.</h2><p>Antrenman karakterine kimlik kazandırır. Kozmetikler hasar veya XP artırmaz.</p></div><button className="v2-button secondary" disabled={loading||saving} onClick={()=>void reload()}>Yenile</button></div>
  {error&&<p className="v2-error" role="alert">{error}</p>}
  {loading&&!inventory?<p role="status">Undefeat envanteri yükleniyor…</p>:inventory&&<>
  <div className={styles.layout}>
   <div className={styles.studio}>
    <div className={styles.avatar} data-origin={character.origin} data-build={character.build} data-skin={character.skin} data-hair={character.hair} aria-label="Özelleştirilebilir karakter silüeti">
     <div className={styles.halo}/><div className={styles.head}><span/></div><div className={styles.hair}/><div className={styles.torso}/><div className={styles.armLeft}/><div className={styles.armRight}/><div className={styles.legLeft}/><div className={styles.legRight}/>
     <div className={styles.crest}>{character.equipped.head?"◆":"◇"}</div><div className={styles.weapon}>{character.equipped.weapon?"⚔":" "}</div>
     <div className={styles.avatarLabel}>{ORIGINS.find(o=>o.id===character.origin)?.name}</div>
    </div>
    <div className={styles.summary}><span>{inventory.workouts} tamamlanan antrenman</span><span>{outfit} kuşanılmış kozmetik</span></div>
   </div>
   <div className={styles.controls}>
    <h3>Karakter kökeni</h3><div className={styles.origins}>{ORIGINS.map(o=><button key={o.id} type="button" aria-pressed={character.origin===o.id} className={character.origin===o.id?styles.selected:""} onClick={()=>setOrigin(o.id)}><strong>{o.name}</strong><small>{o.description}</small></button>)}</div>
    <h3>Görünüm</h3><div className={styles.options}>{(Object.keys(OPTIONS) as (keyof typeof OPTIONS)[]).map(key=><label key={key}>{key==="skin"?"Ten tonu":key==="hair"?"Saç":"Vücut yapısı"}<select value={character[key]} onChange={e=>modify({...character,[key]:e.target.value})}>{OPTIONS[key].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>)}</div>
    <h3>Ekipmanlar</h3><div className={styles.slots}>{SLOTS.map(slot=><label key={slot}>{SLOT_NAMES[slot]}<select value={character.equipped[slot]||""} onChange={e=>{const equipped={...character.equipped};if(e.target.value)equipped[slot]=e.target.value;else delete equipped[slot];modify({...character,equipped});}}><option value="">Boş</option>{available.filter(i=>i.slot===slot).map(i=><option value={i.code} key={i.code}>{i.name}</option>)}</select><small>{selected(slot)}</small></label>)}</div>
    <button className="v2-button" disabled={saving||!dirty} onClick={()=>void save()}>{saving?"Kaydediliyor…":"Karakteri kaydet"}</button>
    {message&&<p role="status" className={styles.success}>{message}</p>}
   </div>
  </div>
  <div className={styles.collection}><h3>Undefeat koleksiyonu <small>{inventory.items.filter(i=>i.unlocked).length}/{inventory.items.length} açıldı</small></h3><div className={styles.items}>{inventory.items.map(i=><article key={i.code} className={i.unlocked?styles.unlocked:styles.locked}><span className={styles.rarity}>{rarityLabel[i.rarity]||i.rarity}</span><strong>{i.name}</strong><small>{SLOT_NAMES[i.slot]}</small><span>{i.unlocked?"Açıldı":i.boss_code?i.boss_code.toUpperCase()+" boss raidine katıl ve onu yen":i.min_workouts?i.min_workouts+" antrenman tamamla":"Bu kökene özel"}</span></article>)}</div></div>
  </>}
 </section>;
}
