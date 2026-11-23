import React,{useCallback,useMemo,useRef} from 'react';
import {View} from 'react-native';
import {FileMode} from 'expo-file-system';
import {WebView as NativeWebView,type WebViewMessageEvent} from 'react-native-webview';
import type {AndroidWebViewProps} from 'react-native-webview/lib/WebViewTypes';
import {offlineFile,type OfflineOriginal} from '../lib/offline-originals';
import {pdfTextHtml} from '../lib/pdf-text-html';
import {bytesToBase64} from '../lib/bytes-base64';

const WebView=NativeWebView as unknown as React.ForwardRefExoticComponent<AndroidWebViewProps&
 React.RefAttributes<{injectJavaScript:(js:string)=>void}>>;
export type PdfExtracted={text:string;totalPages:number;readPages:number;blankPages:number;partial:boolean};
export function PdfTextExtractor({original,onProgress,onDone,onError}:{
 original:OfflineOriginal;onProgress:(page:number,total:number)=>void;
 onDone:(data:PdfExtracted)=>void;onError:(reason:string)=>void;
}){
 const ref=useRef<{injectJavaScript:(js:string)=>void}|null>(null);
 const pages=useRef<string[]>([]);
 const stopped=useRef(false);
 const html=useMemo(()=>pdfTextHtml(original.size),[original.size]);
 const handle=useCallback(async(event:WebViewMessageEvent)=>{
  let message:any;
  try{message=JSON.parse(event.nativeEvent.data);}catch{return;}
  if(stopped.current)return;
  switch(message?.kind){
   case 'started':onProgress(0,Number(message.totalPages)||0);break;
   case 'progress':onProgress(Number(message.page)||0,Number(message.totalPages)||0);break;
   case 'page':
    if(Number.isInteger(message.page)&&typeof message.text==='string'&&message.text.length<=220000)
     pages.current.push('[PDF p. '+message.page+']\n'+message.text);
    break;
   case 'complete':
    stopped.current=true;
    onDone({text:pages.current.join('\n\n'),totalPages:Number(message.totalPages)||0,
     readPages:Number(message.readPages)||0,blankPages:Number(message.blankPages)||0,partial:!!message.partial});
    break;
   case 'error':stopped.current=true;onError(String(message.message||'PDF extraction failed'));break;
   case 'range':{
    const start=Number(message.start),end=Number(message.end);
    if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>original.size||end-start>32*1024*1024){
     stopped.current=true;onError('Invalid or oversized PDF range');return;
    }
    try{
     // PDFDataRangeTransport requires a single onDataRange for a requested
     // range; fragmented responses can fail with "no RangeReader instance".
     const file=offlineFile(original).open(FileMode.ReadOnly);
     let bytes:Uint8Array;
     try{file.offset=start;bytes=await file.readBytes(end-start);}finally{file.close();}
     if(bytes.length!==end-start)throw new Error('Incomplete PDF range read');
     ref.current?.injectJavaScript('window.receiveRange('+start+','+JSON.stringify(bytesToBase64(bytes))+');true;');
    }catch(e){stopped.current=true;onError(String(e));}
    break;
   }
  }
 },[original.filename,original.size,onProgress,onDone,onError]);
 return <View pointerEvents="none" style={{position:'absolute',width:3,height:3,top:0,left:0,opacity:0.02,overflow:'hidden'}}>
  <WebView ref={ref} source={{html}} javaScriptEnabled domStorageEnabled originWhitelist={['*']}
   onShouldStartLoadWithRequest={req=>/^(about:|blob:|data:)/.test(req.url)}
   onMessage={handle} onError={event=>{if(!stopped.current){stopped.current=true;onError(event.nativeEvent.description);}}}
   mixedContentMode="never" allowFileAccess={false} style={{width:3,height:3}}/>
 </View>;
}
