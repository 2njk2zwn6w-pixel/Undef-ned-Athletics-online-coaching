import React, {useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,AppState,BackHandler,FlatList,Keyboard,Pressable,ScrollView,StatusBar,StyleSheet,Text,TextInput,View,Vibration} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import catalog from './src/catalog.json';
import {cleanFavorites,FAVORITES_KEY,muscleLabels,selectMovements,toggleFavorite} from './src/catalog-tools';
import {MOBILE_AGENT,remainingSeconds,safeTab,trustedNavigation} from './src/security';
import {enableRestAlerts,restAlerts} from './src/rest-alerts';

const colors={bg:'#090b10',surface:'#13171f',line:'#292d37',gold:'#d4b77c',text:'#f4f1e8',muted:'#a0a5b0'};
type Tab='coach'|'catalog'|'timer'|'account';
const tabs:{key:Tab;icon:string;title:string}[]=[{key:'coach',icon:'⌂',title:'Koçluk'},{key:'catalog',icon:'▤',title:'Hareketler'},{key:'timer',icon:'◷',title:'Dinlenme'},{key:'account',icon:'◎',title:'Hesap'}];
function Button({title,onPress,secondary=false}:{title:string;onPress:()=>void;secondary?:boolean}) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.button,secondary&&styles.secondary]}><Text style={[styles.buttonText,secondary&&{color:colors.gold}]}>{title}</Text></Pressable>;
}
function NativeTimer(){
 const [seconds,setSeconds]=useState(90),[deadline,setDeadline]=useState<number|null>(null),[now,setNow]=useState(Date.now());
 const [alerts,setAlerts]=useState(false),[busy,setBusy]=useState(false),[alertStatus,setAlertStatus]=useState('');
 const notified=useRef(false),scheduled=useRef(false),revision=useRef(0),deadlineRef=useRef<number|null>(null);
 const left=deadline===null?seconds:remainingSeconds(deadline,now);
 useEffect(()=>{if(deadline===null)return;const tick=()=>setNow(Date.now());tick();const t=setInterval(tick,250);const sub=AppState.addEventListener('change',s=>{if(s==='active')tick()});return()=>{clearInterval(t);sub.remove()};},[deadline]);
 useEffect(()=>{if(deadline!==null&&left===0&&!notified.current){notified.current=true;if(!scheduled.current)Vibration.vibrate(300);}},[deadline,left]);
 const updateAlert=(next:number|null)=>{
  const v=++revision.current;scheduled.current=false;
  void restAlerts.update(next).then(ok=>{if(revision.current===v){scheduled.current=ok;if(next!==null&&!ok)setAlertStatus('Bildirim planlanamadı. Sayaç çalışmaya devam eder.')}}).catch(()=>{if(revision.current===v)setAlertStatus('Bildirim işlemi başarısız. Sayaç çalışmaya devam eder.')});
 };
 const reset=()=>{deadlineRef.current=null;setDeadline(null);updateAlert(null)};
 const start=()=>{notified.current=false;const n=Date.now(),next=n+seconds*1000;deadlineRef.current=next;setNow(n);setDeadline(next);updateAlert(alerts?next:null)};
 const toggleAlerts=async()=>{
  if(busy)return;
  if(alerts){setAlerts(false);setAlertStatus('Bitiş bildirimi kapalı.');updateAlert(null);return;}
  setBusy(true);
  try{
   const ok=await enableRestAlerts();setAlerts(ok);
   setAlertStatus(ok?'Bitiş bildirimi açık. Android pil ayarları nedeniyle gecikebilir.':'Bildirim izni verilmedi. Sayaç yine çalışır; izinleri cihaz ayarlarından değiştirebilirsin.');
   if(ok&&deadlineRef.current!==null&&deadlineRef.current>Date.now())updateAlert(deadlineRef.current);
  }catch{setAlerts(false);setAlertStatus('Bildirim izni kontrol edilemedi. Sayaç yine çalışır.')}
  finally{setBusy(false)}
 };
 return <ScrollView style={styles.web} contentContainerStyle={styles.timerBody}><Text style={styles.kicker}>ANTRENMAN ARAÇLARI</Text><Text style={styles.heading}>Dinlenme sayacı</Text><Text style={styles.muted}>İnternet bağlantısı gerekmez. Uygulamaya döndüğünde süre gerçek zamana göre güncellenir.</Text><View style={styles.clock}><Text style={styles.clockText}>{String(Math.floor(left/60)).padStart(2,'0')}:{String(left%60).padStart(2,'0')}</Text><Text accessibilityLiveRegion="polite" style={styles.muted}>{left===0?'Dinlenme tamamlandı':deadline?'Sayaç çalışıyor':'Set arası dinlenme'}</Text></View><View style={styles.row}>{[30,60,90,120,180].map(v=><Pressable accessibilityRole="button" accessibilityState={{selected:seconds===v}} key={v} onPress={()=>{setSeconds(v);reset()}} style={[styles.chip,seconds===v&&styles.selected]}><Text style={styles.white}>{v} sn</Text></Pressable>)}</View><Button title={deadline&&left>0?'Yeniden başlat':'Başlat'} onPress={start}/><Button title="Sıfırla" secondary onPress={reset}/><Pressable accessibilityRole="switch" accessibilityState={{checked:alerts,disabled:busy}} disabled={busy} onPress={()=>void toggleAlerts()} style={styles.alertToggle}><View style={{flex:1}}><Text style={styles.itemName}>Bitiş bildirimi</Text><Text style={styles.muted}>Telefon kilitliyken de yerel uyarı al</Text></View><Text style={[styles.link,alerts&&{color:colors.gold}]}>{busy?'Bekle…':alerts?'Açık':'Kapalı'}</Text></Pressable>{!!alertStatus&&<Text style={styles.muted}>{alertStatus}</Text>}</ScrollView>
}
const validMovementIds=new Set(catalog.map(e=>e.id));
function NativeCatalog({openWeb}:{openWeb:(path:string)=>void}){
 const [query,setQuery]=useState(''),[muscle,setMuscle]=useState(''),[onlyFavorites,setOnlyFavorites]=useState(false);
 const [favorites,setFavorites]=useState<string[]>([]),[loaded,setLoaded]=useState(false),[storageError,setStorageError]=useState(false);
 const writeQueue=useRef(Promise.resolve());
 useEffect(()=>{let live=true; AsyncStorage.getItem(FAVORITES_KEY).then(raw=>{if(live&&raw)setFavorites(cleanFavorites(JSON.parse(raw),validMovementIds))}).catch(()=>{if(live)setStorageError(true)}).finally(()=>{if(live)setLoaded(true)});return()=>{live=false}},[]);
 useEffect(()=>{if(!loaded||storageError)return;const snapshot=JSON.stringify(favorites);writeQueue.current=writeQueue.current.then(()=>AsyncStorage.setItem(FAVORITES_KEY,snapshot)).catch(()=>setStorageError(true))},[favorites,loaded,storageError]);
 const favoriteIds=useMemo(()=>new Set(favorites),[favorites]);
 const muscles=useMemo(()=>[...new Set(catalog.map(x=>x.muscle))].sort((a,b)=>(muscleLabels[a]||a).localeCompare(muscleLabels[b]||b,'tr')),[]);
 const rows=useMemo(()=>selectMovements(catalog,query,muscle,onlyFavorites,favoriteIds),[query,muscle,onlyFavorites,favoriteIds]);
 const toggle=(id:string)=>{if(loaded)setFavorites(previous=>toggleFavorite(previous,id,validMovementIds))};
 return <View style={styles.body}>
 <Text style={styles.kicker}>ÇEVRİMDIŞI KATALOG</Text>
 <Text style={styles.heading}>Hareket kütüphanesi</Text>
 <TextInput accessibilityLabel="Hareket veya kas grubu ara" placeholder="Hareket veya kas grubu ara…" placeholderTextColor={colors.muted} value={query} onChangeText={setQuery} style={styles.input} autoCorrect={false} returnKeyType="search"/>
 <View style={styles.row}>
 <Pressable accessibilityRole="button" accessibilityState={{selected:!onlyFavorites}} onPress={()=>setOnlyFavorites(false)} style={[styles.chip,!onlyFavorites&&styles.selected]}><Text style={styles.white}>Tüm hareketler</Text></Pressable>
 <Pressable accessibilityRole="button" accessibilityState={{selected:onlyFavorites}} onPress={()=>setOnlyFavorites(true)} style={[styles.chip,onlyFavorites&&styles.selected]}><Text style={styles.white}>★ Favoriler ({favorites.length})</Text></Pressable>
 </View>
 <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={styles.filterScroller} contentContainerStyle={styles.filterContent}>
 {['',...muscles].map(m=><Pressable key={m||'all'} accessibilityRole="button" accessibilityState={{selected:muscle===m}} onPress={()=>setMuscle(m)} style={[styles.chip,muscle===m&&styles.selected]}><Text style={styles.white}>{m?(muscleLabels[m]||m):'Tüm kaslar'}</Text></Pressable>)}
 </ScrollView>
 <View style={styles.summaryRow}><Text style={styles.muted}>{rows.length} hareket</Text><Pressable accessibilityRole="button" onPress={()=>{setQuery('');setMuscle('');setOnlyFavorites(false)}}><Text style={styles.link}>Filtreleri temizle</Text></Pressable></View>
 {storageError?<Text style={styles.muted}>Favoriler bu oturumda kullanılabilir; cihazda saklama başarısız oldu.</Text>:onlyFavorites?<Text style={styles.muted}>Favoriler yalnızca bu cihazda saklanır.</Text>:null}
 <Button title="3D animasyon kütüphanesini aç" secondary onPress={()=>openWeb('/dashboard#library3d')}/>
 <FlatList data={rows} keyExtractor={item=>item.id} keyboardShouldPersistTaps="handled" initialNumToRender={16} renderItem={({item})=><View style={styles.itemRow}><View style={styles.itemInfo}><Text style={styles.itemName}>{item.name}</Text><Text style={styles.muted}>{muscleLabels[item.muscle]||item.muscle}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={favoriteIds.has(item.id)?item.name+' favorilerden çıkar':item.name+' favorilere ekle'} accessibilityState={{selected:favoriteIds.has(item.id),disabled:!loaded}} disabled={!loaded} onPress={()=>toggle(item.id)} style={styles.favoriteButton}><Text style={[styles.favoriteIcon,favoriteIds.has(item.id)&&styles.active]}>{favoriteIds.has(item.id)?'★':'☆'}</Text></Pressable></View>} ListEmptyComponent={<Text style={styles.muted}>{onlyFavorites?'Bu filtreye uygun favori bulunamadı.':'Hareket bulunamadı.'}</Text>}/>
 </View>
}
function Shell(){
 const [tab,setTab]=useState<Tab>('coach'),[uri,setUri]=useState(safeTab('/dashboard')),[error,setError]=useState(false),[notice,setNotice]=useState(''),[canBack,setCanBack]=useState(false),[reload,setReload]=useState(0);
 const web=useRef<WebView<{}>>(null);
 const openWeb=(path:string)=>{Keyboard.dismiss();setError(false);setNotice('');setUri(safeTab(path));setTab('coach')};
 useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(tab!=='coach'){setTab('coach');return true}if(canBack){web.current?.goBack();return true}return false});return()=>sub.remove()},[tab,canBack]);
 return <SafeAreaView style={styles.shell} edges={['top','bottom','left','right']}><StatusBar barStyle="light-content"/><View style={styles.header}><Text style={styles.brand}>UNDEFINED<Text style={{color:colors.gold}}>.</Text></Text><Text style={styles.test}>TEST</Text></View><View style={[styles.web,tab!=='coach'&&styles.hidden]}>{error?<View style={styles.body}><Text style={styles.heading}>Bağlantı kurulamadı</Text><Text style={styles.muted}>İnternet bağlantını kontrol et. Çevrimdışı hareket listesi ve sayaç açık kalır.</Text><Button title="Tekrar dene" onPress={()=>{setError(false);setReload(n=>n+1)}}/></View>:<WebView<{}> key={reload} ref={web} style={styles.web} source={{uri}} applicationNameForUserAgent={MOBILE_AGENT} originWhitelist={['*']} onShouldStartLoadWithRequest={request=>{const ok=trustedNavigation(request.url);if(!ok)setNotice('Bu bağlantı test uygulamasında açılmıyor.');return ok}} onOpenWindow={()=>setNotice('Harici bağlantılar mobil testte kapalı.')} onNavigationStateChange={s=>{setCanBack(s.canGoBack);if(!trustedNavigation(s.url)){web.current?.stopLoading();setError(true)}}} onError={()=>setError(true)} onHttpError={event=>{if(event.nativeEvent.statusCode>=500)setError(true)}} startInLoadingState renderLoading={()=> <View style={styles.loading}><ActivityIndicator color={colors.gold}/><Text style={styles.muted}>Koçluk paneli yükleniyor</Text></View>} javaScriptEnabled domStorageEnabled mixedContentMode="never" allowFileAccess={false} allowFileAccessFromFileURLs={false} allowUniversalAccessFromFileURLs={false} thirdPartyCookiesEnabled={false} setSupportMultipleWindows={true} pullToRefreshEnabled allowsBackForwardNavigationGestures/>}{!!notice&&<Pressable onPress={()=>setNotice('')} style={styles.notice}><Text style={styles.white}>{notice} ×</Text></Pressable>}</View>
 <View style={[styles.web,tab!=='catalog'&&styles.hidden]}><NativeCatalog openWeb={openWeb}/></View>
 <View style={[styles.web,tab!=='timer'&&styles.hidden]}><NativeTimer/></View>
 {tab==='account'&&<View style={styles.body}><Text style={styles.kicker}>HESAP VE DESTEK</Text><Text style={styles.heading}>Hesabım</Text><Button title="Profil ve oturum" onPress={()=>openWeb('/dashboard#profile')}/><Button title="Bildirimler" secondary onPress={()=>openWeb('/dashboard#notifications')}/><Button title="Gizlilik ve veriler" secondary onPress={()=>openWeb('/privacy')}/><Button title="Hesap silme talebi" secondary onPress={()=>openWeb('/account-deletion')}/><Text style={styles.muted}>Sürüm 1.0.0 · Yalnızca test sunucusu. Canlı üye verileri kullanılmaz.</Text></View>}
 <View style={styles.nav}>{tabs.map(t=><Pressable accessibilityRole="tab" accessibilityState={{selected:tab===t.key}} key={t.key} onPress={()=>{Keyboard.dismiss();setNotice('');setTab(t.key)}} style={styles.navItem}><Text style={[styles.navIcon,tab===t.key&&styles.active]}>{t.icon}</Text><Text style={[styles.navLabel,tab===t.key&&styles.active]}>{t.title}</Text></Pressable>)}</View></SafeAreaView>
}
export default function App(){return <SafeAreaProvider><Shell/></SafeAreaProvider>}
const styles=StyleSheet.create({shell:{flex:1,backgroundColor:colors.bg},header:{height:52,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:18,borderBottomWidth:1,borderColor:colors.line},brand:{fontSize:20,fontWeight:'900',letterSpacing:1,color:colors.text},test:{color:colors.gold,fontSize:10,fontWeight:'800',letterSpacing:2},web:{flex:1,backgroundColor:colors.bg},hidden:{display:'none'},body:{flex:1,padding:18,gap:14},timerBody:{padding:18,gap:14,paddingBottom:26},alertToggle:{backgroundColor:colors.surface,borderColor:colors.line,borderWidth:1,borderRadius:12,padding:14,flexDirection:'row',alignItems:'center',gap:12,minHeight:56},kicker:{color:colors.gold,letterSpacing:2,fontSize:10,fontWeight:'800'},heading:{color:colors.text,fontWeight:'800',fontSize:26},muted:{color:colors.muted,fontSize:13,lineHeight:19},white:{color:colors.text,fontSize:12},input:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.line,borderRadius:12,padding:14,color:colors.text,fontSize:15},row:{flexDirection:'row',flexWrap:'wrap',gap:7},chip:{paddingVertical:9,paddingHorizontal:12,borderRadius:20,borderWidth:1,borderColor:colors.line,backgroundColor:colors.surface},selected:{borderColor:colors.gold},button:{backgroundColor:colors.gold,borderRadius:12,padding:15,alignItems:'center',minHeight:48},secondary:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.gold},buttonText:{fontWeight:'800',color:colors.bg,fontSize:14},filterScroller:{flexGrow:0},filterContent:{gap:7,paddingBottom:2},summaryRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},link:{fontSize:12,fontWeight:'700',color:colors.gold},itemRow:{borderBottomWidth:1,borderColor:colors.line,paddingVertical:7,flexDirection:'row',alignItems:'center',gap:8},itemInfo:{flex:1},favoriteButton:{width:48,height:48,alignItems:'center',justifyContent:'center'},favoriteIcon:{fontSize:25,color:colors.muted},itemName:{fontSize:15,fontWeight:'700',color:colors.text},clock:{alignItems:'center',paddingVertical:36,backgroundColor:colors.surface,borderColor:colors.line,borderWidth:1,borderRadius:22,gap:8},clockText:{fontSize:60,fontWeight:'800',color:colors.gold,fontVariant:['tabular-nums']},nav:{flexDirection:'row',borderTopWidth:1,borderColor:colors.line,backgroundColor:colors.surface,paddingTop:7,paddingBottom:5},navItem:{flex:1,alignItems:'center',justifyContent:'center',minHeight:51,gap:3},navIcon:{fontSize:23,color:colors.muted},navLabel:{fontSize:10,fontWeight:'700',color:colors.muted},active:{color:colors.gold},loading:{position:'absolute',top:0,right:0,bottom:0,left:0,backgroundColor:colors.bg,justifyContent:'center',alignItems:'center',gap:12},notice:{backgroundColor:colors.surface,padding:10}});
