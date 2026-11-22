import {PDFJS_MAIN,PDFJS_WORKER} from './pdf-generated';
import type {Locale} from './i18n';
const escScript=(s:string)=>s.replace(/<\/script/gi,'<\\/script');
export function pdfViewerHtml(size:number,locale:Locale,dark:boolean):string{
 const english=locale==='en';
 const labels={
  loading:english?'Loading saved PDF…':'저장된 PDF를 읽는 중…',
  page:english?'Page':'페이지',
  previous:english?'Previous':'이전',
  next:english?'Next':'다음',
  zoomIn:english?'Zoom in':'확대',
  zoomOut:english?'Zoom out':'축소',
  error:english?'Unable to display saved PDF.':'저장된 PDF를 표시할 수 없습니다.'
 };
 const worker=escScript(JSON.stringify(PDFJS_WORKER));
 return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5,user-scalable=yes">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob: data:; worker-src blob:; img-src blob: data:; style-src 'unsafe-inline'">
 <style>
 *{box-sizing:border-box}html,body{margin:0;padding:0;min-height:100%;background:${dark?'#131313':'#e8e8e8'};color:${dark?'white':'#181818'};font-family:system-ui,-apple-system,Arial,sans-serif}
 #tools{position:sticky;top:0;z-index:3;background:${dark?'#242424':'#fff'};height:52px;display:flex;align-items:center;justify-content:space-between;padding:0 8px;gap:6px;box-shadow:0 2px 4px #0003}
 button{border:1px solid ${dark?'#666':'#ccc'};border-radius:7px;background:transparent;color:inherit;font-size:15px;font-weight:600;min-width:40px;min-height:38px;padding:6px 10px}
 button:disabled{opacity:.35}#position{font-size:13px;white-space:nowrap;flex:1;text-align:center}
 #surface{min-height:calc(100vh - 52px);padding:14px 10px;text-align:center;overflow:auto}
 #page{display:none;margin:0 auto;background:#fff;box-shadow:0 1px 12px #0004;max-width:100%}
 #status{text-align:center;padding:28px 16px;color:${dark?'#ddd':'#444'};font-size:15px;line-height:1.6}
 </style></head><body>
 <div id="tools"><button id="prev" aria-label="${labels.previous}" disabled>‹</button><span id="position">1 / –</span><button id="next" aria-label="${labels.next}" disabled>›</button><button id="minus" aria-label="${labels.zoomOut}">−</button><button id="plus" aria-label="${labels.zoomIn}">+</button></div>
 <div id="surface"><div id="status">${labels.loading}</div><canvas id="page"></canvas></div>
 <script>${escScript(PDFJS_MAIN)}</script>
 <script>
 (function(){
 const workerCode=${worker};
 const canvas=document.getElementById('page'),status=document.getElementById('status'),indicator=document.getElementById('position');
 let documentRef=null,rangeTransport=null,current=1,zoom=1,loading=false,nextRender=0;
 function emit(o){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(o));}
 function fail(error){status.style.display='block';status.textContent=${JSON.stringify(labels.error)}+' '+String(error&&error.message||error).slice(0,200);emit({type:'error',message:String(error&&error.message||error)});}
 window.receivePdfRange=function(begin,b64){
  if(!rangeTransport)return;
  try{const raw=atob(b64),data=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);rangeTransport.onDataRange(begin,data);}
  catch(e){fail(e);}
 };
 window.receivePdfError=function(message){fail(message);};
 function updateNav(){indicator.textContent=current+' / '+(documentRef?documentRef.numPages:'–');document.getElementById('prev').disabled=loading||current===1;document.getElementById('next').disabled=loading||!documentRef||current===documentRef.numPages;}
 async function renderPage(){
  if(!documentRef)return;
  if(loading){nextRender=current;return;}
  loading=true;updateNav();status.textContent=${JSON.stringify(labels.loading)};status.style.display='block';
  try{
   const page=await documentRef.getPage(current);
   const base=page.getViewport({scale:1});
   const scale=(Math.max(240,window.innerWidth-26)/base.width)*zoom;
   const viewport=page.getViewport({scale});
   const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(12000000/(viewport.width*viewport.height)));
   canvas.width=Math.round(viewport.width*ratio);canvas.height=Math.round(viewport.height*ratio);
   canvas.style.width=viewport.width+'px';canvas.style.height=viewport.height+'px';
   const ctx=canvas.getContext('2d',{alpha:false});
   await page.render({canvasContext:ctx,viewport,transform:ratio!==1?[ratio,0,0,ratio,0,0]:null}).promise;
   canvas.style.display='block';status.style.display='none';window.scrollTo({top:0,behavior:'instant'});
  }catch(e){fail(e);}
  finally{loading=false;updateNav();if(nextRender){current=nextRender;nextRender=0;renderPage();}}
 }
 document.getElementById('prev').onclick=()=>{if(current>1){current--;renderPage();}};
 document.getElementById('next').onclick=()=>{if(documentRef&&current<documentRef.numPages){current++;renderPage();}};
 document.getElementById('plus').onclick=()=>{zoom=Math.min(zoom*1.3,3);renderPage();};
 document.getElementById('minus').onclick=()=>{zoom=Math.max(zoom/1.3,.5);renderPage();};
 (async()=>{
  try{
   const url=URL.createObjectURL(new Blob([workerCode],{type:'text/javascript'}));
   pdfjsLib.GlobalWorkerOptions.workerSrc=url;
   rangeTransport=new pdfjsLib.PDFDataRangeTransport(${Number(size)||0},null,false);
   rangeTransport.requestDataRange=(begin,end)=>emit({type:'range',begin,end});
   const task=pdfjsLib.getDocument({range:rangeTransport,rangeChunkSize:65536,disableAutoFetch:true,disableStream:true,isEvalSupported:false,useSystemFonts:true});
   rangeTransport.transportReady();
   documentRef=await task.promise;
   emit({type:'loaded',pages:documentRef.numPages});
   renderPage();
  }catch(e){fail(e);}
 })();
 })();
 </script></body></html>`;
}
