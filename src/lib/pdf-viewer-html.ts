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
  rotate:english?'Rotate PDF view':'PDF 화면 회전',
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
 #surface{height:calc(100vh - 40px);height:calc(100dvh - 40px);width:100%;padding:8px;overflow-x:auto;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:none}
 #page{display:none;margin:0 auto;background:#fff;box-shadow:0 1px 8px #0004;max-width:none!important;max-height:none!important;object-fit:fill}
 #status{text-align:center;padding:28px 16px;color:${dark?'#ddd':'#444'};font-size:15px;line-height:1.6}
 </style></head><body>
 <div id="tools"><button id="prev" aria-label="${labels.previous}" disabled>‹</button><span id="position">1 / –</span><button id="next" aria-label="${labels.next}" disabled>›</button><button id="minus" aria-label="${labels.zoomOut}">−</button><button id="plus" aria-label="${labels.zoomIn}">+</button><span id="zoomLevel" aria-live="polite">100%</span><button id="rotate" aria-label="${labels.rotate}" title="${labels.rotate}">⤾</button></div>
 <div id="surface"><div id="status">${labels.loading}</div><canvas id="page"></canvas></div>
 <script>${escScript(PDFJS_MAIN)}</script>
 <script>
 (function(){
 const workerCode=${worker};
 const canvas=document.getElementById('page'),status=document.getElementById('status'),indicator=document.getElementById('position'),surface=document.getElementById('surface'),zoomLabel=document.getElementById('zoomLevel');
 let documentRef=null,rangeTransport=null,current=1,zoom=1,loading=false,nextRender=0,lastRenderedPage=0,resizeTimer=null;
 let gesture=null,lastTap=0;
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
 document.getElementById('rotate').onclick=()=>emit({type:'rotate'});

 function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
 function touchPoint(t){return {x:t.clientX,y:t.clientY};}
 function touchDistance(a,b){return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);}
 function pinchStart(touches){
  const a=touchPoint(touches[0]),b=touchPoint(touches[1]);
  gesture={kind:'pinch',startDistance:Math.max(1,touchDistance(touches[0],touches[1])),
   initialZoom:zoom,baseWidth:parseFloat(canvas.style.width)||surface.clientWidth,
   baseHeight:parseFloat(canvas.style.height)||surface.clientHeight,
   x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 }
 function goPage(delta){
  if(!documentRef)return;
  const target=clamp(current+delta,1,documentRef.numPages);
  if(target!==current){current=target;renderPage();}
 }
 surface.addEventListener('touchstart',event=>{
  if(!documentRef||canvas.style.display==='none')return;
  if(event.touches.length>=2){
   event.preventDefault();pinchStart(event.touches);return;
  }
  if(event.touches.length===1){
   const pt=touchPoint(event.touches[0]);
   const maxY=Math.max(0,surface.scrollHeight-surface.clientHeight);
   gesture={kind:'pan',startX:pt.x,startY:pt.y,lastX:pt.x,lastY:pt.y,
    startedAt:Date.now(),atTop:surface.scrollTop<=2,atBottom:surface.scrollTop>=maxY-2};
  }
 },{passive:false});
 surface.addEventListener('touchmove',event=>{
  if(!gesture||!documentRef)return;
  if(event.touches.length>=2){
   event.preventDefault();
   if(gesture.kind!=='pinch')pinchStart(event.touches);
   const nextZoom=clamp(gesture.initialZoom*touchDistance(event.touches[0],event.touches[1])/gesture.startDistance,.5,4);
   const width=gesture.baseWidth*nextZoom/gesture.initialZoom;
   const height=gesture.baseHeight*nextZoom/gesture.initialZoom;
   const oldWidth=parseFloat(canvas.style.width)||width;
   const oldHeight=parseFloat(canvas.style.height)||height;
   const midpointX=(event.touches[0].clientX+event.touches[1].clientX)/2;
   const midpointY=(event.touches[0].clientY+event.touches[1].clientY)/2;
   const fx=midpointX-surface.getBoundingClientRect().left;
   const fy=midpointY-surface.getBoundingClientRect().top;
   const anchorX=(surface.scrollLeft+fx)/oldWidth;
   const anchorY=(surface.scrollTop+fy)/oldHeight;
   canvas.style.width=width+'px';canvas.style.height=height+'px';
   surface.scrollLeft=Math.max(0,anchorX*width-fx);
   surface.scrollTop=Math.max(0,anchorY*height-fy);
   gesture.nextZoom=nextZoom;zoomLabel.textContent=Math.round(nextZoom*100)+'%';
   return;
  }
  if(event.touches.length===1&&gesture.kind==='pan'){
   event.preventDefault();
   const pt=touchPoint(event.touches[0]);
   surface.scrollLeft-=pt.x-gesture.lastX;
   surface.scrollTop-=pt.y-gesture.lastY;
   gesture.lastX=pt.x;gesture.lastY=pt.y;
  }
 },{passive:false});
 surface.addEventListener('touchend',event=>{
  if(!gesture)return;
  if(gesture.kind==='pinch'){
   if(event.touches.length>=2)return;
   const nextZoom=gesture.nextZoom;
   gesture=null;
   if(nextZoom&&Math.abs(nextZoom-zoom)>.001){zoom=nextZoom;renderPage();}
   return;
  }
  if(event.touches.length)return;
  const pt=event.changedTouches.length?touchPoint(event.changedTouches[0]):{x:gesture.lastX,y:gesture.lastY};
  const dx=pt.x-gesture.startX,dy=pt.y-gesture.startY;
  const elapsed=Date.now()-gesture.startedAt;
  const wasAtTop=gesture.atTop,wasAtBottom=gesture.atBottom;
  gesture=null;
  if(Math.abs(dx)<18&&Math.abs(dy)<18&&elapsed<290){
   const now=Date.now();
   if(now-lastTap<320){
    lastTap=0;zoom=zoom>1.15?1:2;renderPage();
   }else lastTap=now;
   return;
  }
  lastTap=0;
  const pageFitsWidth=parseFloat(canvas.style.width)<=surface.clientWidth-12;
  if(pageFitsWidth&&Math.abs(dx)>75&&Math.abs(dx)>Math.abs(dy)*1.35){
   goPage(dx<0?1:-1);return;
  }
  if(Math.abs(dy)>115&&Math.abs(dy)>Math.abs(dx)*1.4){
   if(dy<0&&wasAtBottom)goPage(1);
   else if(dy>0&&wasAtTop)goPage(-1);
  }
 },{passive:false});
 surface.addEventListener('touchcancel',()=>{if(gesture&&gesture.kind==='pinch'&&gesture.nextZoom){zoom=gesture.nextZoom;renderPage();}gesture=null;},{passive:false});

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
