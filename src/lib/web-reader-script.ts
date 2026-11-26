import {AD_RESOURCE_HOSTS,AD_CSS_SELECTORS,type WebReaderOptions} from './web-reader-policy';
import {WEB_READER_BOOTSTRAP} from './web-reader-bootstrap.generated';

/**
 * Standalone script executed in a publisher's WebView document.
 * No external script, proxy, account or server required.
 * Same-origin DOM media is previewed in-place so browser cookies and image URLs remain intact.
 */
function installReader(options:WebReaderOptions,adHosts:readonly string[],adSelectors:readonly string[]){
 const w=window as any;
 const doc=document;
 if(w.__econbriefReader){
  w.__econbriefReader.configure(options);
  return;
 }
 let config={...options};
 const matchAd=(input:unknown)=>{
  if(!config.blockAds)return false;
  try{
   const url=new URL(String(input),doc.baseURI);
   const host=url.hostname.toLowerCase();
   return adHosts.some(domain=>host===domain||host.endsWith('.'+domain));
  }catch{return false;}
 };
 let adStyle:HTMLStyleElement|null=null;
 function enablePinchZoom(){
  if(!config.pinchZoom||!doc.head)return;
  let viewport=doc.querySelector('meta[name="viewport"]');
  if(!viewport){
   viewport=doc.createElement('meta');
   viewport.setAttribute('name','viewport');
   doc.head.appendChild(viewport);
  }
  const raw=viewport.getAttribute('content')||'width=device-width, initial-scale=1';
  const parts=raw.split(',').map(x=>x.trim()).filter(x=>x&&!/^user-scalable\s*=|^maximum-scale\s*=/i.test(x));
  parts.push('maximum-scale=6','user-scalable=yes');
  viewport.setAttribute('content',parts.join(', '));
 }
 function updateAdStyles(){
  if(!doc.documentElement)return;
  if(!config.blockAds){
   adStyle?.remove();adStyle=null;
   return;
  }
  if(!adStyle){
   adStyle=doc.createElement('style');
   adStyle.id='econbrief-ad-styles';
   adStyle.textContent=adSelectors.map(s=>s+'{display:none!important;visibility:hidden!important;max-height:0!important}').join('\n');
   (doc.head||doc.documentElement).appendChild(adStyle);
  }
  // This handles late dynamically inserted third-party advertising iframes.
  const frames=doc.querySelectorAll('iframe[src]');
  for(let i=0;i<frames.length&&i<500;i++){
   const frame=frames[i];
   if(matchAd(frame.getAttribute('src')))frame.remove();
  }
 }
 // Intercept ad-network fetch/XHR calls initiated by the current document.
 // Android WebView may still request scripts and third-party iframe resources:
 // this is a best-effort on-page blocker, not a native network firewall.
 if(typeof w.fetch==='function'){
  const originalFetch=w.fetch;
  w.fetch=function(input:any,init:any){
   const url=typeof input==='string'?input:input?.url;
   if(matchAd(url))return Promise.reject(new Error('Blocked advertisement request'));
   return originalFetch.apply(this,arguments);
  };
 }
 if(w.XMLHttpRequest&&w.XMLHttpRequest.prototype){
  const originalOpen=w.XMLHttpRequest.prototype.open;
  w.XMLHttpRequest.prototype.open=function(method:any,url:any){
   if(matchAd(url))throw new Error('Blocked advertisement request');
   return originalOpen.apply(this,arguments);
  };
 }
 let dialog:HTMLElement|null=null;
 let onEscape:((event:KeyboardEvent)=>void)|null=null;
 function openMedia(target:Element,kind:'image'|'svg'|'canvas'){
  if(dialog)return;
  const rect=target.getBoundingClientRect();
  if(rect.width<90||rect.height<65)return;
  let content:HTMLElement|SVGElement;
  let width=rect.width,height=rect.height;
  if(kind==='image'){
   const source=target as HTMLImageElement;
   const uri=source.currentSrc||source.src||source.getAttribute('data-src')||'';
   if(!uri)return;
   const copy=doc.createElement('img');
   copy.src=uri;
   copy.alt=source.alt||'';
   copy.style.objectFit='contain';
   width=source.naturalWidth||rect.width;
   height=source.naturalHeight||rect.height;
   content=copy;
  }else if(kind==='svg'){
   const source=target as SVGSVGElement;
   width=source.viewBox?.baseVal?.width||rect.width;
   height=source.viewBox?.baseVal?.height||rect.height;
   content=source.cloneNode(true) as SVGElement;
   (content as SVGElement).setAttribute('width',String(width));
   (content as SVGElement).setAttribute('height',String(height));
  }else{
   const source=target as HTMLCanvasElement;
   const copy=doc.createElement('canvas');
   width=source.width||rect.width;
   height=source.height||rect.height;
   copy.width=Math.max(1,Math.round(width));copy.height=Math.max(1,Math.round(height));
   try{copy.getContext('2d')?.drawImage(source,0,0,copy.width,copy.height);}
   catch{return;}
   content=copy;
  }
  width=Math.max(1,Math.min(20000,width));
  height=Math.max(1,Math.min(20000,height));
  const overlay=doc.createElement('div');
  overlay.id='econbrief-media-preview';
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-modal','true');
  overlay.setAttribute('aria-label',kind==='image'?'Image viewer':'Chart viewer');
  overlay.style.cssText='position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;z-index:2147483647!important;display:flex!important;flex-direction:column!important;background:rgba(9,14,21,.97)!important;color:#fff!important;touch-action:none!important;margin:0!important;padding:0!important;box-sizing:border-box!important';
  const header=doc.createElement('div');
  header.style.cssText='height:48px!important;flex-shrink:0!important;display:flex!important;align-items:center!important;gap:12px!important;padding:0 12px!important;box-sizing:border-box!important;background:#171e28!important;z-index:2!important;font:600 13px system-ui,sans-serif!important';
  const title=doc.createElement('span');
  title.textContent=kind==='image'?'Image':kind==='svg'?'SVG / Chart':'Canvas / Chart';
  title.style.cssText='flex:1!important;min-width:0!important;overflow:hidden!important;white-space:nowrap!important';
  const zoomText=doc.createElement('span');
  zoomText.textContent='100%';
  zoomText.style.cssText='min-width:40px!important;text-align:center!important;font:600 12px system-ui,sans-serif!important;color:#fff!important;display:inline-block!important;visibility:visible!important';
  const button=(label:string,text:string,fn:()=>void)=>{
   const el=doc.createElement('button');
   el.type='button';el.textContent=text;el.setAttribute('aria-label',label);
   el.style.cssText='width:36px!important;height:34px!important;border:1px solid #627088!important;border-radius:6px!important;background:transparent!important;color:#fff!important;font:700 20px system-ui!important;margin:0!important;padding:0!important';
   el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn();});
   return el;
  };
  const stage=doc.createElement('div');
  stage.style.cssText='position:relative!important;flex:1!important;min-height:0!important;overflow:hidden!important;touch-action:none!important;user-select:none!important';
  content.style.position='absolute';
  content.style.left='50%';content.style.top='50%';
  content.style.width=width+'px';content.style.height=height+'px';
  content.style.maxWidth='none';content.style.maxHeight='none';
  content.style.pointerEvents='none';
  content.style.transformOrigin='center center';
  stage.appendChild(content);
  let scale=1,panX=0,panY=0;
  let fit=1;
  const refreshFit=()=>{
   const box=stage.getBoundingClientRect();
   fit=Math.min((box.width-20)/width,(box.height-20)/height);
   if(!Number.isFinite(fit)||fit<=0)fit=1;
   draw();
  };
  function draw(){
   const box=stage.getBoundingClientRect();
   const displayW=width*fit*scale,displayH=height*fit*scale;
   panX=Math.max(-Math.max(0,(displayW-box.width)/2)-30,Math.min(Math.max(0,(displayW-box.width)/2)+30,panX));
   panY=Math.max(-Math.max(0,(displayH-box.height)/2)-30,Math.min(Math.max(0,(displayH-box.height)/2)+30,panY));
   content.style.transform='translate(-50%,-50%) translate('+panX+'px,'+panY+'px) scale('+(fit*scale)+')';
   zoomText.textContent=Math.round(scale*100)+'%';
  }
  const setScale=(next:number)=>{
   scale=Math.min(8,Math.max(1,next));
   if(scale===1){panX=0;panY=0;}
   draw();
  };
  const previousRootOverflow=doc.documentElement.style.overflow;
  const previousBodyOverflow=doc.body?.style.overflow;
  const close=()=>{
   overlay.remove();dialog=null;
   doc.documentElement.style.overflow=previousRootOverflow;
   if(doc.body)doc.body.style.overflow=previousBodyOverflow||'';
   if(onEscape)doc.removeEventListener('keydown',onEscape);
   w.removeEventListener('resize',refreshFit);
   onEscape=null;
  };
  const minus=button('Zoom out','−',()=>setScale(scale/1.5));
  const plus=button('Zoom in','+',()=>setScale(scale*1.5));
  const reset=doc.createElement('button');
  reset.type='button';reset.setAttribute('aria-label','Reset zoom');reset.appendChild(zoomText);
  reset.style.cssText='border:0!important;background:transparent!important;color:#fff!important;padding:0!important;min-width:43px!important;height:34px!important';
  reset.addEventListener('click',()=>setScale(1));
  header.append(title,minus,reset,plus,button('Close image or chart','×',close));
  overlay.append(header,stage);
  const holder=doc.body||doc.documentElement;
  holder.appendChild(overlay);dialog=overlay;
  doc.documentElement.style.overflow='hidden';
  if(doc.body)doc.body.style.overflow='hidden';
  onEscape=(e:KeyboardEvent)=>{if(e.key==='Escape')close();};
  doc.addEventListener('keydown',onEscape);
  w.addEventListener('resize',refreshFit);
  refreshFit();
  type TouchLike={clientX:number;clientY:number};
  let gesture:{count:number;x:number;y:number;distance:number;zoom:number;panX:number;panY:number}|null=null;
  const dist=(a:TouchLike,b:TouchLike)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  stage.addEventListener('touchstart',e=>{
   e.preventDefault();e.stopPropagation();
   const a=e.touches[0],b=e.touches[1];
   if(!a)return;
   gesture={count:e.touches.length,x:a.clientX,y:a.clientY,distance:b?dist(a,b):0,zoom:scale,panX,panY};
  },{passive:false});
  stage.addEventListener('touchmove',e=>{
   if(!gesture||!e.touches.length)return;
   e.preventDefault();e.stopPropagation();
   const a=e.touches[0],b=e.touches[1];
   if(b){
    if(gesture.count!==2){gesture={count:2,x:a.clientX,y:a.clientY,distance:dist(a,b),zoom:scale,panX,panY};}
    scale=Math.min(8,Math.max(1,gesture.zoom*dist(a,b)/Math.max(1,gesture.distance)));
    const cx=(a.clientX+b.clientX)/2,cy=(a.clientY+b.clientY)/2;
    panX=gesture.panX+(cx-gesture.x);panY=gesture.panY+(cy-gesture.y);
   }else{
    if(gesture.count!==1){gesture={count:1,x:a.clientX,y:a.clientY,distance:0,zoom:scale,panX,panY};}
    panX=gesture.panX+(a.clientX-gesture.x);panY=gesture.panY+(a.clientY-gesture.y);
   }
   draw();
  },{passive:false});
  stage.addEventListener('touchend',e=>{if(!e.touches.length)gesture=null;},{passive:false});
  let lastTap=0;
  stage.addEventListener('click',e=>{
   e.preventDefault();e.stopPropagation();
   const now=Date.now();
   if(now-lastTap<330)setScale(scale>1.2?1:2.5);
   lastTap=now;
  });
  overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
 }
 function mediaClick(event:MouseEvent){
  if(dialog||event.defaultPrevented)return;
  const target=event.target as Element;
  if(!target?.closest||target.closest('#econbrief-media-preview'))return;
  // News outlets often wrap the hero image in a clickable button/picture/figure.
  // Prefer the image rather than triggering the publisher's separate gallery.
  const direct=target.closest('img,svg,canvas');
  const wrapper=target.closest('picture,figure,button,[role="button"],a');
  const media=direct||wrapper?.querySelector('img,svg,canvas');
  if(!media)return;
  const kind=media.tagName.toLowerCase()==='img'?'image':media.tagName.toLowerCase()==='svg'?'svg':'canvas';
  if(kind==='image'&&!config.imageZoom)return;
  if(kind!=='image'&&!config.chartZoom)return;
  if(media.closest('nav,header,[aria-hidden="true"]'))return;
  if(kind!=='image'&&media.closest('button,[role="button"]'))return;
  const bounds=media.getBoundingClientRect();
  if(bounds.width<140||bounds.height<90)return;
  event.preventDefault();
  event.stopPropagation();event.stopImmediatePropagation();
  openMedia(media,kind);
 }
 doc.addEventListener('click',mediaClick,true);
 let pending=0;
 function installDom(){
  enablePinchZoom();
  updateAdStyles();
  if(typeof MutationObserver==='undefined')return;
  const observer=new MutationObserver(()=>{
   if(!config.blockAds||pending)return;
   pending=w.setTimeout(()=>{pending=0;updateAdStyles();},250);
  });
  observer.observe(doc.documentElement,{subtree:true,childList:true});
 }
 if(doc.documentElement){
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',installDom,{once:true});
  else installDom();
 }
 w.__econbriefReader={configure(next:WebReaderOptions){config={...next};updateAdStyles();},openMedia};
 // Positive ready acknowledgement for Android injection diagnostics and site controls.
 try{w.ReactNativeWebView?.postMessage('econbrief-reader-ready');}catch{}
}
export function webReaderInjectedScript(options:WebReaderOptions):string{
 // The function is serialized instead of interpolating user-controlled page content into JS.
 return '('+WEB_READER_BOOTSTRAP+')('+JSON.stringify(options)+','+
  JSON.stringify(AD_RESOURCE_HOSTS)+','+JSON.stringify(AD_CSS_SELECTORS)+');true;';
}
