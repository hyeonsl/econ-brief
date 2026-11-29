import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ActivityIndicator,BackHandler,Linking,Platform,Pressable,ScrollView,StatusBar,View} from 'react-native';
import {Text} from './scaled-text';
import {WebView as NativeWebView,type WebViewMessageEvent} from 'react-native-webview';
import type {AndroidWebViewProps} from 'react-native-webview/lib/WebViewTypes';
// The SDK 58/RN 0.88 strict type intersection for the cross-platform entrypoint
// currently reduces platform-specific WebView props to never. Use Android props.
type ReaderWebHandle={injectJavaScript:(script:string)=>void;goBack:()=>void;goForward:()=>void;reload:()=>void};
const WebView=NativeWebView as unknown as React.ForwardRefExoticComponent<AndroidWebViewProps & React.RefAttributes<ReaderWebHandle>>;
import {Feather,Ionicons} from '@expo/vector-icons';
import {AiSparklesIcon} from './app-icons';
import {FileMode} from 'expo-file-system';
import * as ScreenOrientation from 'expo-screen-orientation';
import type {Article} from '../lib/sources';
import type {OfflineOriginal} from '../lib/offline-originals';
import {offlineFile} from '../lib/offline-originals';
import {pdfViewerHtml} from '../lib/pdf-viewer-html';
import {safeDocumentUrl} from '../lib/document-links';
import {officialWebpageUrl} from '../lib/sources';
import {t,type Locale} from '../lib/i18n';
import type {Palette} from './palette';
import {TopBar} from './parts';
import {WEB_TEXT_ZOOM_DEFAULT,WEB_TEXT_ZOOM_MAX,WEB_TEXT_ZOOM_MIN,clampWebTextZoom,stepWebTextZoom,webTextZoomScript} from '../lib/web-text-zoom';

/** A− / 100% / A+ control for webpage text; the percentage resets to the default size. */
function TextZoomControl({zoom,onChange,p,locale}:{zoom:number;onChange:(next:number)=>void;p:Palette;locale:Locale}){
 const button=(label:string,a11y:string,disabled:boolean,onPress:()=>void)=><Pressable accessibilityRole="button" accessibilityLabel={a11y}
  accessibilityState={{disabled}} disabled={disabled} onPress={onPress} hitSlop={6}
  style={{minWidth:36,height:32,borderRadius:6,borderWidth:1,borderColor:p.border,alignItems:'center',justifyContent:'center',paddingHorizontal:5,opacity:disabled?0.4:1}}>
  <Text style={{fontSize:14,fontWeight:'800',color:p.text}}>{label}</Text>
 </Pressable>;
 const english=locale==='en';
 return <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
  {button(english?'A−':'가−',t(locale,'webTextSmaller'),zoom<=WEB_TEXT_ZOOM_MIN,()=>onChange(stepWebTextZoom(zoom,-1)))}
  <Pressable accessibilityRole="button" accessibilityLabel={t(locale,'webTextReset')} onPress={()=>onChange(WEB_TEXT_ZOOM_DEFAULT)} hitSlop={6}
   style={{minWidth:39,height:32,alignItems:'center',justifyContent:'center'}}>
   <Text style={{fontSize:12,fontWeight:'700',color:zoom===WEB_TEXT_ZOOM_DEFAULT?p.muted:p.accent}}>{zoom}%</Text>
  </Pressable>
  {button(english?'A+':'가+',t(locale,'webTextLarger'),zoom>=WEB_TEXT_ZOOM_MAX,()=>onChange(stepWebTextZoom(zoom,1)))}
 </View>;
}

function encodeBase64(bytes:Uint8Array):string{
 const table='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 const result:string[]=[];
 for(let i=0;i<bytes.length;i+=3){
  const a=bytes[i],b=i+1<bytes.length?bytes[i+1]:0,c=i+2<bytes.length?bytes[i+2]:0;
  result.push(table[a>>2]+table[((a&3)<<4)|(b>>4)]+(i+1<bytes.length?table[((b&15)<<2)|(c>>6)]:'=')+(i+2<bytes.length?table[c&63]:'='));
 }
 return result.join('');
}
const PDF_ORIENTATION_CYCLE=[
 ScreenOrientation.OrientationLock.PORTRAIT_UP,
 ScreenOrientation.OrientationLock.LANDSCAPE_LEFT,
 ScreenOrientation.OrientationLock.PORTRAIT_DOWN,
 ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT
] as const;
type ReaderMode='offline'|'web'|'loading';
export function OriginalReader({article,original,p,locale,mode='offline',onBack,onOpenWeb,onOpenPdf,onAiSummary,onBookmark,onShare,bookmarked,textZoom:requestedZoom,onTextZoom}:{
 article:Article;original:OfflineOriginal|null;p:Palette;locale:Locale;mode?:ReaderMode;
 onBack:()=>void;onOpenWeb:()=>void;onOpenPdf:()=>void;onAiSummary:()=>void;onBookmark:()=>void;onShare:()=>void;bookmarked:boolean;
 textZoom:number;onTextZoom:(zoom:number)=>void;
}){
 const english=locale==='en';
 const textZoom=clampWebTextZoom(requestedZoom);
 const websiteUrl=officialWebpageUrl(article);
 const pdfRef=useRef<ReaderWebHandle|null>(null);
 const webRef=useRef<ReaderWebHandle|null>(null);
 const [webHistory,setWebHistory]=useState({canGoBack:false,canGoForward:false});
 // Android scales page text natively (textZoom prop); other platforms get a CSS fallback.
 useEffect(()=>{if(Platform.OS!=='android'&&mode==='web')webRef.current?.injectJavaScript(webTextZoomScript(textZoom));},[textZoom,mode]);
 const [text,setText]=useState('');
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [pdfRotation,setPdfRotation]=useState(0);
 const orientationRequest=useRef(0);
 const pdf=mode==='offline'&&original?.kind==='pdf';
 const pdfLandscape=pdf&&pdfRotation%2===1;
 // Landscape has no header or PDF toolbar; Android Back first restores portrait.
 useEffect(()=>{
  if(!pdfLandscape)return;
  const handler=BackHandler.addEventListener('hardwareBackPress',()=>{setPdfRotation(0);return true;});
  return()=>handler.remove();
 },[pdfLandscape]);
 useEffect(()=>{
  const request=++orientationRequest.current;
  const lock=pdf?PDF_ORIENTATION_CYCLE[pdfRotation]:ScreenOrientation.OrientationLock.PORTRAIT_UP;
  void ScreenOrientation.lockAsync(lock).catch(e=>{
   if(orientationRequest.current===request)setError((locale==='en'?'Could not change PDF orientation: ':'PDF 화면 방향을 변경하지 못했습니다: ')+String(e));
  });
 },[pdf,pdfRotation,locale]);
 useEffect(()=>{if(!pdf)setPdfRotation(0);},[pdf]);
 useEffect(()=>()=>{orientationRequest.current++;void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(()=>{});},[]);
 const html=useMemo(()=>pdf&&original?pdfViewerHtml(original.size,locale,p.dark,{border:p.border,text:p.text,muted:p.muted}):'',[pdf,original?.filename,original?.size,locale,p.dark,p.border,p.text,p.muted]);
 const pdfSource=useMemo(()=>({html}),[html]);
 useEffect(()=>{
  setError('');
  if(mode==='offline'&&original?.kind==='page'){
   let active=true;setLoading(true);
   offlineFile(original).text().then(content=>{if(active)setText(content);}).catch(e=>{if(active)setError(String(e));}).finally(()=>{if(active)setLoading(false);});
   return()=>{active=false;};
  }
  setLoading(false);
 },[original?.filename,mode]);
 const handlePdfMessage=useCallback(async(event:WebViewMessageEvent)=>{
  let message:{type?:string;begin?:number;end?:number;pages?:number;message?:string};
  try{message=JSON.parse(event.nativeEvent.data);}catch{return;}
  if(message.type==='loaded')return;
  if(message.type==='rotate'){setPdfRotation(value=>(value+1)%PDF_ORIENTATION_CYCLE.length);return;}
  if(message.type==='error'){setError(String(message.message||'PDF viewer error'));return;}
  if(message.type!=='range'||!original||original.kind!=='pdf')return;
  const begin=message.begin,end=message.end;
  if(!Number.isInteger(begin)||!Number.isInteger(end)||begin!<0||end!<=begin!||end!>original.size||end!-begin!>1024*1024)return;
  try{
   const handle=offlineFile(original).open(FileMode.ReadOnly);
   let chunk:Uint8Array;
   try{handle.offset=begin!;chunk=await handle.readBytes(end!-begin!);}finally{handle.close();}
   pdfRef.current?.injectJavaScript('window.receivePdfRange('+begin+','+JSON.stringify(encodeBase64(chunk))+');true;');
  }catch(e){pdfRef.current?.injectJavaScript('window.receivePdfError('+JSON.stringify(String(e))+');true;');}
 },[original?.filename,original?.size]);
 const webAllowed=(url:string)=>url==='about:blank'||url.startsWith('https://');
 const siteLabel=useMemo(()=>{try{return new URL(websiteUrl).hostname.replace(/^www\./,'');}catch{return english?'Website':'웹사이트';}},[websiteUrl,english]);
 const utilityButton=(name:React.ComponentProps<typeof Feather>['name'],label:string,onPress:()=>void,disabled=false)=>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress}
   style={{height:32,minWidth:36,borderWidth:1,borderColor:p.border,borderRadius:6,alignItems:'center',justifyContent:'center',opacity:disabled?0.35:1}}>
   <Feather name={name} color={p.text} size={17}/>
  </Pressable>;
 return <View style={{flex:1,backgroundColor:p.background}}>
  <StatusBar hidden={pdfLandscape}/>
  {!pdfLandscape?<TopBar title={pdf?'PDF':english?'Original document':'원문 읽기'} p={p} onBack={onBack} locale={locale}
   action={<View style={{flexDirection:'row',alignItems:'center'}}>
    {/* Read Publication header order: Share, Bookmark. Reader adds AI and source switch after them. */}
    <Pressable accessibilityRole="button" accessibilityLabel={t(locale,'sharePublication')} onPress={onShare}
     style={{width:42,height:44,alignItems:'center',justifyContent:'center'}}>
     <Feather name="share-2" size={20} color={p.text}/>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={english?(bookmarked?'Remove bookmark':'Bookmark and save original'):(bookmarked?'북마크 해제':'북마크 및 원문 저장')} onPress={onBookmark}
     style={{width:42,height:44,alignItems:'center',justifyContent:'center'}}>
     <Ionicons name={bookmarked?'bookmark':'bookmark-outline'} size={21} color={bookmarked?p.accent:p.text}/>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={english?'Generate AI summary':'AI 요약 생성'} onPress={onAiSummary}
     style={{width:42,height:44,alignItems:'center',justifyContent:'center'}}>
     <AiSparklesIcon size={22} color={p.text}/>
    </Pressable>
    {mode!=='web'?<Pressable accessibilityRole="button" accessibilityLabel={english?'Open official website':'공식 웹사이트 열기'} onPress={onOpenWeb}
     style={{minWidth:48,height:44,alignItems:'center',justifyContent:'center',gap:0}}>
     <Feather name="globe" size={19} color={p.text}/><Text style={{fontSize:10,fontWeight:'800',color:p.text}}>Web</Text>
    </Pressable>:null}
    {mode==='web'&&original?.kind==='pdf'?<Pressable accessibilityRole="button"
     accessibilityLabel={english?'Return to PDF reader':'PDF 뷰어로 돌아가기'} onPress={onOpenPdf}
     style={{minWidth:48,height:44,alignItems:'center',justifyContent:'center',gap:0}}>
     <Feather name="file" size={19} color={p.text}/><Text style={{fontSize:10,fontWeight:'800',color:p.text}}>PDF</Text>
    </Pressable>:null}
   </View>}/>:null}
  {mode==='loading'?<View style={{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:22,gap:15}}>
   <ActivityIndicator size="large" color={p.accent}/>
   <Text style={{color:p.text,fontWeight:'700',fontSize:15,textAlign:'center'}}>{english?'Checking the original publication…':'공식 원문을 확인하는 중…'}</Text>
   <Text style={{color:p.muted,fontSize:12,textAlign:'center',lineHeight:20}}>{english?'PDFs open in the built-in reader; other publications open on the official webpage.':'PDF는 앱 내 문서 뷰어로, 그 외 자료는 공식 웹페이지로 엽니다.'}</Text>
  </View>:mode==='web'?<View style={{flex:1}}>
   <View style={{height:40,flexDirection:'row',alignItems:'center',paddingHorizontal:5,gap:4,backgroundColor:p.dark?'#242424':'#fff',borderBottomWidth:1,borderBottomColor:p.border}}>
    {utilityButton('chevron-left',english?'Web back':'웹 뒤로',()=>webRef.current?.goBack(),!webHistory.canGoBack)}
    <Text numberOfLines={1} style={{fontSize:12,color:p.muted,flex:1,textAlign:'center'}}>{siteLabel}</Text>
    {utilityButton('chevron-right',english?'Web forward':'웹 앞으로',()=>webRef.current?.goForward(),!webHistory.canGoForward)}
    <TextZoomControl zoom={textZoom} onChange={onTextZoom} p={p} locale={locale}/>
    {utilityButton('refresh-cw',english?'Reload webpage':'웹페이지 새로고침',()=>webRef.current?.reload())}
   </View>
   {safeDocumentUrl(websiteUrl)?<WebView ref={webRef} source={{uri:websiteUrl}} textZoom={textZoom}
    injectedJavaScript={Platform.OS==='android'?undefined:webTextZoomScript(textZoom)} originWhitelist={['https://*']} onShouldStartLoadWithRequest={request=>webAllowed(request.url)}
    onNavigationStateChange={state=>setWebHistory({canGoBack:state.canGoBack,canGoForward:state.canGoForward})}
    onError={event=>setError(event.nativeEvent.description)} onHttpError={event=>setError('HTTP '+event.nativeEvent.statusCode)}
    javaScriptEnabled={true} style={{flex:1,backgroundColor:p.background}}/>:null}
  </View>:pdf&&original?<View style={{flex:1}}>
    <WebView ref={pdfRef} source={pdfSource} javaScriptEnabled domStorageEnabled originWhitelist={['*']}
    onShouldStartLoadWithRequest={request=>request.url.startsWith('about:')||request.url.startsWith('blob:')||request.url.startsWith('data:')}
    onMessage={handlePdfMessage} onError={event=>setError(event.nativeEvent.description)}
    style={{flex:1,backgroundColor:p.background}} mixedContentMode="never" allowFileAccess={false}/>
    {pdfLandscape?<Pressable accessibilityRole="button"
     accessibilityLabel={english?'Return to portrait PDF view':'PDF 세로 보기로 복귀'}
     onPress={()=>setPdfRotation(0)} hitSlop={12}
     style={{position:'absolute',right:12,bottom:14,width:42,height:42,borderRadius:22,
      borderWidth:1,borderColor:p.border,backgroundColor:p.surface,opacity:0.9,
      alignItems:'center',justifyContent:'center',elevation:3}}>
     <Feather name="smartphone" size={21} color={p.text}/>
    </Pressable>:null}
  </View>:original?.kind==='page'?<ScrollView contentContainerStyle={{paddingHorizontal:20,paddingBottom:50}}>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,marginTop:10}}>
    <Text style={{fontWeight:'700',fontSize:14,color:p.accent,flex:1}}>{english?'Saved official page text':'저장된 공식 페이지 텍스트'}</Text>
    <TextZoomControl zoom={textZoom} onChange={onTextZoom} p={p} locale={locale}/>
   </View>
   <Text style={{fontSize:12,color:p.muted,marginTop:8,marginBottom:17,lineHeight:20}}>
    {english?'Offline text extraction; layout, images and dynamic elements of the official page are not preserved.':'오프라인 텍스트 추출본입니다. 원문 웹페이지의 디자인·이미지·동적 요소는 보존되지 않습니다.'}
   </Text>
   <Text style={{fontSize:16*textZoom/100,color:p.text,lineHeight:26*textZoom/100}} selectable>{text}</Text>
   {loading?<ActivityIndicator color={p.accent}/>:null}
  </ScrollView>:<View style={{flex:1,justifyContent:'center',padding:20}}><Text style={{color:p.muted,textAlign:'center'}}>{english?'No offline original is available.':'오프라인 원문이 없습니다.'}</Text></View>}
  {error?<View style={{padding:12,backgroundColor:p.accentFaint}}><Text style={{fontSize:12,color:p.accent}}>{error}</Text>
   <Pressable onPress={()=>Linking.openURL(websiteUrl)} style={{marginTop:7}}><Text style={{color:p.accent,fontWeight:'700'}}>{english?'Open official source externally':'외부에서 공식 원문 열기'}</Text></Pressable>
  </View>:null}
 </View>;
}
