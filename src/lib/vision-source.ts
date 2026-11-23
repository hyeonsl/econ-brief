import {Directory,File,FileMode,Paths} from 'expo-file-system';
import type {AIProvider} from './ai';
import {safeDocumentUrl} from './document-links';
import {offlineFile,type OfflineOriginal} from './offline-originals';
import {discoverWebFigures} from './web-figures';
import type {VisionImage,VisionPdf} from './vision-ai';

const MAX_WEB_HTML_BYTES=2*1024*1024;
const MAX_IMAGE_BYTES=3*1024*1024;
const MAX_TOTAL_IMAGES_BYTES=8*1024*1024;
export const MAX_INLINE_PDF_BYTES=12*1024*1024;
export type VisualSelection={images:VisionImage[];candidates:number;omitted:number;dynamicOrSvg:number};
export function detectImageMime(head:Uint8Array):VisionImage['mimeType']|null{
 if(head.length>=3&&head[0]===255&&head[1]===216&&head[2]===255)return'image/jpeg';
 if(head.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>head[i]===v))return'image/png';
 if(head.length>=12&&String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP')return'image/webp';
 return null;
}
export async function preparePdfForVision(original:OfflineOriginal,provider:AIProvider):Promise<VisionPdf|null>{
 if(original.kind!=='pdf')return null;
 const url=safeDocumentUrl(original.sourceUrl);
 // Larger files use an HTTPS PDF reference where supported, avoiding huge JSON uploads.
 if(original.size>MAX_INLINE_PDF_BYTES){
  if(provider==='gemini'||!url||original.size>45*1024*1024)return null;
  return {sourceUrl:url};
 }
 const encoded=await offlineFile(original).base64();
 return {sourceUrl:url||'',data:encoded};
}
export async function prepareWebVisuals(pageUrl:string,signal?:AbortSignal):Promise<VisualSelection>{
 const official=safeDocumentUrl(pageUrl);
 if(!official)throw Error('Unsafe official page URL');
 const controller=new AbortController(),stop=()=>controller.abort();
 signal?.addEventListener('abort',stop,{once:true});
 const timeout=setTimeout(()=>controller.abort(),15000);
 let html='';
 try{
  const response=await fetch(official,{signal:controller.signal,headers:{Accept:'text/html,application/xhtml+xml'}});
  if(!response.ok)throw Error('HTTP '+response.status);
  const type=response.headers.get('content-type')||'';
  if(!/html/i.test(type))throw Error('Not an HTML article');
  if(Number(response.headers.get('content-length')||0)>MAX_WEB_HTML_BYTES)throw Error('HTML is too large');
  html=await response.text();
  if(html.length>MAX_WEB_HTML_BYTES)throw Error('HTML is too large');
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',stop);}
 const found=discoverWebFigures(html,official,6);
 const images:VisionImage[]=[];
 let total=0,omitted=0;
 for(const [index,figure] of found.figures.entries()){
  if(images.length>=4){omitted++;continue;}
  if(signal?.aborted)throw Error('Analysis cancelled');
  const inline=figure.url.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if(inline){
   const bytes=Math.floor(inline[2].length*3/4);
   if(bytes>MAX_IMAGE_BYTES||total+bytes>MAX_TOTAL_IMAGES_BYTES){omitted++;continue;}
   images.push({mimeType:('image/'+inline[1].toLowerCase()) as VisionImage['mimeType'],data:inline[2],caption:figure.caption});
   total+=bytes;continue;
  }
  const file=new File(Paths.cache,'econbrief-figure-'+Date.now()+'-'+index+'.img');
  const abort=new AbortController(),onAbort=()=>abort.abort();
  signal?.addEventListener('abort',onAbort,{once:true});
  const timer=setTimeout(()=>abort.abort(),18000);
  try{
   const downloaded=await File.downloadFileAsync(figure.url,file,{signal:abort.signal,
    onProgress:({bytesWritten,totalBytes})=>{
     if(bytesWritten>MAX_IMAGE_BYTES||totalBytes>MAX_IMAGE_BYTES)abort.abort();
    }});
   if(downloaded.size<=0||downloaded.size>MAX_IMAGE_BYTES||total+downloaded.size>MAX_TOTAL_IMAGES_BYTES){
    omitted++;continue;
   }
   const handle=downloaded.open(FileMode.ReadOnly);
   let head:Uint8Array;
   try{head=await handle.readBytes(16);}finally{handle.close();}
   const mime=detectImageMime(head);
   if(!mime){omitted++;continue;}
   const data=await downloaded.base64();
   images.push({mimeType:mime,data,caption:figure.caption,url:figure.url});
   total+=downloaded.size;
  }catch(e){
   if(signal?.aborted)throw Error('Analysis cancelled');
   omitted++;
  }finally{
   clearTimeout(timer);signal?.removeEventListener('abort',onAbort);
   try{if(file.exists)file.delete();}catch{}
  }
 }
 return {images,candidates:found.candidateCount,omitted:omitted+Math.max(0,found.candidateCount-found.figures.length),
  dynamicOrSvg:found.unsupportedVisuals};
}
