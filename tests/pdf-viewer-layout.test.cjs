const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),vm=require('node:vm');
const root=path.join(__dirname,'..');
function loadViewer(){
 const file=path.join(root,'src/lib/pdf-viewer-html.ts');
 const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
 mod.require=id=>id==='./pdf-generated'?{PDFJS_MAIN:'',PDFJS_WORKER:'// worker'}:Module.prototype.require.call(mod,id);
 mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,file);
 return mod.exports.pdfViewerHtml;
}
const viewer=loadViewer();
function mockViewer(viewWidth=400,viewHeight=700){
 const html=viewer(4096,'ko',false);
 const js=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
 const elements={};const touchListeners={};const messages=[];
 for(const id of ['page','status','position','zoomLevel','prev','next','plus','minus','rotate','surface']){
  elements[id]={id,style:{display:id==='page'?'none':'block'},disabled:false,scrollLeft:0,scrollTop:0,clientWidth:viewWidth,clientHeight:viewHeight,textContent:'',onclick:null,addEventListener:(event,fn)=>{touchListeners[event]=fn;}};
 }
 const page=elements.page;
 const surface=elements.surface;
 surface.getBoundingClientRect=()=>({left:0,top:0,right:viewWidth,width:viewWidth});
 Object.defineProperty(surface,'scrollWidth',{get:()=>Math.max(viewWidth,parseFloat(page.style.width||'0')+16)});
 Object.defineProperty(surface,'scrollHeight',{get:()=>Math.max(viewHeight,parseFloat(page.style.height||'0')+16)});
 let renderCount=0;
 page.getContext=()=>({});
 const viewportScale=({scale})=>({width:600*scale,height:900*scale});
 const pdfPage={getViewport:viewportScale,render:()=>{renderCount++;return {promise:Promise.resolve()}}};
 const pdfjsLib={
  GlobalWorkerOptions:{},
  PDFDataRangeTransport:class{transportReady(){}},
  getDocument:()=>({promise:Promise.resolve({numPages:5,getPage:async()=>pdfPage})})
 };
 const listeners={};
 const ctx={console,window:{innerWidth:viewWidth,devicePixelRatio:2,
  ReactNativeWebView:{postMessage:payload=>messages.push(JSON.parse(payload))},addEventListener:(event,fn)=>{listeners[event]=fn}},
  document:{getElementById:id=>elements[id]},pdfjsLib,clearTimeout,setTimeout,
  URL:{createObjectURL:()=> 'blob:mock'},Blob,Math,Uint8Array,JSON,atob,Error,Number,parseFloat};
 vm.runInNewContext(js,ctx,{timeout:1000});
 return {elements,listeners,touchListeners,messages,getRenderCount:()=>renderCount,html};
}
async function flush(){await new Promise(resolve=>setTimeout(resolve,20));}
test('Compact PDF tools do not overlay content or consume extra native metadata row',()=>{
 const html=viewer(1000,'en',false);
 assert.match(html,/#tools\{[^}]*height:40px/);
 assert.match(html,/#surface\{[^}]*height:calc\(100dvh - 40px\)/);
 assert.match(html,/#page\{[^}]*max-width:none!important/);
 const native=fs.readFileSync(path.join(root,'src/ui/original-reader.tsx'),'utf8');
 assert.ok(!native.includes("pages>0?<Text"));
});
test('PDF zoom uses full canvas width and unchanged width-to-height ratio beyond screen',async()=>{
 const mock=mockViewer();
 await flush();
 const {page,surface,plus,minus}= {page:mock.elements.page,surface:mock.elements.surface,plus:mock.elements.plus,minus:mock.elements.minus};
 const width1=parseFloat(page.style.width),height1=parseFloat(page.style.height);
 assert.equal(width1,384);
 assert.ok(Math.abs(width1/height1-2/3)<.00001);
 assert.equal(page.style.display,'block');
 assert.equal(surface.clientWidth,400);
 plus.onclick();await flush();
 const width2=parseFloat(page.style.width),height2=parseFloat(page.style.height);
 assert.ok(width2>surface.clientWidth, 'Zoomed page must be allowed wider than screen');
 assert.ok(Math.abs(width2/height2-2/3)<.00001,'No vertical stretching');
 assert.ok(Math.abs(width2/width1-1.3)<.00001);
 assert.ok(surface.scrollLeft>0,'Horizontal pan position tracks zoom');
 assert.equal(mock.elements.zoomLevel.textContent,'130%');
 minus.onclick();await flush();
 assert.ok(Math.abs(parseFloat(page.style.width)-width1)<.00001);
});
test('PDF resize after rotation preserves zoom and refits page without resetting it',async()=>{
 const mock=mockViewer();
 await flush();
 mock.elements.plus.onclick();await flush();
 mock.elements.surface.clientWidth=800;
 mock.elements.surface.clientHeight=330;
 mock.listeners.resize();
 await new Promise(resolve=>setTimeout(resolve,220));
 const width=parseFloat(mock.elements.page.style.width),height=parseFloat(mock.elements.page.style.height);
 assert.ok(Math.abs(width-784*1.3)<.0001);
 assert.ok(Math.abs(width/height-2/3)<.00001);
 assert.equal(mock.elements.zoomLevel.textContent,'130%');
});
test('PDF only manual landscape button restores portrait on exit; app starts portrait',()=>{
 const native=fs.readFileSync(path.join(root,'src/ui/original-reader.tsx'),'utf8');
 const app=fs.readFileSync(path.join(root,'src/app/index.tsx'),'utf8');
 const config=JSON.parse(fs.readFileSync(path.join(root,'app.json'),'utf8'));
 assert.equal(config.expo.orientation,'default');
 assert.match(native,/const lock=pdf\?PDF_ORIENTATION_CYCLE\[pdfRotation\]:ScreenOrientation\.OrientationLock\.PORTRAIT_UP/);
 assert.match(native,/ScreenOrientation\.OrientationLock\.PORTRAIT_DOWN/);
 assert.match(native,/ScreenOrientation\.OrientationLock\.LANDSCAPE_RIGHT/);
 assert.match(native,/setPdfRotation\(value=>\(value\+1\)%PDF_ORIENTATION_CYCLE\.length\)/);
 assert.match(native,/useEffect\(\(\)=>\(\)=>\{orientationRequest\.current\+\+;void ScreenOrientation\.lockAsync\(ScreenOrientation\.OrientationLock\.PORTRAIT_UP\)/);
 assert.match(native,/message.type==='rotate'/);
 assert.doesNotMatch(native,/pdf\?<Pressable accessibilityRole="button"/);
 assert.match(app,/ScreenOrientation\.OrientationLock\.PORTRAIT_UP/);
});

function simulateTouch(mock,event,touches,changedTouches=touches){
 const handler=mock.touchListeners[event];
 assert.equal(typeof handler,'function','Missing '+event+' gesture listener');
 handler({touches:touches.map(([x,y])=>({clientX:x,clientY:y})),changedTouches:changedTouches.map(([x,y])=>({clientX:x,clientY:y})),preventDefault(){}});
}
test('PDF swipe switches pages; drag pans enlarged pages',async()=>{
 const mock=mockViewer();await flush();
 simulateTouch(mock,'touchstart',[[290,300]]);
 simulateTouch(mock,'touchmove',[[90,305]]);
 simulateTouch(mock,'touchend',[],[[90,305]]);
 await flush();
 assert.equal(mock.elements.position.textContent,'2 / 5');
 mock.elements.plus.onclick();await flush();
 const originalScroll=mock.elements.surface.scrollLeft;
 simulateTouch(mock,'touchstart',[[290,250]]);
 simulateTouch(mock,'touchmove',[[190,250]]);
 simulateTouch(mock,'touchend',[],[[190,250]]);
 await flush();
 assert.ok(mock.elements.surface.scrollLeft>originalScroll);
 assert.equal(mock.elements.position.textContent,'2 / 5');
});
test('PDF two-finger pinch updates zoom and preserves aspect ratio',async()=>{
 const mock=mockViewer();await flush();
 simulateTouch(mock,'touchstart',[[120,270],[220,270]]);
 simulateTouch(mock,'touchmove',[[90,270],[260,270]]);
 assert.equal(mock.elements.zoomLevel.textContent,'170%');
 simulateTouch(mock,'touchend',[],[[90,270],[260,270]]);
 await flush();
 const width=parseFloat(mock.elements.page.style.width),height=parseFloat(mock.elements.page.style.height);
 assert.ok(Math.abs(width/height-2/3)<.00001);
 assert.ok(Math.abs(width-384*1.7)<.001);
 assert.equal(mock.elements.position.textContent,'1 / 5');
});
test('PDF double tap alternates between 200% and fit width',async()=>{
 const mock=mockViewer();await flush();
 for(let i=0;i<2;i++){simulateTouch(mock,'touchstart',[[180,320]]);simulateTouch(mock,'touchend',[],[[180,320]]);}
 await flush();
 assert.equal(mock.elements.zoomLevel.textContent,'200%');
 for(let i=0;i<2;i++){simulateTouch(mock,'touchstart',[[180,320]]);simulateTouch(mock,'touchend',[],[[180,320]]);}
 await flush();
 assert.equal(mock.elements.zoomLevel.textContent,'100%');
});
test('Rotate is next to PDF zoom; website can return directly to cached PDF',async()=>{
 const mock=mockViewer();await flush();
 assert.ok(mock.html.indexOf('id="rotate"')>mock.html.indexOf('id="zoomLevel"'));
 mock.elements.rotate.onclick();
 assert.ok(mock.messages.some(message=>message.type==='rotate'));
 const reader=fs.readFileSync(path.join(root,'src/ui/original-reader.tsx'),'utf8');
 const main=fs.readFileSync(path.join(root,'src/app/index.tsx'),'utf8');
 assert.match(reader,/mode==='web'&&original\?\.kind==='pdf'/);
 assert.match(reader,/onOpenPdf/);
 assert.match(main,/onOpenPdf=\{\(\)=>\{readerRequest\.current\+=1;setReader\(current=>current\?\.original\?\.kind==='pdf'/);
});

test('Quick swipe changes PDF page even while zoomed, preserving regular drag panning',async()=>{
 const mock=mockViewer();await flush();
 mock.elements.plus.onclick();await flush();
 simulateTouch(mock,'touchstart',[[330,320]]);
 simulateTouch(mock,'touchmove',[[145,322]]);
 simulateTouch(mock,'touchend',[],[[145,322]]);
 await flush();
 assert.equal(mock.elements.position.textContent,'2 / 5');
 assert.equal(mock.elements.zoomLevel.textContent,'130%');
});
test('E-book edge taps navigate at 100% and when enlarged',async()=>{
 const mock=mockViewer();await flush();
 simulateTouch(mock,'touchstart',[[391,350]]);
 simulateTouch(mock,'touchend',[],[[391,350]]);
 await flush();
 assert.equal(mock.elements.position.textContent,'2 / 5');
 mock.elements.plus.onclick();await flush();
 simulateTouch(mock,'touchstart',[[7,350]]);
 simulateTouch(mock,'touchend',[],[[7,350]]);
 await flush();
 assert.equal(mock.elements.position.textContent,'1 / 5');
 assert.equal(mock.elements.zoomLevel.textContent,'130%');
});

test('PDF toolbar shares WebView dimensions, button borders and centered zoom percentage',()=>{
 const html=viewer(4096,'en',false,{border:'#DAE3EB',text:'#24292D',muted:'#69747A'});
 const toolbar=html.match(/<div id="tools">([\s\S]*?)<\/div>/)?.[1];
 assert.ok(toolbar,'Toolbar must exist');
 const ids=['prev','position','next','minus','zoomLevel','plus','rotate'];
 let last=-1;
 for(const id of ids){
  const index=toolbar.indexOf('id="'+id+'"');
  assert.ok(index>last,'PDF control order: '+id);
  last=index;
 }
 assert.match(html,/#tools\{[^}]*height:40px/);
 assert.match(html,/border-bottom:1px solid #DAE3EB/);
 assert.match(html,/button\{[^}]*border:1px solid #DAE3EB/);
 assert.match(html,/button\{[^}]*border-radius:6px/);
 assert.match(html,/button\{[^}]*font-size:14px/);
 assert.match(html,/button\{[^}]*height:32px/);
 assert.match(html,/#zoomLevel\{[^}]*font-size:12px/);
 assert.match(toolbar,/id="zoomLevel"[^>]*aria-label="Reset PDF zoom to 100%"/);
 assert.match(toolbar,/id="prev"[^>]*><svg/);
 assert.match(toolbar,/id="next"[^>]*><svg/);
 assert.match(toolbar,/id="rotate"[^>]*><svg/);
});
test('PDF percentage resets zoom to 100% just like WebView text percentage',async()=>{
 const mock=mockViewer();await flush();
 mock.elements.plus.onclick();await flush();
 assert.equal(mock.elements.zoomLevel.textContent,'130%');
 mock.elements.zoomLevel.onclick();await flush();
 assert.equal(mock.elements.zoomLevel.textContent,'100%');
 assert.equal(mock.elements.page.style.width,'384px');
});
