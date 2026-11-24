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
 #tools{position:relative;z-index:3;background:${dark?'#242424':'#fff'};height:40px;display:flex;align-items:center;justify-content:space-between;padding:0 5px;gap:3px;box-shadow:0 1px 3px #0002}
 button{border:1px solid ${dark?'#666':'#ccc'};border-radius:6px;background:transparent;color:inherit;font-size:16px;font-weight:600;min-width:36px;height:32px;padding:2px 8px;touch-action:manipulation}
 button:disabled{opacity:.35}#position{font-size:12px;white-space:nowrap;flex:1;text-align:center}#zoomLevel{min-width:39px;font-size:11px;text-align:center;white-space:nowrap;color:${dark?'#ddd':'#555'}}
 #surface{height:calc(100vh - 40px);height:calc(100dvh - 40px);width:100%;padding:8px;overflow-x:auto;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y}
 #page{display:none;margin:0 auto;background:#fff;box-shadow:0 1px 8px #0004;max-width:none!important;max-height:none!important;object-fit:fill}
 #status{text-align:center;padding:28px 16px;color:${dark?'#ddd':'#444'};font-size:15px;line-height:1.6}
 </style></head><body>
 <div id="tools"><button id="prev" aria-label="${labels.previous}" disabled>‹</button><span id="position">1 / –</span><button id="next" aria-label="${labels.next}" disabled>›</button><button id="minus" aria-label="${labels.zoomOut}">−</button><button id="plus" aria-label="${labels.zoomIn}">+</button><span id="zoomLevel" aria-live="polite">100%</span></div>
 <div id="surface"><div id="status">${labels.loading}</div><canvas id="page"></canvas></div>
 <script>${escScript(PDFJS_MAIN)}</script>
 <script>
 (function(){
 const workerCode=${worker};
 const canvas=document.getElementById('page'),status=document.getElementById('status'),indicator=document.getElementById('position'),surface=document.getElementById('surface'),zoomLabel=document.getElementById('zoomLevel');
 let documentRef=null,rangeTransport=null,current=1,zoom=1,loading=false,nextRender=0,lastRenderedPage=0,resizeTimer=null;
 function emit(o){window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(o));}
 function fail(error){status.style.display='block';status.textContent=${JSON.stringify(labels.error)}+' '+String(error&&error.message||error).slice(0,200);emit({type:'error',message:String(error&&error.message||error)});}
 window.receivePdfRange=function(begin,b64){
  if(!rangeTransport)return;
  try{const raw=atob(b64),data=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);rangeTransport.onDataRange(begin,data);}
  catch(e){fail(e);}
 };
 window.receivePdfError=function(message){fail(message);};
 function updateNav(){indicator.textContent=current+' / '+(documentRef?documentRef.numPages:'–');zoomLabel.textContent=Math.round(zoom*100)+'%';document.getElementById('prev').disabled=loading||current===1;document.getElementById('next').disabled=loading||!documentRef||current===documentRef.numPages;}
 async function renderPage(){
  if(!documentRef)return;
  if(loading){nextRender=current;return;}
  loading=true;updateNav();status.textContent=${JSON.stringify(labels.loading)};status.style.display='block';
  try{
   const page=await documentRef.getPage(current);
   const base=page.getViewport({scale:1});
   // Keep PDF aspect ratio at every zoom. The scroll container, NOT the canvas,
   // must handle pages wider than the phone screen.
   const fitWidth=Math.max(1,surface.clientWidth-16);
   const viewport=page.getViewport({scale:fitWidth/base.width*zoom});
   const samePage=lastRenderedPage===current&&canvas.style.display==='block';
   const oldWidth=parseFloat(canvas.style.width)||fitWidth;
   const oldHeight=parseFloat(canvas.style.height)||surface.clientHeight;
   const focusX=(surface.scrollLeft+surface.clientWidth/2)/oldWidth;
   const focusY=(surface.scrollTop+surface.clientHeight/2)/oldHeight;
   // Bound raster memory without changing the CSS dimensions or page geometry.
   const pixels=Math.max(1,viewport.width*viewport.height);
   const ratio=Math.max(.1,Math.min(window.devicePixelRatio||1,2,Math.sqrt(12000000/pixels)));
   canvas.width=Math.max(1,Math.round(viewport.width*ratio));
   canvas.height=Math.max(1,Math.round(viewport.height*ratio));
   canvas.style.width=viewport.width+'px';
   canvas.style.height=viewport.height+'px';
   const ctx=canvas.getContext('2d',{alpha:false});
   await page.render({canvasContext:ctx,viewport,transform:ratio!==1?[ratio,0,0,ratio,0,0]:null}).promise;
   canvas.style.display='block';status.style.display='none';
   lastRenderedPage=current;
   if(samePage){
    surface.scrollLeft=Math.max(0,focusX*viewport.width-surface.clientWidth/2);
    surface.scrollTop=Math.max(0,focusY*viewport.height-surface.clientHeight/2);
   }else{surface.scrollLeft=0;surface.scrollTop=0;}
  }catch(e){fail(e);}
  finally{loading=false;updateNav();if(nextRender){current=nextRender;nextRender=0;renderPage();}}
 }
 document.getElementById('prev').onclick=()=>{if(current>1){current--;renderPage();}};
 document.getElementById('next').onclick=()=>{if(documentRef&&current<documentRef.numPages){current++;renderPage();}};
 document.getElementById('plus').onclick=()=>{zoom=Math.min(zoom*1.3,3);renderPage();};
 document.getElementById('minus').onclick=()=>{zoom=Math.max(zoom/1.3,.5);renderPage();};
 // Native PDF-only orientation toggle resizes the WebView; re-fit without resetting zoom.
 window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{if(documentRef)renderPage();},160);
 });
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
