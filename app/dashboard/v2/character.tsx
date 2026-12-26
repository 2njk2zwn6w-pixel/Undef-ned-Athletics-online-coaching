"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import {useCallback,useEffect,useMemo,useState} from "react";
import {createClient} from "@/utils/supabase/client";
import styles from "./character.module.css";
import {WarriorAvatar} from "./warrior-avatar";
import {arenaLevelFromWorkouts} from "@/lib/coaching/arena-level";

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
 const ui=useUiLanguage();

 const [inventory,setInventory]=useState<Inventory|null>(null);
 const [character,setCharacter]=useState<Character>(defaultCharacter);
 const [loading,setLoading]=useState(false),[saving,setSaving]=useState(false);
 const [error,setError]=useState(""),[message,setMessage]=useState("");
 const [dirty,setDirty]=useState(false);
 const [portraitMode,setPortraitMode]=useState<"cinematic"|"equipment">("cinematic");
 const [itemFilter,setItemFilter]=useState<"all"|"unlocked"|"locked">("all");
 const [slotFilter,setSlotFilter]=useState<Slot|"all">("all");
 const [expandedItem,setExpandedItem]=useState<string|null>(null);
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
 const modify=(next:Character)=>{if(saving||loading)return;setCharacter(next);setDirty(true);setMessage("");};
 const setOrigin=(origin:Origin)=>{
  if(inventory?.character)return;
  const valid=Object.fromEntries(Object.entries(character.equipped).filter(([,code])=>
    inventory?.items.some(i=>i.code===code&&i.unlocked&&(i.origin==="all"||i.origin===origin))));
  modify({...character,origin,equipped:valid});
 };
 const save=async()=>{
  if(saving||loading||!dirty)return;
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
 const owned=inventory?.items.filter(i=>i.unlocked).length||0;
 // Deterministic cosmetic level from verified, completed workouts returned by arena_inventory.
 const progression=arenaLevelFromWorkouts(inventory?.workouts??0);
 const level=progression.level;
 const levelXp=progression.currentXp;
 const equippedItems=(Object.entries(character.equipped) as [Slot,string][]).flatMap(([slot,code])=>{
   const item=available.find(i=>i.slot===slot&&i.code===code);
   return item?[item]:[];
 });
 const filtered=inventory?.items.filter(i=>(itemFilter==="all"||(itemFilter==="unlocked"?i.unlocked:!i.unlocked))&&(slotFilter==="all"||i.slot===slotFilter))||[];
 const equip=(item:Item)=>{
  if(saving||loading)return;
  if(!item.unlocked||!(item.origin==="all"||item.origin===character.origin))return;
  const next={...character.equipped};
  if(next[item.slot]===item.code)delete next[item.slot];else next[item.slot]=item.code;
  modify({...character,equipped:next});
 };
 const selectedItem=(slot:Slot)=>inventory?.items.find(i=>i.code===character.equipped[slot]);
 return <section className={styles.root} aria-label={ui("Undefeat karakter ve ekipman")}>
  {error&&<p className="v2-error" role="alert">{ui(error)}</p>}
  <details className={styles.customization}>
   <summary className={styles.customizationToggle}>
    <span className={styles.customizationToggleCopy}>
     <strong>{""+ui("Görünümünü Özelleştir")+""}</strong>
     <small>{dirty?ui("Kaydedilmemiş değişiklikler"):inventory?(ORIGINS.find(o=>o.id===character.origin)?.name||"Karakter")+" · "+outfit+ui("/9 ekipman kuşanıldı"):ui("Karakter, görünüm ve ekipman ayarları")}</small>
    </span>
    <span className={styles.customizationChevron} aria-hidden="true">⌄</span>
   </summary>
   <div className={styles.customizationBody}>
  <div className={styles.heading}><div><p className={styles.kicker}>UNDEFEAT · CHARACTER VAULT</p><h2>{""+ui("Şampiyonunu inşa et.")+""}</h2><p>{""+ui("Antrenman karakterine kimlik kazandırır. Kozmetikler hasar veya XP artırmaz.")+""}</p></div><button className="v2-button secondary" disabled={loading||saving} onClick={()=>void reload()}>{""+ui("Yenile")+""}</button></div>
  {loading&&!inventory?<p role="status">{""+ui("Undefeat envanteri yükleniyor…")+""}</p>:inventory&&
  <div className={styles.layout}>
   <div className={styles.studio}>
    <div className={styles.avatar} data-origin={character.origin} data-build={character.build} aria-label={ui("UNDEFEAT tam boy savaşçı görünümü")}>
     {portraitMode==="cinematic"?<img className={styles.portrait} src={`/arena/characters/${character.origin==="crown"?"crowned-ascendant":character.origin==="iron"?"iron-disciple":"void-runner"}.svg`} alt={`${ORIGINS.find(o=>o.id===character.origin)?.name} sinematik karakter portresi`} width={220} height={293} />:<WarriorAvatar origin={character.origin} skin={character.skin} hair={character.hair} build={character.build} equipped={character.equipped}/>}
     <span className={styles.levelSeal} aria-label={`Seviye ${level}`}>LVL {level}</span>
     {portraitMode==="cinematic"&&equippedItems.length>0&&<div className={styles.cinematicGear} aria-label={ui("Kuşanılmış kozmetikler")}>
       {equippedItems.slice(0,4).map(item=><span key={item.code} data-rarity={item.rarity} title={item.name}>{item.slot==="weapon"?"⚔":item.slot==="head"?"♛":item.slot==="aura"?"✦":item.slot==="title"?"✧":"◆"}</span>)}
       {equippedItems.length>4&&<span>+{equippedItems.length-4}</span>}
     </div>}
     <div className={styles.avatarLabel}>{ORIGINS.find(o=>o.id===character.origin)?.name}</div>
    </div>
    <div className={styles.viewModes} role="group" aria-label={ui("Karakter görünümü")}><button type="button" aria-pressed={portraitMode==="cinematic"} onClick={()=>setPortraitMode("cinematic")}>{""+ui("Sinematik portre")+""}</button><button type="button" aria-pressed={portraitMode==="equipment"} onClick={()=>setPortraitMode("equipment")}>{""+ui("Kuşanım görünümü")+""}</button></div>
    <p className={styles.portraitHint}>{portraitMode==="cinematic"?ui("Köken illüstrasyonu · Takılan ekipmanları görmek için kuşanım görünümünü aç."):ui("Ekipman, saç, ten ve vücut seçimlerin bu görünümde gösterilir.")}</p>
    <div className={styles.levelPanel}>
      <div className={styles.levelTop}><strong>{""+ui("SEVİYE")+" "}{level}</strong><span>{levelXp} / {progression.targetXp} XP</span></div>
      <progress value={levelXp} max={progression.targetXp} aria-label={ui("Bir sonraki seviyeye ilerleme")}/>
      <small>{""+ui("Her tamamlanan antrenman +100 XP · Sonraki seviye için")+" "}{progression.remainingWorkouts}{" "+ui("antrenman")+""}</small>
    </div>
    <div className={styles.summary}><span>{inventory.workouts}{" "+ui("tamamlanan antrenman")+""}</span><span>{outfit}{""+ui("/9 kuşanılmış kozmetik")+""}</span></div>
    {equippedItems.length>0&&<div className={styles.gearList}><strong>{""+ui("Aktif kuşanım")+""}</strong>{equippedItems.map(item=><span key={item.code} data-rarity={item.rarity}>{ui(SLOT_NAMES[item.slot])} · {item.name}</span>)}<small>{""+ui("Sinematik portrede kuşanım simgeleri; tam ekipman modeli için Kuşanım görünümü.")+""}</small></div>}
   </div>
   <div className={styles.controls}>
    <h3 className={styles.controlsTitle}>{""+ui("Karakter görünümü ve ekipmanlar")+""}</h3>
    <div>
    <h3>{""+ui("Karakter kökeni")+""}</h3><p className={styles.portraitHint}>{inventory.character?ui("Seçtiğin karakter kalıcıdır. Ekipmanlarını ve görünüm ayrıntılarını düzenleyebilirsin."):ui("Karakterini dikkatli seç: ilk kayıttan sonra kökenini değiştiremezsin.")}</p><div className={styles.origins}>{ORIGINS.map(o=><button key={o.id} type="button" aria-pressed={character.origin===o.id} className={character.origin===o.id?styles.selected:""} disabled={saving||loading||!!inventory.character} onClick={()=>setOrigin(o.id)}><strong>{o.name}</strong><small>{ui(o.description)}</small></button>)}</div>
    <h3>{""+ui("Görünüm")+""}</h3><div className={styles.options}>{(Object.keys(OPTIONS) as (keyof typeof OPTIONS)[]).map(key=><label key={key}>{key==="skin"?ui("Ten tonu"):key==="hair"?ui("Saç"):ui("Vücut yapısı")}<select disabled={saving||loading} value={character[key]} onChange={e=>modify({...character,[key]:e.target.value})}>{OPTIONS[key].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>)}</div>
    <h3>{""+ui("Ekipmanlar")+""}</h3><div className={styles.slots}>{SLOTS.map(slot=><label key={slot}>{ui(SLOT_NAMES[slot])}<select disabled={saving||loading} value={character.equipped[slot]||""} onChange={e=>{const equipped={...character.equipped};if(e.target.value)equipped[slot]=e.target.value;else delete equipped[slot];modify({...character,equipped});}}><option value="">{""+ui("Boş")+""}</option>{available.filter(i=>i.slot===slot).map(i=><option value={i.code} key={i.code}>{i.name}</option>)}</select><small>{selectedItem(slot)?.rarity?`${rarityLabel[selectedItem(slot)!.rarity]||selectedItem(slot)!.rarity} · `:""}{selected(slot)}</small></label>)}</div>
    <button className="v2-button" disabled={saving||loading||!dirty} onClick={()=>void save()}>{saving?ui("Kaydediliyor…"):ui("Karakteri kaydet")}</button>
    {message&&<p role="status" className={styles.success}>{ui(message)}</p>}
    </div>
   </div>
  </div>}
   </div>
  </details>
  {inventory&&<details id="ua-core-inventory" className={styles.collection} style={{scrollMarginTop:24}}>
    <summary className={styles.inventoryToggle}><strong>{""+ui("Itemler · Envanter")+""}</strong><span>{owned}/{inventory.items.length}{" "+ui("açıldı · Aç / Kapat")+" "}<span aria-hidden="true">▾</span></span></summary>
    <div className={styles.inventoryContents}>
    <div className={styles.collectionHeading}><div><h3>{""+ui("Undefeat koleksiyonu")+" "}<small>{owned}/{inventory.items.length}{" "+ui("açıldı")+""}</small></h3><p className={styles.collectionNote}>{""+ui("Item kartına dokunarak detaylarını aç veya kapat. Açık detaylardan kuşanabilir, tekrar dokunarak çıkarabilirsin.")+""}</p></div><div className={styles.collectionMeter}><progress value={owned} max={Math.max(1,inventory.items.length)} aria-label={ui("Açılan item oranı")}/><small>%{Math.round(owned/Math.max(1,inventory.items.length)*100)}{" "+ui("tamamlandı")+""}</small></div></div>
    <div className={styles.filters}><label>{""+ui("Durum")+""}<select value={itemFilter} onChange={e=>setItemFilter(e.target.value as typeof itemFilter)}><option value="all">{""+ui("Tüm itemlar")+""}</option><option value="unlocked">{""+ui("Açılanlar")+""}</option><option value="locked">{""+ui("Kilitliler")+""}</option></select></label><label>{""+ui("Yuva")+""}<select value={slotFilter} onChange={e=>setSlotFilter(e.target.value as Slot|"all")}><option value="all">{""+ui("Tüm yuvalar")+""}</option>{SLOTS.map(slot=><option key={slot} value={slot}>{ui(SLOT_NAMES[slot])}</option>)}</select></label></div>
    <div className={styles.items}>{filtered.map(i=>{
      const compatible=i.origin==="all"||i.origin===character.origin;
      const equipped=character.equipped[i.slot]===i.code;
      const remaining=Math.max(0,i.min_workouts-inventory.workouts);
      const hint=i.unlocked?(equipped?"Kuşanıldı":compatible?"Kuşanmaya hazır":"Farklı karaktere ait"):i.boss_code?"Boss ödülü · "+i.boss_code.toUpperCase():remaining?remaining+" antrenman daha tamamla":"Kilitli";
      const expanded=expandedItem===i.code;
      return <div key={i.code} className={[styles.itemCard,i.unlocked?styles.unlocked:styles.locked,equipped?styles.equipped:""].join(" ")} data-rarity={i.rarity}>
        <button type="button" aria-expanded={expanded} aria-controls={"ua-item-"+i.code} onClick={()=>setExpandedItem(v=>v===i.code?null:i.code)} style={{width:"100%",background:"transparent",border:0,color:"inherit",display:"grid",gap:7,textAlign:"left",cursor:"pointer",padding:0}}>
          <span className={styles.itemSymbol} aria-hidden="true">{i.slot==="weapon"?"⚔":i.slot==="head"?"♛":i.slot==="aura"?"✦":i.slot==="title"?"✧":i.slot==="chest"?"◆":i.slot==="shoulder"?"◇":i.slot==="hand"?"✊":i.slot==="leg"?"▰":"▱"}</span>
          <span className={styles.rarity}>{ui(rarityLabel[i.rarity]||i.rarity)}</span><strong>{i.name}</strong><small>{ui(SLOT_NAMES[i.slot])}</small>
          <span className={styles.itemHint}>{hint} · {expanded?ui("Kapat ▲"):ui("Detaylar ▼")}</span>
        </button>
        {expanded&&<div id={"ua-item-"+i.code} style={{display:"grid",gap:9,paddingTop:10,borderTop:"1px solid #ffffff22"}}>
          <small>{i.unlocked?ui("Bu item açıldı."):ui("Kilitli item")} · {i.origin==="all"?ui("Tüm karakterler"):i.origin==="iron"?"Iron Disciple":i.origin==="void"?"Void Runner":"Crowned Ascendant"}</small>
          {!i.unlocked&&remaining>0&&<progress aria-label={i.name+ui(" kilit ilerlemesi")} value={inventory.workouts} max={i.min_workouts}/>}
          {i.unlocked&&compatible&&<button type="button" className="v2-button secondary" disabled={saving||loading} aria-pressed={equipped} onClick={()=>equip(i)}>{equipped?ui("Kuşanımı çıkar"):ui("Kuşan")} · {ui(SLOT_NAMES[i.slot])}</button>}
        </div>}
      </div>;
    })}</div>{!filtered.length&&<p className={styles.collectionNote}>{""+ui("Bu filtrede item bulunamadı.")+""}</p>}
   </div>
  </details>}
 </section>;
}

