"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EXERCISES_3D, TALKT0FIT_DATA, findExercise3DById, type TalktofitExercise } from "@/lib/coaching/talktofit-catalog";
import { muscleNames, GROUPS, EQUIPMENT, searchExercises, moveSelection } from "@/lib/coaching/talktofit-search";
import {useWebLanguage} from "@/lib/coaching/web-language";
import { Icon } from "./icons";
import { DEFAULT_BATCH_TARGETS, validBatchTargets, type BatchTargets } from "@/lib/coaching/exercise-draft";
import type { ExercisePlayer } from "@/vendor/talktofit-v2/web/src/player";
import styles from "./exercise-3d.module.css";

type Sex = "male" | "female";
const PAGE_SIZE = 40;
const englishFilterNames:Record<string,string>={"Göğüs":"Chest","Sırt":"Back","Omuz":"Shoulders","Kol":"Arms","Bacak / Kalça":"Legs / Glutes","Karın":"Core","Boyun":"Neck","Halter":"Barbell","Dambıl":"Dumbbell","Kablo":"Cable","Makine":"Machine","Bant":"Band","Vücut ağırlığı":"Bodyweight","Kettlebell":"Kettlebell"};
const recentKey="undefined:exercise-recent-v1";
const favoritesKey="undefined:exercise-favorites-v1";
function readFavorites():string[]{
  try {const data:unknown=JSON.parse(localStorage.getItem(favoritesKey)??"[]");return Array.isArray(data)?[...new Set(data.filter((id):id is string=>typeof id==="string"&&!!findExercise3DById(id)))]:[];}catch{return [];}
}
function saveFavorites(ids:string[]){try{localStorage.setItem(favoritesKey,JSON.stringify(ids));}catch{}}
function readRecent(): string[] {
  try { const data:unknown=JSON.parse(localStorage.getItem(recentKey)??sessionStorage.getItem(recentKey)??"[]"); return Array.isArray(data)?data.filter((id):id is string=>typeof id==="string"&&!!findExercise3DById(id)).slice(0,10):[]; } catch { return []; }
}
function rememberRecent(ids:string[]) {
  try { localStorage.setItem(recentKey,JSON.stringify([...new Set([...ids,...readRecent()])].slice(0,10))); } catch {}
}
let playerModule: Promise<typeof import("@/vendor/talktofit-v2/web/src/player")>|undefined;
function getPlayerModule() {
  if(!playerModule) playerModule=import("@/vendor/talktofit-v2/web/src/player").catch(error=>{playerModule=undefined;throw error;});
  return playerModule;
}
function allowPrefetch() {
  const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
  return !connection?.saveData && !["slow-2g","2g"].includes(connection?.effectiveType??"");
}
export function warmExercisePlayer() {
  if(typeof navigator!=="undefined"&&allowPrefetch()) void getPlayerModule().catch(()=>{});
}
function warmPreview(id:string) {
  if(!allowPrefetch())return;
  void import("@/vendor/talktofit-v2/web/src/player/asset").then(({Library})=>new Library(TALKT0FIT_DATA).prepare(id,"male")).catch(()=>{});
  warmExercisePlayer();
}
export function Exercise3DPlayer({exercise}: {exercise: TalktofitExercise}) {
  const {language,t}=useWebLanguage();
  const muscleLabel=(name:string)=>language==="en"?name:(muscleNames[name]||name);
  const [sex,setSex] = useState<Sex>("male");
  const [speed,setSpeed] = useState(1);
  const [playing,setPlaying] = useState(true);
  const [status,setStatus] = useState<"loading"|"ready"|"error">("loading");
  const [retry,setRetry] = useState(0);
  const [muscle,setMuscle] = useState(0);
  const [mistakeId,setMistakeId] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<ExercisePlayer|null>(null);
  const playingRef=useRef(true);
  const speedRef=useRef(1);

  // A canvas owns one renderer, reused for exercise and character switches.
  useEffect(() => () => {
    player.current?.dispose();
    player.current=null;
  },[]);
  useEffect(() => {
    let alive=true;
    setStatus("loading"); setMuscle(0); setMistakeId("");
    player.current?.pause();
    void (async()=>{
      try {
        const { ExercisePlayer } = await getPlayerModule();
        if(!alive||!canvas.current) return;
        if(!player.current) {
          player.current=new ExercisePlayer(canvas.current, {data:TALKT0FIT_DATA, accent:0xcba75b, background:0x121314,
            onMuscle:(value)=>{setMuscle(value);player.current?.select(value);}});
        }
        const local=player.current;
        const loaded=await local.load(exercise.id,sex,exercise.muscles.map(m=>m.share));
        if(!alive||!loaded||player.current!==local) return;
        local.speed=speedRef.current;
        if(!playingRef.current||window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          local.pause(); playingRef.current=false; setPlaying(false);
        } else if(!document.hidden) local.play();
        setStatus("ready");
      } catch {
        if(alive) {setStatus("error");player.current?.pause();}
      }
    })();
    return ()=>{alive=false;};
  },[exercise,sex,retry]);

  useEffect(()=>{
    const visibility=()=>{const p=player.current;if(!p)return;if(document.hidden)p.pause();else if(playingRef.current)p.play();};
    document.addEventListener("visibilitychange",visibility);
    return ()=>document.removeEventListener("visibilitychange",visibility);
  },[]);
  const toggle=()=>{const p=player.current;if(!p)return;const next=!playingRef.current;playingRef.current=next;setPlaying(next);if(next)p.play();else p.pause();};
  return <section className={styles.player} aria-label={exercise.name+t(" 3D hareket animasyonu"," 3D exercise animation")}>
    <div className={styles.playerHeader}><strong>{exercise.name}</strong><div className={styles.switches} aria-label={t("Karakter","Model")}><button type="button" aria-pressed={sex==="male"} onClick={()=>setSex("male")}>{t("Erkek","Male")}</button><button type="button" aria-pressed={sex==="female"} onClick={()=>setSex("female")}>{t("Kadın","Female")}</button></div></div>
    <div className={styles.viewport}>
      <canvas ref={canvas} aria-label={exercise.name+t(" animasyonunu döndürmek için sürükle"," animation: drag to rotate")}/>
      {status==="loading"&&<div className={styles.overlay} role="status">{t("3D animasyon yükleniyor…","Loading 3D animation…")}</div>}
      {status==="error"&&<div className={styles.overlay} role="alert"><p>{t("Animasyon açılamadı. WebGL veya bağlantını kontrol et.","Could not load animation. Check WebGL or your internet connection.")}</p><button type="button" onClick={()=>setRetry(v=>v+1)}>{t("Tekrar dene","Try again")}</button></div>}
    </div>
    <div className={styles.controls}>
      <button type="button" disabled={status!=="ready"} onClick={toggle}>{playing?t("Duraklat","Pause"):t("Oynat","Play")}</button>
      <label>{t("Hız ","Speed ")}<select value={speed} onChange={e=>{const v=Number(e.target.value);speedRef.current=v;setSpeed(v);if(player.current)player.current.speed=v;}}><option value={0.5}>0,5×</option><option value={1}>1×</option><option value={1.5}>1,5×</option></select></label>
      <label>{t("Form ","Form ")}<select value={mistakeId} disabled={status!=="ready"} onChange={e=>{setMistakeId(e.target.value);player.current?.compare(exercise.mistakes.find(m=>m.id===e.target.value)??null);}}><option value="">{t("Doğru form","Correct form")}</option>{exercise.mistakes.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
    </div>
    <div className={styles.muscles} aria-label={t("Çalışan kaslar","Working muscles")}><button type="button" aria-pressed={!muscle} disabled={status!=="ready"} onClick={()=>{setMuscle(0);player.current?.select(0);}}>{t("Tümü","All")}</button>{exercise.muscles.map((m,i)=><button type="button" key={m.name} aria-pressed={muscle===i+1} disabled={status!=="ready"} onClick={()=>{setMuscle(i+1);player.current?.select(i+1);}}>{muscleLabel(m.name)}</button>)}</div>
    <small className={styles.attribution}>{t("3D modeli döndürmek için sürükle. ","Drag to rotate the 3D model. ")}<a href={TALKT0FIT_DATA+"/LICENSE"} target="_blank" rel="noreferrer">{t("MIT lisansı","MIT license")}</a> · <a href={TALKT0FIT_DATA+"/equipment/gym3d-LICENSE.txt"} target="_blank" rel="noreferrer">{t("Ekipman lisansı","Equipment license")}</a></small>
  </section>;
}

type LibraryProps = {
  onSelect?: (exercise:TalktofitExercise)=>void;
  onAddMany?: (exercises:TalktofitExercise[],targets:BatchTargets)=>void;
  maxSelection?: number;
  currentId?: string;
};
type Scope="all"|"favorites"|"recent";
export function Exercise3DLibrary({onSelect,onAddMany,maxSelection=30,currentId}: LibraryProps) {
  const {language,t}=useWebLanguage();
  const muscleLabel=(name:string)=>language==="en"?name:(muscleNames[name]||name);
  const [query,setQuery]=useState("");
  const [group,setGroup]=useState("");
  const [equipment,setEquipment]=useState("");
  const [includeSecondary,setIncludeSecondary]=useState(false);
  const [showFilters,setShowFilters]=useState(false);
  const [scope,setScope]=useState<Scope>("all");
  const [recent,setRecent]=useState<string[]>([]);
  const [favorites,setFavorites]=useState<string[]>([]);
  const [limit,setLimit]=useState(PAGE_SIZE);
  const [preview,setPreview]=useState<TalktofitExercise|null>(null);
  const [chosen,setChosen]=useState<TalktofitExercise[]>([]);
  const [review,setReview]=useState(false);
  const [wide,setWide]=useState(false);
  const [activeIndex,setActiveIndex]=useState(-1);
  const [targets,setTargets]=useState<BatchTargets>({...DEFAULT_BATCH_TARGETS});
  const [targetsOpen,setTargetsOpen]=useState(false);
  const hoverTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const previewRef=useRef<HTMLDivElement>(null);
  const listRef=useRef<HTMLDivElement>(null);
  const lastScroll=useRef(0);
  const searchRef=useRef<HTMLInputElement>(null);
  const picker=Boolean(onSelect||onAddMany);
  const multi=Boolean(onAddMany);
  const desktopQueue=wide&&multi;
  const reviewing=review&&!desktopQueue;
  const targetsValid=validBatchTargets(targets);
  const chosenIds=useMemo(()=>new Set(chosen.map(e=>e.id)),[chosen]);
  const favoriteIds=useMemo(()=>new Set(favorites),[favorites]);
  useEffect(()=>{
    setRecent(readRecent());setFavorites(readFavorites());
    warmExercisePlayer();
    // Avoid opening the iOS keyboard just by showing the picker.
    if(picker&&window.matchMedia("(min-width: 761px) and (pointer: fine)").matches) requestAnimationFrame(()=>searchRef.current?.focus());
    return ()=>{if(hoverTimer.current) clearTimeout(hoverTimer.current);};
  },[picker]);
  useEffect(()=>{
    const media=window.matchMedia("(min-width: 1000px) and (pointer: fine)");
    const sync=()=>{setWide(media.matches);if(media.matches)setReview(false);};sync();media.addEventListener("change",sync);
    return ()=>media.removeEventListener("change",sync);
  },[]);
  const matches=useMemo(()=>searchExercises({query,group,equipment,includeSecondary,recentOnly:scope==="recent",recent,favoritesOnly:scope==="favorites",favorites}),[query,group,equipment,includeSecondary,scope,recent,favorites]);
  function updateFilter(change:()=>void){change();setActiveIndex(-1);setLimit(PAGE_SIZE);listRef.current?.scrollTo({top:0});}
  function toggleFavorite(e:TalktofitExercise){
    const next=favoriteIds.has(e.id)?favorites.filter(id=>id!==e.id):[e.id,...favorites];
    setFavorites(next);saveFavorites(next);
  }
  function openPreview(e:TalktofitExercise){
    if(hoverTimer.current)clearTimeout(hoverTimer.current);
    if(!preview)lastScroll.current=listRef.current?.scrollTop??0;
    setPreview(e);
    if(window.matchMedia("(max-width: 760px)").matches) requestAnimationFrame(()=>previewRef.current?.scrollIntoView({block:"nearest"}));
  }
  function closePreview(){if(!preview)return;setPreview(null);requestAnimationFrame(()=>listRef.current?.scrollTo({top:lastScroll.current}));}
  function focusPreview(e:TalktofitExercise){
    if(hoverTimer.current)clearTimeout(hoverTimer.current);
    hoverTimer.current=setTimeout(()=>warmPreview(e.id),160);
  }
  function clearHover(){if(hoverTimer.current)clearTimeout(hoverTimer.current);}
  function select(e:TalktofitExercise) {
    if(multi){setChosen(list=>list.some(x=>x.id===e.id)?list.filter(x=>x.id!==e.id):list.length<maxSelection?[...list,e]:list);return;}
    if(onSelect){rememberRecent([e.id]);onSelect(e);return;}
    openPreview(e);
  }
  const reset=()=>{setQuery("");setGroup("");setEquipment("");setIncludeSecondary(false);setScope("all");setActiveIndex(-1);setLimit(PAGE_SIZE);setReview(false);setPreview(null);listRef.current?.scrollTo({top:0});};
  const filterCount=Number(Boolean(equipment))+Number(includeSecondary&&Boolean(group));
  const previewOnly=Boolean(preview);
  const returnToBrowse=()=>{setReview(false);closePreview();};
  function finish(){
    const list=chosen.slice(0,maxSelection);
    if(!list.length||!targetsValid)return;
    rememberRecent(list.map(e=>e.id));onAddMany?.(list,{...targets,reps:targets.reps.trim()});
  }
  function showQueue(){
    closePreview();
    if(!desktopQueue)setReview(true);
  }
  function focusResult(direction:1|-1){
    if(!matches.length)return;
    const index=Math.max(0,Math.min(matches.length-1,activeIndex+direction));
    setActiveIndex(index);
    if(index>=limit)setLimit(Math.ceil((index+1)/PAGE_SIZE)*PAGE_SIZE);
    requestAnimationFrame(()=>listRef.current?.querySelector('[data-keyboard-active="true"]')?.scrollIntoView({block:"nearest"}));
  }
  const changeTargets=(patch:Partial<BatchTargets>)=>setTargets(value=>({...value,...patch}));
  const num=(value:number|null)=>value!==null&&Number.isFinite(value)?value:"";
  const fromInput=(value:string)=>value.trim()===""?Number.NaN:Number(value);
  const queuePanel=()=> <div className={styles.queuePanel}>
    <div className={styles.queueTitle}><div><strong>{t("Programa eklenecekler","Add to program")}</strong><small>{chosen.length} / {maxSelection}{t(" hareket"," exercises")}</small></div><button type="button" aria-expanded={targetsOpen} onClick={()=>setTargetsOpen(v=>!v)}>{t("Hedefler ","Targets ")}{targetsOpen?"−":"+"}</button></div>
    <div className={styles.targetSummary}><span>{num(targets.sets)||"–"}{t(" set"," sets")}</span><span>{targets.reps||"–"}{t(" tekrar"," reps")}</span><span>{targets.rir===null?"RIR –":"RIR "+(num(targets.rir)|| (targets.rir===0?"0":"–"))}</span><span>{Number.isFinite(targets.rest_seconds)?targets.rest_seconds:"–"}{t(" sn"," sec")}</span></div>
    {targetsOpen&&<div className={styles.batchTargets}>
      <p>{t("Yalnızca bu seçimdeki yeni hareketlere uygulanır.","Applies only to new exercises in this selection.")}</p>
      <div className={styles.targetFields}>
        <label>{t("Set","Sets")}<input aria-label={t("Toplu set hedefi","Batch set target")} type="number" inputMode="numeric" min="1" max="30" value={num(targets.sets)} onChange={e=>changeTargets({sets:fromInput(e.target.value)})}/></label>
        <label>{t("Tekrar","Reps")}<input aria-label={t("Toplu tekrar hedefi","Batch rep target")} maxLength={40} value={targets.reps} onChange={e=>changeTargets({reps:e.target.value})}/></label>
        <label>RIR<input aria-label={t("Toplu RIR","Batch RIR")} type="number" inputMode="numeric" min="0" max="10" placeholder="–" value={num(targets.rir)} onChange={e=>changeTargets({rir:e.target.value===""?null:fromInput(e.target.value)})}/></label>
        <label>{t("Dinlenme (sn)","Rest (sec)")}<input aria-label={t("Toplu dinlenme süresi","Batch rest duration")} type="number" inputMode="numeric" min="0" max="900" value={num(targets.rest_seconds)} onChange={e=>changeTargets({rest_seconds:fromInput(e.target.value)})}/></label>
      </div>
      <button type="button" onClick={()=>setTargets({...DEFAULT_BATCH_TARGETS})}>{t("Varsayılana dön","Reset defaults")}</button>
    </div>}
    {!targetsValid&&<p role="alert" className={styles.targetError}>{t("Set, tekrar, RIR veya dinlenme hedefini kontrol et.","Check sets, reps, RIR or rest targets.")}</p>}
    {chosen.length===0?<div className={styles.emptyState}><Icon name="training" width={32} height={32}/><strong>{t("Henüz hareket seçmedin.","No exercises selected yet.")}</strong><button type="button" onClick={()=>{if(desktopQueue)searchRef.current?.focus();else returnToBrowse();}}>{t("Hareket seç","Select exercises")}</button></div>:<>
            <div className={styles.queueHead}><span>{t("Program sırası","Program order")}</span><button type="button" onClick={()=>{setChosen([]);closePreview();}}>{t("Tümünü kaldır","Remove all")}</button></div>
            {chosen.map((e,i)=><div className={styles.queueRow} key={e.id}>
              <span className={styles.queueIndex}>{i+1}</span><button type="button" className={styles.queueName} onClick={()=>openPreview(e)}><strong>{e.name}</strong><small>{e.muscles.slice(0,2).map(m=>muscleLabel(m.name)).join(" · ")}</small></button>
              <div className={styles.queueActions}><button type="button" disabled={i===0} aria-label={e.name+t(" yukarı taşı"," move up")} onClick={()=>setChosen(list=>moveSelection(list,i,-1))}>↑</button><button type="button" disabled={i===chosen.length-1} aria-label={e.name+t(" aşağı taşı"," move down")} onClick={()=>setChosen(list=>moveSelection(list,i,1))}>↓</button><button type="button" aria-label={e.name+t(" çıkar"," remove")} onClick={()=>{select(e);if(preview?.id===e.id)closePreview();}}>×</button></div>
            </div>)}
          </>}
  </div>;
  return <div onKeyDown={e=>{if(multi&&(e.ctrlKey||e.metaKey)&&e.key==="Enter"){e.preventDefault();finish();}if(e.key==="/"&&!e.ctrlKey&&!e.metaKey&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLSelectElement)){e.preventDefault();setReview(false);closePreview();requestAnimationFrame(()=>searchRef.current?.focus());}}} className={styles.library+" "+(picker?styles.pickerLibrary:styles.fullLibrary)+(previewOnly?" "+styles.previewActive:"")}>
    <div className={styles.workspaceHead}>
      <div className={styles.scopeTabs} aria-label={t("Hareket koleksiyonları","Exercise collections")}>
        <button type="button" aria-pressed={scope==="all"&&!reviewing} onClick={()=>{setReview(false);setPreview(null);updateFilter(()=>setScope("all"));}}>{t("Tümü ","All ")}<span>{EXERCISES_3D.length}</span></button>
        <button type="button" aria-pressed={scope==="favorites"&&!reviewing} onClick={()=>{setReview(false);closePreview();updateFilter(()=>setScope("favorites"));}}>{t("Favoriler ","Favorites ")}<span>{favorites.length}</span></button>
        <button type="button" aria-pressed={scope==="recent"&&!reviewing} onClick={()=>{setReview(false);closePreview();updateFilter(()=>setScope("recent"));}}>{t("Son kullanılanlar","Recently used")}</button>
      </div>
      {!reviewing&&<div className={styles.searchArea}>
        <div className={styles.searchBox}><Icon name="search" width={19} height={19}/><input ref={searchRef} aria-label={t("Hareket ara","Search exercises")} type="search" value={query} onChange={e=>updateFilter(()=>setQuery(e.target.value))} onKeyDown={e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();focusResult(e.key==="ArrowDown"?1:-1);}else if(e.key==="Enter"&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(matches.length&&(query.trim()||activeIndex>=0))select(matches[Math.max(0,activeIndex)]??matches[0]);}}} placeholder={t("Hareket, kas grubu veya ekipman","Exercise, muscle group or equipment")}/>{query&&<button type="button" onClick={()=>updateFilter(()=>setQuery(""))} aria-label={t("Aramayı temizle","Clear search")}>×</button>}</div>
        <button type="button" className={styles.filterToggle} aria-expanded={showFilters} onClick={()=>setShowFilters(v=>!v)}><Icon name="settings" width={18} height={18}/>{t("Filtre","Filters")}{filterCount>0?" · "+filterCount:""}</button>
      </div>}
      {!reviewing&&<div className={styles.quickGroups} aria-label={t("Kas grubuna göre filtrele","Filter by muscle group")}>
        <button type="button" aria-pressed={!group} onClick={()=>updateFilter(()=>setGroup(""))}>{t("Tümü","All")}</button>
        {GROUPS.map(([name])=><button type="button" key={name} aria-pressed={group===name} onClick={()=>updateFilter(()=>setGroup(name===group?"":name))}>{language==="en"?englishFilterNames[name]??name:name}</button>)}
      </div>}
      {!reviewing&&showFilters&&<div className={styles.advancedFilters}>
        <label>{t("Ekipman","Equipment")}<select value={equipment} onChange={e=>updateFilter(()=>setEquipment(e.target.value))}><option value="">{t("Tüm ekipmanlar","All equipment")}</option>{EQUIPMENT.map(([name])=><option key={name} value={name}>{language==="en"?englishFilterNames[name]??name:name}</option>)}</select><small>{t("Hareketin orijinal adından belirlenir.","Inferred from the original exercise name.")}</small></label>
        <label className={styles.secondaryFilter}><input type="checkbox" checked={includeSecondary} onChange={e=>updateFilter(()=>setIncludeSecondary(e.target.checked))}/>{t("İkincil kasları da dahil et","Include secondary muscles")}</label>
        <button type="button" onClick={reset}>{t("Filtreleri sıfırla","Reset filters")}</button>
      </div>}
      <div className={styles.resultBar}><span role="status">{reviewing?chosen.length+t(" seçili hareket"," selected exercises"):matches.length+t(" hareket"," exercises")}{activeIndex>=0&&!reviewing&&matches[activeIndex]&&<span className={styles.srOnly}> · {matches[activeIndex].name}</span>}</span>
        {reviewing?<button type="button" className={styles.backButton} onClick={returnToBrowse}>{t("← Kütüphaneye dön","← Back to library")}</button>:<div>{(query||group||equipment||scope!=="all"||includeSecondary)&&<button type="button" onClick={reset}>{t("Temizle","Clear")}</button>}{multi&&!desktopQueue&&<button type="button" className={styles.reviewLink} onClick={showQueue}>{t("Seçimler (","Selections (")}{chosen.length})</button>}{wide&&<span className={styles.shortcutHint}>↑↓ · Enter</span>}</div>}
      </div>
    </div>
    <div className={(previewOnly||desktopQueue?styles.proLayout:styles.proListLayout)+" "+(previewOnly?styles.previewOpen:"")+(desktopQueue?(" "+styles.desktopQueueLayout):"")}>
      <div className={styles.quickList+" "+styles.proList} ref={listRef}>
        {reviewing?<>
          {queuePanel()}
        </>:<>
          {matches.slice(0,limit).map((e,index)=>{
            const isChosen=chosenIds.has(e.id),isCurrent=currentId===e.id,isFavorite=favoriteIds.has(e.id);
            return <div className={styles.proRow} key={e.id} data-selected={isChosen||isCurrent} data-keyboard-active={index===activeIndex}>
              <button type="button" className={styles.favoriteButton} aria-label={e.name+(isFavorite?t(" favorilerden çıkar"," remove from favorites"):t(" favorilere ekle"," add to favorites"))} aria-pressed={isFavorite} onClick={()=>toggleFavorite(e)}>{isFavorite?"★":"☆"}</button>
              <button type="button" className={styles.proName} aria-pressed={multi?isChosen:picker?isCurrent:preview?.id===e.id} disabled={multi&&!isChosen&&chosen.length>=maxSelection} onClick={()=>select(e)}><strong>{e.name}</strong><small>{e.muscles.slice(0,3).map(m=>muscleLabel(m.name)).join(" · ")}{isCurrent?t(" · Seçili"," · Selected"):""}</small></button>
              {picker?<><button type="button" className={styles.proPreviewButton} aria-label={e.name+t(" 3D önizleme"," 3D preview")} aria-pressed={preview?.id===e.id} onPointerEnter={ev=>{if(ev.pointerType==="mouse")focusPreview(e);}} onPointerLeave={clearHover} onFocus={()=>focusPreview(e)} onBlur={clearHover} onClick={()=>openPreview(e)}>3D</button><button type="button" className={styles.proSelectButton} aria-label={e.name+(isChosen?t(" seçimini kaldır"," deselect"):t(" seç"," select"))} aria-pressed={multi?isChosen:undefined} disabled={multi&&!isChosen&&chosen.length>=maxSelection} onClick={()=>select(e)}><Icon name={isChosen?"check":"plus"} width={20} height={20}/></button></>:<button type="button" className={styles.proPreviewButton} aria-label={e.name+t(" 3D önizleme"," 3D preview")} onPointerEnter={ev=>{if(ev.pointerType==="mouse")focusPreview(e);}} onPointerLeave={clearHover} onClick={()=>openPreview(e)}>3D</button>}
            </div>;
          })}
          {!matches.length&&<div className={styles.emptyState}><Icon name={scope==="favorites"?"training":"search"} width={32} height={32}/><strong>{scope==="favorites"&&!query&&!group&&!equipment?t("Favori hareketin yok.","No favorite exercises yet."):scope==="recent"&&!query&&!group&&!equipment?t("Henüz hareket seçmedin.","No exercises selected yet."):t("Hareket bulunamadı.","No exercises found.")}</strong><button type="button" onClick={reset}>{t("Tüm hareketlere dön","Back to all exercises")}</button></div>}
          {matches.length>limit&&<button type="button" className={styles.more} onClick={()=>setLimit(n=>n+PAGE_SIZE)}>{t("Daha fazla göster · ","Show more · ")}{matches.length-limit}{t(" kaldı"," remaining")}</button>}
        </>}
      </div>
      {desktopQueue&&!preview&&<aside className={styles.desktopQueue}>{queuePanel()}</aside>}
      {preview&&<div className={styles.preview+" "+styles.proPreview} ref={previewRef}>
        <div className={styles.previewTop}><button type="button" onClick={closePreview}>{t("← Listeye dön","← Back to list")}</button><button type="button" aria-pressed={favoriteIds.has(preview.id)} onClick={()=>toggleFavorite(preview)}>{favoriteIds.has(preview.id)?t("★ Favori","★ Favorite"):t("☆ Favorile","☆ Add favorite")}</button></div>
        <Exercise3DPlayer exercise={preview}/>
        {picker&&<button type="button" className={styles.selectExercise} disabled={multi&&!chosenIds.has(preview.id)&&chosen.length>=maxSelection} onClick={()=>{select(preview);if(multi)closePreview();}}>{multi&&chosenIds.has(preview.id)?t("Seçimi kaldır","Deselect"):multi?t("Seç ve listeye dön","Select and return to list"):t("Bu hareketi seç","Select this exercise")}</button>}
      </div>}
    </div>
    {multi&&<div className={styles.proBatchFooter}>
      <button type="button" className={styles.queueSummary} aria-pressed={desktopQueue?targetsOpen:reviewing} onClick={()=>{if(desktopQueue){if(preview){closePreview();setTargetsOpen(true);}else setTargetsOpen(v=>!v);}else {setReview(v=>!v);closePreview();}}}><strong>{chosen.length}{t(" seçildi"," selected")}</strong><small>{!targetsValid?t("Hedefleri kontrol et","Check targets"):reviewing?t("Kütüphaneye dön","Return to library"):desktopQueue?t("Hedefleri düzenle","Edit targets"):t("Sıra ve hedefleri düzenle","Edit order and targets")}</small></button>
      <button type="button" disabled={!chosen.length||!targetsValid} className={styles.selectExercise} onClick={finish}>{chosen.length}{t(" hareketi ekle"," add exercises")}</button>
    </div>}
  </div>;
}

