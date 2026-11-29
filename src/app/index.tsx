import React,{useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,Alert,Animated,Appearance,BackHandler,Platform,Pressable,ScrollView,Share,StatusBar,StyleSheet,View,useColorScheme} from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Feather} from '@expo/vector-icons';
import {AGENCIES,Article,fetchChannel,newestFirst,scoreArticle,formatAbstractForReading} from '../lib/sources';
import {toggleFilter,activeFilter,savedArticles} from '../lib/filters';
import {AI_DEFAULT_MODELS} from '../lib/ai';
import {summarizeFullText,type FullTextSource} from '../lib/fulltext-summary';
import {preparePdfForVision,prepareWebVisuals} from '../lib/vision-source';
import {requestVision,VISION_SYSTEM} from '../lib/vision-ai';
import {PdfTextExtractor,type PdfExtracted} from '../ui/pdf-text-extractor';
import {DEFAULT_PREFS,Prefs,bookmarkIds,getKey,loadArticles,loadNewsArticles,loadPrefs,readSetting,readSummary,saveArticles,saveNewsArticles,saveKey,savePrefs,setBookmark,writeSetting,writeSummary} from '../lib/storage';
import {NEWS_SOURCES,NEWS_SECTIONS,newsPublishersForRegion,dedupeNews,fetchNewsSource,filterNews,isNewsArticle,newsSourceLabel,newsSourceShort,type NewsSection} from '../lib/news';
import {paletteFor,articleFontSize} from '../ui/palette';
import {t,agencyLabel,channelLabel,type MessageKey} from '../lib/i18n';
import {ActionRow,ChoiceChip,Divider,IconButton,KeyValueLabel,SmallMeta,TopBar,UnderlineTabs,RoundedFilterTabs,FILTER_OVERLAY_HEIGHT,TITLE_BAR_HEIGHT} from '../ui/parts';
import {dateCaption} from '../ui/article-row';
import {ArticleList,type RowHandlers} from '../ui/article-list';
import {SwipePager} from '../ui/swipe-pager';
import {Text,TextInput,TextScaleProvider} from '../ui/scaled-text';
import {Ionicons} from '@expo/vector-icons';
import * as ScreenOrientation from 'expo-screen-orientation';
import {CustomizeSections} from '../ui/customize';
import {AISettings,FeedSettings,KeywordSettings,PreferenceSettings,SourceSettings} from '../ui/settings';
import {getOfflineOriginal,saveOfflineOriginal,findPublicationPdf,offlineFile,type OfflineOriginal} from '../lib/offline-originals';
import {OriginalReader} from '../ui/original-reader';
import {AiSummarySheet} from '../ui/ai-summary-sheet';
import {AiSparklesIcon} from '../ui/app-icons';
import {publicationSharePayload} from '../lib/share-publication';
import {CustomizeNewsSections} from '../ui/customize-news';
import {resolveSummaryFormat,summaryFormatCacheId,CUSTOM_SUMMARY_FORMAT} from '../lib/summary-format';

// Keep the native splash visible until the saved theme is loaded, avoiding a flash of DEFAULT_PREFS colors.
void SplashScreen.preventAutoHideAsync().catch(()=>{});
type Tab='home'|'news'|'feed'|'menu';
type Page='main'|'search'|'feedSettings'|'sourcesHome'|'sourcesFeed'|'keywords'|'ai'|'preferences'|'about';
type FeedTab='feed'|'saved';
const findAgency=(id:string)=>AGENCIES.find(a=>a.id===id);
const tabItems:{id:Tab;label:string;icon:React.ComponentProps<typeof Feather>['name']}[]=[
 {id:'home',label:'Home',icon:'home'},{id:'news',label:'News',icon:'globe'},{id:'feed',label:'Feed',icon:'file-text'},{id:'menu',label:'Menu',icon:'menu'}];
const feedTabItems:{id:FeedTab;label:string}[]=[
 {id:'feed',label:'Feed'},{id:'saved',label:'Saved'}];
const FEED_TABS:readonly FeedTab[]=['feed','saved'];
// Launch-time sync is skipped when the last successful sync is this recent; pull-to-refresh always syncs.
const AUTO_SYNC_INTERVAL_MS=10*60*1000;
const SYNC_STAMP={research:'lastSync.research',news:'lastSync.news'} as const;
const recentlySynced=async(key:string)=>{
 try{const at=Number(await readSetting(key));return Number.isFinite(at)&&Date.now()-at>=0&&Date.now()-at<AUTO_SYNC_INTERVAL_MS;}catch{return false;}
};

export default function EconBrief(){
 useEffect(()=>{void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(()=>{});},[]);
 const systemDark=useColorScheme()==='dark';
 const [prefs,setPrefs]=useState<Prefs>(DEFAULT_PREFS);
 const lang=prefs.language;
 const tr=(key:MessageKey,vars:Record<string,string|number>={})=>t(lang,key,vars);
 const p=useMemo(()=>paletteFor(prefs.appearance,systemDark,prefs.accentTone),[prefs.appearance,systemDark,prefs.accentTone]);
 const [tab,setTab]=useState<Tab>('home');
 const [page,setPage]=useState<Page>('main');
 const [backStack,setBackStack]=useState<Page[]>([]);
 const [items,setItems]=useState<Article[]>([]);
 const [newsItems,setNewsItems]=useState<Article[]>([]);
 const [newsLoading,setNewsLoading]=useState(false);
 const [newsErrors,setNewsErrors]=useState<string[]>([]);
 const [newsSection,setNewsSection]=useState<NewsSection>('recent');
 const [newsPublisherFilters,setNewsPublisherFilters]=useState<Record<'kr'|'global',string[]>>({kr:[],global:[]});
 const [saved,setSaved]=useState<string[]>([]);
 const [ready,setReady]=useState(false);
 const [themeReady,setThemeReady]=useState(false);
 const [loading,setLoading]=useState(false);
 const [errors,setErrors]=useState<string[]>([]);
 const [syncTime,setSyncTime]=useState('');
 const [homeAgency,setHomeAgency]=useState('today');
 const [homeTypes,setHomeTypes]=useState<Record<string,string[]>>({});
 const [feedTab,setFeedTab]=useState<FeedTab>('feed');
 const [feedKeywords,setFeedKeywords]=useState<string[]>([]);
 const [sheet,setSheet]=useState(false);
 const [newsSheet,setNewsSheet]=useState(false);
 const [searchScope,setSearchScope]=useState<'home'|'news'>('home');
 const [search,setSearch]=useState('');
 const [detail,setDetail]=useState<Article|null>(null);
 const [reader,setReader]=useState<{article:Article;original:OfflineOriginal|null;mode:'offline'|'web'|'loading'}|null>(null);
 const readerRequest=useRef(0);
 const [apiKey,setApiKey]=useState('');
 const [aiBusy,setAiBusy]=useState(false);
 const [aiStatus,setAiStatus]=useState('');
 const [summary,setSummary]=useState('');
 const [summaryForId,setSummaryForId]=useState<string|null>(null);
 const [summarySheet,setSummarySheet]=useState(false);
 const [summarySheetArticle,setSummarySheetArticle]=useState<Article|null>(null);
 const summarySheetRequest=useRef(0);
 const preparedSource=useRef<{id:string;source:FullTextSource}|null>(null);
 const [pdfJob,setPdfJob]=useState<{original:OfflineOriginal;token:number}|null>(null);
 const summaryToken=useRef(0);
 const summaryAbort=useRef<AbortController|null>(null);
 const pendingExtraction=useRef<{resolve:(data:PdfExtracted)=>void;reject:(e:Error)=>void}|null>(null);
 const cancelSummary=()=>{
  summaryToken.current+=1;summaryAbort.current?.abort();summaryAbort.current=null;
  pendingExtraction.current?.reject(new Error('Summary cancelled'));pendingExtraction.current=null;
  setPdfJob(null);setAiBusy(false);setAiStatus('');
 };
 const extractPdf=(original:OfflineOriginal)=>new Promise<PdfExtracted>((resolve,reject)=>{
  pendingExtraction.current={resolve,reject};setPdfJob({original,token:summaryToken.current});
 });
 // The title bar follows finger-driven scroll continuously instead of snapping after a threshold.
 const headerMotion=useRef(new Animated.Value(1)).current;
 const previousScrollY=useRef(0);
 const headerHiddenPx=useRef(0);
 const expandHeader=useCallback(()=>{
  headerHiddenPx.current=0;
  previousScrollY.current=0;
  headerMotion.setValue(1);
 },[headerMotion]);
 const trackScroll=useCallback((y:number)=>{
  const next=Math.max(0,y);
  const delta=next-previousScrollY.current;
  previousScrollY.current=next;
  if(next<=1){headerHiddenPx.current=0;headerMotion.setValue(1);return;}
  if(Math.abs(delta)<0.35)return;
  headerHiddenPx.current=Math.max(0,Math.min(TITLE_BAR_HEIGHT,headerHiddenPx.current+delta));
  headerMotion.setValue(1-headerHiddenPx.current/TITLE_BAR_HEIGHT);
 },[headerMotion]);
 // Swiping between section tabs is handled natively by SwipePager (see ../ui/swipe-pager).
 const selectHomeAgency=useCallback((id:string)=>{setHomeAgency(id);expandHeader();},[expandHeader]);
 const selectNewsSection=useCallback((id:NewsSection)=>{setNewsSection(id);expandHeader();},[expandHeader]);
 const selectFeedTab=useCallback((id:FeedTab)=>{setFeedTab(id);expandHeader();},[expandHeader]);
 const collapsibleHeader=(node:React.ReactNode)=><Animated.View style={{
  overflow:'hidden',
  height:Animated.multiply(headerMotion,TITLE_BAR_HEIGHT),
  opacity:headerMotion
 }}><View style={{height:TITLE_BAR_HEIGHT}}>{node}</View></Animated.View>;

 const updatePrefs=useCallback((patch:Partial<Prefs>)=>{
  setPrefs(prev=>{const next={...prev,...patch};savePrefs(next).catch(e=>console.warn('Preferences save',e));return next;});
 },[]);
 const refresh=useCallback(async(current:Prefs)=>{
  const enabled=AGENCIES.filter(a=>current.agencies.includes(a.id)||current.feedAgencies.includes(a.id));
  const jobs=enabled.flatMap(a=>a.channels.filter(c=>
   (current.channels[a.id]||[]).includes(c.id)||(current.feedChannels[a.id]||[]).includes(c.id)
  ).map(c=>({agency:a,channel:c})));
  if(!jobs.length){setErrors([t(current.language,'noChannels')]);return;}
  setLoading(true);
  const collected:Article[]=[];
  const failed:string[]=[];
  try{
   for(let i=0;i<jobs.length;i+=3){
    await Promise.all(jobs.slice(i,i+3).map(async({agency,channel})=>{
     try{collected.push(...await fetchChannel(agency,channel));}
     catch(e){failed.push(agency.short+' · '+channel.name+': '+String(e instanceof Error?e.message:e));}
    }));
   }
   if(collected.length){
    await saveArticles(collected);
    void writeSetting(SYNC_STAMP.research,String(Date.now())).catch(()=>{});
   }
   setItems(await loadArticles());
   setSyncTime(new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}));
  }catch(e){failed.push(t(current.language,'saveFailed')+': '+String(e));}
  finally{setErrors(failed);setLoading(false);}
 },[]);
 const refreshNews=useCallback(async(current:Prefs)=>{
  const sources=NEWS_SOURCES.filter(src=>current.newsSources.includes(src.id));
  setNewsLoading(true);
  const fetched:Article[]=[],failed:string[]=[];
  try{
   for(let i=0;i<sources.length;i+=3){
    await Promise.all(sources.slice(i,i+3).map(async source=>{
     const result=await fetchNewsSource(source);
     fetched.push(...result.items);failed.push(...result.errors);
    }));
   }
   const unique=dedupeNews(fetched);
   if(unique.length){
    await saveNewsArticles(unique);
    void writeSetting(SYNC_STAMP.news,String(Date.now())).catch(()=>{});
   }
   setNewsItems(await loadNewsArticles());
  }catch(e){failed.push('News: '+String(e instanceof Error?e.message:e));}
  finally{setNewsErrors(failed);setNewsLoading(false);}
 },[]);
 useEffect(()=>{let valid=true;(async()=>{
  try{
   const initial=await loadPrefs();
   if(valid){setPrefs(initial);setThemeReady(true);}
   // Independent local reads run together so the cached lists appear sooner.
   const [cached,newsCached,marked,secret,freshResearch,freshNews]=await Promise.all([
    loadArticles(),loadNewsArticles(),bookmarkIds(),getKey(initial.aiProvider).catch(()=>''),
    recentlySynced(SYNC_STAMP.research),recentlySynced(SYNC_STAMP.news)]);
   if(!valid)return;
   setItems(cached);setNewsItems(newsCached);setSaved(marked);setApiKey(secret);setReady(true);
   // Avoid refetching every RSS feed on each relaunch; empty caches always sync.
   await Promise.all([
    freshResearch&&cached.length?Promise.resolve():refresh(initial),
    freshNews&&newsCached.length?Promise.resolve():refreshNews(initial)]);
  }catch(e){if(valid){setErrors([String(e)]);setThemeReady(true);setReady(true);}}
 })();return()=>{valid=false;};},[refresh,refreshNews]);

 useEffect(()=>{
  if(!themeReady)return;
  Appearance.setColorScheme(prefs.appearance==='system'?'auto':prefs.appearance);
  void SystemUI.setBackgroundColorAsync(p.background).catch(()=>{});
  void SplashScreen.hideAsync().catch(()=>{});
 },[themeReady,prefs.appearance,p.background]);
 useEffect(()=>{if(!ready)return;let active=true;setApiKey('');getKey(prefs.aiProvider).then(key=>{if(active)setApiKey(key);}).catch(()=>{});return()=>{active=false;};},[prefs.aiProvider,ready]);
 const navigate=(next:Page)=>{setBackStack(s=>[...s,page]);setPage(next);};
 const openSearch=(scope:'home'|'news')=>{setSearch('');setSearchScope(scope);navigate('search');};
 const goBack=()=>{
  if(reader){cancelSummary();summarySheetRequest.current+=1;setSummarySheet(false);readerRequest.current+=1;setReader(null);return;}
  if(detail){cancelSummary();setDetail(null);return;}
  if(page!=='main'){setPage(backStack[backStack.length-1]||'main');setBackStack(s=>s.slice(0,-1));return;}
  if(tab!=='home'){setTab('home');return;}
 };
 useEffect(()=>{
  if(Platform.OS!=='android')return;
  const sub=BackHandler.addEventListener('hardwareBackPress',()=>{
   if(reader||detail||page!=='main'||tab!=='home'){goBack();return true;}
   return false;
  });
  return()=>sub.remove();
 },[reader,detail,page,tab,backStack]);
 const switchTab=(next:Tab)=>{cancelSummary();summarySheetRequest.current+=1;setSummarySheet(false);readerRequest.current+=1;setTab(next);setPage('main');setBackStack([]);setDetail(null);setReader(null);expandHeader();};
 const ensureOriginal=(a:Article):Promise<OfflineOriginal>=>saveOfflineOriginal(a);
 const toggleSaved=async(id:string)=>{
  const next=!saved.includes(id);
  try{
   await setBookmark(id,next);
   setSaved(prev=>next?[...new Set([...prev,id])]:prev.filter(x=>x!==id));
   if(next){
    const article=items.find(a=>a.id===id)||newsItems.find(a=>a.id===id);
    if(article)void ensureOriginal(article).catch(e=>Alert.alert(tr('originalError'),tr('bookmarkWithoutOriginal')+'\n'+String(e instanceof Error?e.message:e)));
   }
  }catch(e){Alert.alert(tr('saveFailed'),String(e));}
 };
 const fullTextCacheModel=()=>['visual-v2',prefs.aiModel.trim()||AI_DEFAULT_MODELS[prefs.aiProvider],prefs.aiLanguage,summaryFormatCacheId(prefs.aiStyle,prefs.aiCustomFormat)].join(':');
 const openDetail=async(a:Article)=>{
  cancelSummary();preparedSource.current=null;setDetail(a);setSummary('');setSummaryForId(a.id);
  const token=summaryToken.current;
  try{
   const cached=await readSummary(a.id,prefs.aiProvider,fullTextCacheModel());
   if(token===summaryToken.current)setSummary(cached||'');
  }catch{}
 };
 const openPublication=async(a:Article)=>{
  summarySheetRequest.current+=1;
  const token=++readerRequest.current;
  cancelSummary();
  if(isNewsArticle(a)){
   setReader({article:a,original:null,mode:'web'});
   return;
  }
  // Keep the publication detail mounted underneath the reader, so Back restores it.
  // For a direct Home/Feed/News list opening, detail is already null.
  setReader({article:a,original:null,mode:'loading'});
  let cached:OfflineOriginal|null=null;
  try{
   cached=await getOfflineOriginal(a.id);
   if(token!==readerRequest.current)return;
   if(cached?.kind==='pdf'){
    setReader({article:a,original:cached,mode:'offline'});
    return;
   }
   const pdfUrl=await findPublicationPdf(a);
   if(token!==readerRequest.current)return;
   if(pdfUrl){
    try{
     const original=await ensureOriginal({...a,pdfUrl});
     if(token!==readerRequest.current)return;
     if(original.kind==='pdf'){
      setReader({article:a,original,mode:'offline'});
      return;
     }
    }catch(e){
     console.warn('Inline PDF unavailable; opening official page',String(e));
    }
   }
   setReader({article:a,original:cached,mode:'web'});
  }catch(e){
   if(token!==readerRequest.current)return;
   // A previously downloaded page remains readable when the device is offline.
   setReader({article:a,original:cached,mode:cached?.kind==='page'?'offline':'web'});
  }
 };
 const openOriginal=(a:Article)=>void openPublication(a);
 const sharePublication=async(a:Article)=>{
  const payload=publicationSharePayload(a);
  if(!payload){Alert.alert(tr('shareFailed'),tr('officialUnavailable'));return;}
  try{
   await Share.share(Platform.OS==='ios'
    ?{title:payload.title,message:payload.title,url:payload.url}
    :{title:payload.title,message:payload.message});
  }catch(e){Alert.alert(tr('shareFailed'),String(e instanceof Error?e.message:e));}
 };
 const savedSet=useMemo(()=>new Set(saved),[saved]);
 const subscribedHomeIds=useMemo(()=>prefs.homeOrder.filter(id=>prefs.agencies.includes(id)),[prefs.homeOrder,prefs.agencies]);
 const homePages=useMemo(()=>['today',...subscribedHomeIds],[subscribedHomeIds]);
 // Lists for every swipeable page are prepared together, so a neighbouring page is ready before it slides in.
 const homeLists=useMemo(()=>{
  const base=items.filter(a=>prefs.agencies.includes(a.agency)&&(prefs.channels[a.agency]||[]).includes(a.channel));
  const lists:Record<string,Article[]>={today:newestFirst(base)};
  for(const id of subscribedHomeIds){
   const agency=findAgency(id);
   const available=(agency?.channels||[]).filter(c=>(prefs.channels[id]||[]).includes(c.id)).map(c=>c.id);
   const active=activeFilter(homeTypes[id]||[],available);
   lists[id]=lists.today.filter(a=>a.agency===id&&(!active.length||active.includes(a.channel)));
  }
  return lists;
 },[items,prefs.agencies,prefs.channels,subscribedHomeIds,homeTypes]);
 const feedList=useMemo(()=>{
  let list=items.filter(a=>prefs.feedAgencies.includes(a.agency)&&(prefs.feedChannels[a.agency]||[]).includes(a.channel));
  const active=activeFilter(feedKeywords,prefs.keywords);
  if(active.length)list=list.filter(a=>scoreArticle(a,active)>0);
  return newestFirst(list);
 },[items,prefs.feedAgencies,prefs.feedChannels,prefs.keywords,feedKeywords]);
 // Feed > Saved lists every bookmark: research publications and news articles together.
 const savedList=useMemo(()=>savedArticles([items,newsItems],savedSet),[items,newsItems,savedSet]);
 const newsLists=useMemo(()=>{
  const lists={} as Record<NewsSection,Article[]>;
  for(const section of NEWS_SECTIONS){
   const available=(section==='recent'?[]:newsPublishersForRegion(section,prefs.newsSources)).map(s=>s.id);
   const selected=section==='recent'?[]:activeFilter(newsPublisherFilters[section],available);
   lists[section]=filterNews(newsItems,section,prefs.newsSources,selected);
  }
  return lists;
 },[newsItems,prefs.newsSources,newsPublisherFilters]);
 const searchItems=useMemo(()=>{
  const word=search.trim().toLocaleLowerCase();
  if(!word)return [];
  if(searchScope==='news')return newestFirst(newsItems.filter(a=>prefs.newsSources.includes(a.agency.replace(/^news_/,''))&&
   (a.title+' '+a.description+' '+newsSourceLabel(a,'ko')+' '+newsSourceLabel(a,'en')+' '+newsSourceShort(a)).toLocaleLowerCase().includes(word)));
  return newestFirst(items.filter(a=>(a.title+' '+a.description+' '+findAgency(a.agency)?.name+' '+findAgency(a.agency)?.short).toLocaleLowerCase().includes(word)));
 },[items,newsItems,prefs.newsSources,search,searchScope]);
 // Every row gets the same callback objects for the whole session (so memoized rows stay untouched);
 // the latest handlers are looked up when a row is pressed.
 const rowActions=useRef<RowHandlers>({onOpen:()=>{},onBookmark:()=>{},onOriginal:()=>{},onShare:()=>{}});
 useLayoutEffect(()=>{
  rowActions.current={
   onOpen:a=>{void (isNewsArticle(a)||prefs.readingMode==='original'?openPublication(a):openDetail(a));},
   onBookmark:id=>{void toggleSaved(id);},
   onOriginal:a=>openOriginal(a),
   onShare:a=>{void sharePublication(a);},
  };
 });
 const rowHandlers=useMemo<RowHandlers>(()=>({
  onOpen:a=>rowActions.current.onOpen(a),
  onBookmark:id=>rowActions.current.onBookmark(id),
  onOriginal:a=>rowActions.current.onOriginal(a),
  onShare:a=>rowActions.current.onShare(a),
 }),[]);
 const prefsRef=useRef(prefs);
 useLayoutEffect(()=>{prefsRef.current=prefs;},[prefs]);
 const refreshResearch=useCallback(()=>{void refresh(prefsRef.current);},[refresh]);
 const refreshNewsNow=useCallback(()=>{void refreshNews(prefsRef.current);},[refreshNews]);
 const listFor=(list:Article[],{highlightTop=false,topInset=0,active=true,news=false}:{highlightTop?:boolean;topInset?:number;active?:boolean;news?:boolean}={})=>
  <ArticleList data={list} p={p} saved={savedSet} highlightTop={highlightTop} topInset={topInset}
   refreshing={news?newsLoading:loading} onRefresh={news?refreshNewsNow:refreshResearch}
   onScrollY={active&&page==='main'?trackScroll:undefined}
   emptyTitle={news?tr(newsLoading?'loading':'newsEmpty'):tr(loading?'loading':'noItems')}
   emptyHelp={tr(news?'newsEmptyHelp':'noItemsHelp')}
   showExcerpt={prefs.showExcerpts} showThumbnail={prefs.showThumbnails} textSize={prefs.textSize} locale={lang} handlers={rowHandlers}/>;
 const loadOriginalText=async(article:Article,token:number):Promise<FullTextSource>=>{
  if(preparedSource.current?.id===article.id)return preparedSource.current.source;
  setAiStatus(tr('aiFetchingOriginal'));
  const original=await ensureOriginal(article);
  if(token!==summaryToken.current)throw new Error('Cancelled');
  let source:FullTextSource;
  if(original.kind==='pdf'){
   setAiStatus(tr('aiExtractingPdf'));
   const extracted=await extractPdf(original);
   if(token!==summaryToken.current)throw new Error('Cancelled');
   setPdfJob(null);pendingExtraction.current=null;
   source={kind:'pdf',url:original.sourceUrl,text:extracted.text,
    totalPages:extracted.totalPages,readPages:extracted.readPages,
    blankPages:extracted.blankPages,partial:extracted.partial};
  }else{
   source={kind:'web',url:original.sourceUrl,text:await offlineFile(original).text()};
  }
  if(source.text.trim().length<160)
   throw new Error(tr('aiOriginalUnreadable'));
  if(token!==summaryToken.current)throw new Error('Cancelled');
  preparedSource.current={id:article.id,source};
  return source;
 };
 const summaryAction=async(articleOverride?:Article)=>{
  const article=articleOverride||detail;
  if(!article||aiBusy)return;
  if(!apiKey.trim()){Alert.alert(tr('aiKeyNeeded'),tr('aiProviderKeyMissing'));return;}
  let summaryStyle:string;
  try{summaryStyle=resolveSummaryFormat(prefs.aiStyle,prefs.aiCustomFormat);}catch{Alert.alert(tr('summaryFormat'),tr('summaryCustomRequired'));return;}
  cancelSummary();
  setSummaryForId(article.id);
  setSummary('');
  const token=summaryToken.current;
  const controller=new AbortController();
  summaryAbort.current=controller;setAiBusy(true);setAiStatus(tr('aiFetchingOriginal'));
  try{
   const provider=prefs.aiProvider,model=prefs.aiModel.trim()||AI_DEFAULT_MODELS[provider];
   const original=await ensureOriginal(article);
   if(token!==summaryToken.current)return;
   const goal=tr('aiVisualGoal')+'\n'+
    'Document: '+article.title+'\nInstitution: '+article.agency+
    '\nLanguage: '+prefs.aiLanguage+'\nStyle: '+summaryStyle+
    '\nProvide grounded findings, method, economic implications, limitations. Distinguish visible charts and figures from uncertain interpretations. Do not invent statistics.';
   const system=VISION_SYSTEM+' Respond in '+prefs.aiLanguage+'.';
   let body='';
   if(original.kind==='pdf'){
    setAiStatus(tr('aiPreparingVisuals'));
    const pdf=await preparePdfForVision(original,provider);
    if(token!==summaryToken.current)return;
    if(pdf){
     setAiStatus(tr('aiAnalyzingVisuals'));
     const answer=await requestVision(provider,apiKey,model,system,{prompt:goal,pdf},controller.signal);
     body=tr('aiPdfVisionCoverage',{size:(original.size/1024/1024).toFixed(1)})+'\n\n'+answer;
    }else{
     // Above the safe inline document limit: do not mislabel a text-only result
     // as visual PDF analysis.
     const source=await loadOriginalText(article,token);
     setAiStatus(tr('aiAnalyzing'));
     const result=await summarizeFullText({
      provider,key:apiKey,model,language:prefs.aiLanguage,style:summaryStyle,
      title:article.title,agency:article.agency,source,locale:lang,signal:controller.signal,
      onProgress:s=>{if(token===summaryToken.current)setAiStatus(
       s.stage==='part'?tr('aiChunkProgress',{current:s.current,total:s.total}):tr('aiCombining'));},
     });
     body=tr('aiVisualFallback')+'\n'+result.coverage+'\n\n'+result.summary;
    }
   }else{
    const source=await loadOriginalText(article,token);
    if(token!==summaryToken.current)return;
    setAiStatus(tr('aiPreparingVisuals'));
    let visuals:{images:Awaited<ReturnType<typeof prepareWebVisuals>>['images'];candidates:number;omitted:number;dynamicOrSvg:number}={
     images:[],candidates:0,omitted:0,dynamicOrSvg:0};
    let imageLookupFailed=false;
    try{visuals=await prepareWebVisuals(original.sourceUrl,controller.signal);}
    catch(e){if(controller.signal.aborted)throw e;imageLookupFailed=true;}
    if(token!==summaryToken.current)return;
    const omissions=visuals.omitted+visuals.dynamicOrSvg;
    const coverage=tr('aiWebVisionCoverage',{count:visuals.images.length})+
     (omissions||imageLookupFailed?tr('aiVisualMissing'):'');
    if(visuals.images.length){
     setAiStatus(tr('aiAnalyzingVisuals'));
     let supportingText=source.text;
     if(supportingText.length>24000){
      const textResult=await summarizeFullText({
       provider,key:apiKey,model,language:prefs.aiLanguage,style:summaryStyle,
       title:article.title,agency:article.agency,source,locale:lang,signal:controller.signal,
       onProgress:s=>{if(token===summaryToken.current)setAiStatus(
        s.stage==='part'?tr('aiChunkProgress',{current:s.current,total:s.total}):tr('aiCombining'));},
      });
      supportingText='Earlier source-text analysis (images not yet reviewed):\n'+textResult.summary;
     }
     if(token!==summaryToken.current)return;
     const answer=await requestVision(provider,apiKey,model,system,
      {prompt:goal+'\nActual official webpage body/evidence:\n'+supportingText+
       '\nAnalyze the attached graphs together with the text, and state if visuals are omitted.',images:visuals.images},
      controller.signal);
     body=coverage+'\n\n'+answer;
    }else{
     setAiStatus(tr('aiAnalyzing'));
     const result=await summarizeFullText({
      provider,key:apiKey,model,language:prefs.aiLanguage,style:summaryStyle,
      title:article.title,agency:article.agency,source,locale:lang,signal:controller.signal,
      onProgress:s=>{if(token===summaryToken.current)setAiStatus(
       s.stage==='part'?tr('aiChunkProgress',{current:s.current,total:s.total}):tr('aiCombining'));},
     });
     body=(omissions||imageLookupFailed?tr('aiVisualFallback')+'\n':'')+
      coverage+' · '+result.coverage+'\n\n'+result.summary;
    }
   }
   if(token!==summaryToken.current)return;
   setSummary(body);
   await writeSummary(article.id,provider+':'+fullTextCacheModel(),body);
  }catch(e){
   if(token===summaryToken.current&&!controller.signal.aborted)
    Alert.alert(tr('aiError'),String(e instanceof Error?e.message:e));
  }finally{
   if(token===summaryToken.current){setPdfJob(null);pendingExtraction.current=null;
    summaryAbort.current=null;setAiBusy(false);setAiStatus('');}
  }
 };
 const openReaderSummary=async()=>{
  if(!reader)return;
  const article=reader.article;
  const request=++summarySheetRequest.current;
  setSummarySheetArticle(article);
  setSummarySheet(true);
  if(summaryForId===article.id&&(summary.trim()||aiBusy))return;
  setSummaryForId(article.id);setSummary('');
  try{
   const cached=await readSummary(article.id,prefs.aiProvider,fullTextCacheModel());
   if(request!==summarySheetRequest.current)return;
   if(cached){setSummary(cached);return;}
  }catch{}
  if(request===summarySheetRequest.current)void summaryAction(article);
 };
 const warning=errors.length?<Pressable onPress={()=>Alert.alert(tr('sourceError'),errors.join('\n').slice(0,2500))} style={{paddingHorizontal:20,paddingVertical:9,backgroundColor:p.accentFaint}}><Text style={{fontSize:12,color:p.accent}}>{tr('sourceErrorShort',{count:errors.length})}</Text></Pressable>:null;

 // Chips belong to the selected page and sit above the pager, so their horizontal scrolling never competes with the page swipe.
 const homeChips=homeAgency==='today'?[]:(findAgency(homeAgency)?.channels||[]).filter(c=>(prefs.channels[homeAgency]||[]).includes(c.id))
  .map(c=>({id:c.id,label:channelLabel(c,lang)}));
 const homeScreen=<>
  {collapsibleHeader(<>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,height:TITLE_BAR_HEIGHT}}>
    <Text style={{fontSize:23,color:p.text,fontWeight:'800',letterSpacing:-0.8}}>Econ<Text style={{color:p.accent}}>Brief</Text></Text>
    <IconButton name="search" label={tr('search')} p={p} onPress={()=>openSearch('home')} size={25}/>
   </View>
  </>)}
  <UnderlineTabs p={p} locale={lang} selected={homeAgency} onSelect={selectHomeAgency}
    items={[{id:'today',label:tr('today')},...subscribedHomeIds.map(id=>({id,label:findAgency(id)?.short||id}))]}
    plus={()=>setSheet(true)}/>
  {warning}
  <View style={{flex:1}}>
   <SwipePager pages={homePages} selected={homeAgency} onSelect={selectHomeAgency}
    renderPage={(id,active)=>listFor(homeLists[id]||[],{highlightTop:id==='today',topInset:id==='today'?0:FILTER_OVERLAY_HEIGHT,active})}/>
   {homeChips.length?<RoundedFilterTabs p={p} selected={homeTypes[homeAgency]||[]}
    onToggle={id=>setHomeTypes(current=>({...current,[homeAgency]:toggleFilter(current[homeAgency]||[],id)}))}
    items={homeChips}/>:null}
  </View>
 </>;
 const newsScreen=<>
  {collapsibleHeader(<TopBar title={tr('news')} locale={lang} p={p}
   action={<IconButton name="search" label={tr('search')} p={p} size={25} onPress={()=>openSearch('news')}/>}/>)}
  <UnderlineTabs p={p} locale={lang} selected={newsSection} onSelect={id=>selectNewsSection(id as NewsSection)}
   items={[{id:'recent',label:tr('today')},{id:'kr',label:tr('newsKorean')},
    {id:'global',label:tr('newsGlobal')}]}
   plus={()=>setNewsSheet(true)} plusLabel={tr('newsEditSections')}/>
  {newsErrors.length?<Pressable onPress={()=>Alert.alert(tr('sourceError'),newsErrors.join('\n').slice(0,2500))}
   style={{paddingHorizontal:20,paddingVertical:9,backgroundColor:p.accentFaint}}>
   <Text style={{fontSize:12,color:p.accent}}>{tr('newsFailed',{count:newsErrors.length})}</Text>
  </Pressable>:null}
  <View style={{flex:1}}>
   <SwipePager pages={NEWS_SECTIONS} selected={newsSection} onSelect={selectNewsSection}
    renderPage={(section,active)=>listFor(newsLists[section],{highlightTop:section==='recent',news:true,active,
     topInset:section!=='recent'&&newsPublishersForRegion(section,prefs.newsSources).length?FILTER_OVERLAY_HEIGHT:0})}/>
   {(newsSection==='kr'||newsSection==='global')?<RoundedFilterTabs p={p}
    selected={newsPublisherFilters[newsSection]}
    onToggle={id=>setNewsPublisherFilters(previous=>({...previous,[newsSection]:toggleFilter(previous[newsSection],id)}))}
    items={newsPublishersForRegion(newsSection,prefs.newsSources).map(source=>({id:source.id,label:lang==='ko'?source.nameKo:source.nameEn}))}/>:null}
  </View>
 </>;
 const feedScreen=<>
  {collapsibleHeader(<>
   <TopBar title={tr('myFeed')} locale={lang} p={p} action={<IconButton name="sliders" label={tr('feedSettings')} p={p} size={25} onPress={()=>navigate('feedSettings')}/>}/>
  </>)}
  <UnderlineTabs p={p} selected={feedTab} onSelect={id=>selectFeedTab(id as FeedTab)}
    items={feedTabItems.map(({id})=>({id,label:tr(id)}))}/>
  {warning}
  <View style={{flex:1}}>
   <SwipePager pages={FEED_TABS} selected={feedTab} onSelect={selectFeedTab}
    renderPage={(id,active)=>listFor(id==='saved'?savedList:feedList,{active,topInset:id==='feed'&&prefs.keywords.length?FILTER_OVERLAY_HEIGHT:0})}/>
   {feedTab==='feed'&&prefs.keywords.length?
    <RoundedFilterTabs p={p} selected={feedKeywords} onToggle={id=>setFeedKeywords(current=>toggleFilter(current,id))}
     items={prefs.keywords.map(k=>({id:k,label:k}))}/>:null}
  </View>
 </>;
 const menuScreen=<>
  <TopBar title={tr('menu')} locale={lang} p={p} action={<IconButton name="settings" label={tr('preferences')} p={p} size={24} onPress={()=>navigate('preferences')}/>}/>
  <ScrollView contentContainerStyle={{paddingHorizontal:20,paddingBottom:45}}>
   <KeyValueLabel p={p} title={tr('topics')} description={tr('topicsHelp')}/>
   <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:12}}>
    {prefs.keywords.slice(0,7).map(word=><ChoiceChip key={word} p={p} label={word} onPress={()=>{setFeedTab('feed');setFeedKeywords([word]);switchTab('feed');}}/>)}
   </View>
   <Divider p={p}/>
   <KeyValueLabel p={p} title={tr('quickSources')}/>
   {prefs.homeOrder.filter(id=>prefs.agencies.includes(id)).map(id=><ActionRow key={id} p={p} title={agencyLabel(findAgency(id),lang)||id} subtitle={(findAgency(id)?.channels||[]).filter(c=>(prefs.channels[id]||[]).includes(c.id)).map(c=>channelLabel(c,lang)).join(' · ')} onPress={()=>{switchTab('home');setHomeAgency(id);}}/>)}
   <ActionRow title={tr('editSources')} p={p} icon="plus" onPress={()=>setSheet(true)}/>
   <KeyValueLabel p={p} title={tr('management')}/>
   <ActionRow title={tr('feedSettings')} p={p} icon="sliders" subtitle={tr('personalFeedHelp')} onPress={()=>navigate('feedSettings')}/>
   <ActionRow title={tr('homeSourcesAction')} p={p} icon="layers" onPress={()=>navigate('sourcesHome')}/>
   <ActionRow title={tr('preferences')} p={p} icon="settings" subtitle={tr('preferencesHelp')} onPress={()=>navigate('preferences')}/>
   <ActionRow title={tr('aiSettingsAction')} p={p} aiIcon onPress={()=>navigate('ai')}/>
   <ActionRow title={tr('about')} p={p} icon="info" onPress={()=>navigate('about')}/>
  </ScrollView>
 </>;

 const detailScreen=detail?<View style={{flex:1}}>
  <TopBar title={tr('details')} locale={lang} p={p} onBack={()=>{cancelSummary();setDetail(null);}}
   action={<View style={{flexDirection:'row',alignItems:'center'}}>
    <Pressable accessibilityRole="button" accessibilityLabel={tr('sharePublication')} onPress={()=>void sharePublication(detail)}
     style={{padding:10}}><Feather name="share-2" size={21} color={p.text}/></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={tr(saved.includes(detail.id)?'cancelSave':'bookmark')} onPress={()=>void toggleSaved(detail.id)}
     style={{padding:10}}><Ionicons name={saved.includes(detail.id)?'bookmark':'bookmark-outline'} size={23} color={saved.includes(detail.id)?p.accent:p.text}/></Pressable>
   </View>}/>
  <ScrollView contentContainerStyle={{paddingHorizontal:22,paddingBottom:50}}>
   <Text style={{fontSize:13,fontWeight:'800',color:p.accent,marginTop:20}}>
    {isNewsArticle(detail)?newsSourceLabel(detail,lang):agencyLabel(findAgency(detail.agency),lang)} · {isNewsArticle(detail)?tr(detail.channel==='finance'?'newsFinance':'newsEconomy'):channelLabel(findAgency(detail.agency)?.channels.find(c=>c.id===detail.channel),lang)}
   </Text>
   <Text style={{fontWeight:'800',color:p.text,letterSpacing:-0.5,fontSize:articleFontSize('normal')+7,lineHeight:(articleFontSize('normal')+7)*1.4,marginTop:13}}>{detail.title}</Text>
   <Text style={{color:p.muted,fontSize:12,marginTop:16,marginBottom:22}}>{dateCaption(detail.date,lang)}{detail.author?' · '+detail.author:''}</Text>
   <View style={{flexDirection:'row',alignItems:'center',gap:12,marginBottom:30}}>
    <Pressable onPress={()=>openOriginal(detail)} style={{paddingHorizontal:18,backgroundColor:p.accent,borderRadius:25,paddingVertical:13,flexDirection:'row',gap:8}}><Feather name="external-link" color={p.onAccent} size={17}/><Text style={{color:p.onAccent,fontWeight:'800'}}>{tr('officialOpen')}</Text></Pressable>
    <Pressable onPress={()=>toggleSaved(detail.id)} accessibilityRole="button" accessibilityLabel={tr(saved.includes(detail.id)?'cancelSave':'bookmark')} style={{padding:11,borderWidth:1,borderColor:p.border,borderRadius:25}}><Ionicons name={saved.includes(detail.id)?'bookmark':'bookmark-outline'} color={saved.includes(detail.id)?p.accent:p.text} size={20}/></Pressable>
   </View>
   <Divider p={p}/>
   <KeyValueLabel title={tr('abstractTitle')} p={p}/>
   <Text style={{fontSize:Math.max(15,articleFontSize('normal')-1),lineHeight:articleFontSize('normal')*1.6,color:p.text}}>{detail.description?formatAbstractForReading(detail.description):tr('noAbstract')}</Text>
   <View style={{marginTop:32,borderTopWidth:1,borderTopColor:p.border,paddingTop:21}}>
    <View style={{flexDirection:'row',alignItems:'center',gap:10}}><AiSparklesIcon size={22} color={p.accent}/><Text style={{fontSize:19,fontWeight:'800',color:p.text}}>{tr('aiHelper')}</Text></View>
    <Text style={{fontSize:12,lineHeight:20,color:p.muted,marginVertical:12}}>{tr('aiExcerptNotice')}</Text>
    <Text style={{fontSize:12,lineHeight:19,color:p.muted,marginBottom:8}}>{tr('aiReadingLimit')}</Text>
    {aiStatus?<Text style={{fontSize:13,fontWeight:'600',color:p.accent,marginVertical:8}}>{aiStatus}</Text>:null}
        {summary?<Text selectable style={{fontSize:15,lineHeight:24,color:p.text,marginVertical:16}}>{summary}</Text>:null}
    <Pressable onPress={aiBusy?cancelSummary:()=>void summaryAction()} style={{paddingVertical:14,borderRadius:9,backgroundColor:p.accent,alignItems:'center'}}><Text style={{fontWeight:'800',color:p.onAccent}}>{tr(aiBusy?'aiCancel':summary?'aiAgain':'aiGenerate')}</Text></Pressable>
   </View>
  </ScrollView>
 </View>:null;

 // The reader and detail views are layered over the list instead of replacing it, so going back keeps
 // the list mounted at the same scroll position (no remount or re-render of hundreds of rows).
 const overlay=reader?<OriginalReader article={reader.article} original={reader.original} mode={reader.mode} p={p} locale={lang}
    textZoom={prefs.webTextZoom} onTextZoom={webTextZoom=>updatePrefs({webTextZoom})}
    bookmarked={savedSet.has(reader.article.id)} onBookmark={()=>void toggleSaved(reader.article.id)}
    onAiSummary={()=>void openReaderSummary()} onShare={()=>void sharePublication(reader.article)}
    onBack={()=>{cancelSummary();summarySheetRequest.current+=1;setSummarySheet(false);readerRequest.current+=1;setReader(null);}} onOpenWeb={()=>{readerRequest.current+=1;setReader(current=>current?{...current,mode:'web'}:null);}}
    onOpenPdf={()=>{readerRequest.current+=1;setReader(current=>current?.original?.kind==='pdf'?{...current,mode:'offline'}:current);}}/>
  :detail?detailScreen:null;
 const content=()=>{
  if(page==='main')return tab==='home'?homeScreen:tab==='news'?newsScreen:tab==='feed'?feedScreen:menuScreen;
  if(page==='feedSettings')return <FeedSettings prefs={prefs} p={p} onBack={goBack} onOpen={navigate}/>;
  if(page==='sourcesHome'||page==='sourcesFeed')return <SourceSettings prefs={prefs} p={p} onBack={()=>{goBack();void refresh(prefs);}} onUpdate={updatePrefs} feed={page==='sourcesFeed'}/>;
  if(page==='keywords')return <KeywordSettings prefs={prefs} p={p} onBack={goBack} onUpdate={updatePrefs}/>;
  if(page==='preferences')return <PreferenceSettings prefs={prefs} p={p} onBack={goBack} onUpdate={updatePrefs}/>;
  if(page==='ai')return <AISettings prefs={prefs} p={p} onBack={goBack} onUpdate={updatePrefs} apiKey={apiKey} onApiKey={setApiKey}
   saveSecret={async()=>{try{await saveKey(apiKey,prefs.aiProvider);Alert.alert(tr('keySaved'),tr('keySavedHelp'));}catch(e){Alert.alert(tr('saveFailed'),String(e));}}}/>;
  if(page==='search')return <>
   <TopBar title={searchScope==='news'?tr('news'):tr('search')} locale={lang} p={p} onBack={goBack}/>
   <View style={{flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:p.border,backgroundColor:p.input,borderRadius:10,marginHorizontal:20,marginBottom:12,paddingHorizontal:12}}>
    <Feather name="search" size={20} color={p.muted}/>
    <TextInput autoFocus placeholder={tr(searchScope==='news'?'newsSearchPlaceholder':'searchPlaceholder')} placeholderTextColor={p.muted} value={search} onChangeText={setSearch} returnKeyType="search" style={{flex:1,fontSize:16,color:p.text,minHeight:50,marginHorizontal:12}}/>
    {search?<IconButton name="x" p={p} label={tr('close')} size={19} onPress={()=>setSearch('')}/>:null}
   </View>
   <Text style={{fontSize:12,color:p.muted,paddingHorizontal:20,paddingVertical:12}}>{search?tr('searchCount',{count:searchItems.length}):tr(searchScope==='news'?'newsSearchHint':'searchHint')}</Text>
   {listFor(searchItems,{news:searchScope==='news',active:false})}
  </>;
  return <>
   <TopBar title={tr('aboutTitle')} locale={lang} p={p} onBack={goBack}/>
   <ScrollView contentContainerStyle={{paddingHorizontal:22,paddingBottom:50}}>
    <KeyValueLabel p={p} title={tr('aboutHeading')} description={tr('aboutDescription')}/>
    <ActionRow p={p} title={tr('sourceList')} subtitle={AGENCIES.map(x=>x.short).join(', ')} onPress={()=>Alert.alert(tr('sourceList'),tr('sourceInfo'))}/>
    <KeyValueLabel p={p} title={tr('rights')} description={tr('rightsHelp')}/>
    <KeyValueLabel p={p} title={tr('privacy')} description={tr('privacyHelp')}/>
   </ScrollView>
  </>;
 };
 if(!ready)return <SafeAreaView style={{flex:1,backgroundColor:p.background,justifyContent:'center'}}><StatusBar barStyle={p.dark?'light-content':'dark-content'}/><ActivityIndicator color={p.accent} size="large"/></SafeAreaView>;
 const showBottom=page==='main'&&!detail&&!reader;
 return <TextScaleProvider size={prefs.textSize}><SafeAreaView edges={['top','bottom']} style={{flex:1,backgroundColor:p.background}}>
  <StatusBar barStyle={p.dark?'light-content':'dark-content'}/>
  <View style={{flex:1}}>
   <View style={{flex:1}} importantForAccessibility={overlay?'no-hide-descendants':'auto'}>{content()}</View>
   {overlay?<View style={[StyleSheet.absoluteFill,{backgroundColor:p.background}]}>{overlay}</View>:null}
   {pdfJob?<PdfTextExtractor key={pdfJob.token+':'+pdfJob.original.filename} original={pdfJob.original}
    onProgress={(current,total)=>{if(pdfJob.token===summaryToken.current)setAiStatus(tr('aiPdfProgress',{current,total}));}}
    onDone={result=>{if(pdfJob.token!==summaryToken.current)return;pendingExtraction.current?.resolve(result);pendingExtraction.current=null;}}
    onError={reason=>{if(pdfJob.token!==summaryToken.current)return;pendingExtraction.current?.reject(new Error(reason));pendingExtraction.current=null;}}/>:null}
  </View>
  {showBottom?<View style={{height:54,flexDirection:'row',backgroundColor:p.background}}>
   {tabItems.map(item=><Pressable key={item.id} accessibilityRole="tab" accessibilityState={{selected:tab===item.id}}
    onPress={()=>switchTab(item.id)} style={{flex:1,justifyContent:'center',alignItems:'center',gap:4}}>
    <Feather name={item.icon} color={tab===item.id?p.accent:p.text} size={21}/>
    <Text style={{fontWeight:'700',fontSize:10,color:tab===item.id?p.accent:p.text}}>{tr(item.id)}</Text>
   </Pressable>)}
  </View>:null}
  <CustomizeSections p={p} locale={lang} visible={sheet} selected={prefs.homeOrder.filter(id=>prefs.agencies.includes(id))}
   onChange={order=>{updatePrefs({homeOrder:order,agencies:order});if(homeAgency!=='today'&&!order.includes(homeAgency))setHomeAgency('today');}}
   onClose={()=>{setSheet(false);void refresh(prefs);}}/>
  <AiSummarySheet visible={summarySheet&&!!summarySheetArticle} p={p} locale={lang}
   title={summarySheetArticle?.title||''}
   summary={summaryForId===summarySheetArticle?.id?summary:''}
   status={summaryForId===summarySheetArticle?.id?aiStatus:''}
   busy={summaryForId===summarySheetArticle?.id&&aiBusy}
   onClose={()=>{summarySheetRequest.current+=1;setSummarySheet(false);}}
   onGenerate={()=>{if(summarySheetArticle)void summaryAction(summarySheetArticle);}}
   onCancel={cancelSummary}/>
  <CustomizeNewsSections p={p} locale={lang} visible={newsSheet} selected={prefs.newsSources}
   onChange={order=>{updatePrefs({newsSources:order});}}
   onClose={()=>{setNewsSheet(false);void refreshNews(prefs);}}/>
 </SafeAreaView></TextScaleProvider>;
}
