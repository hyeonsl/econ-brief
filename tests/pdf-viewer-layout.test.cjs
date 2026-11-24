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
 const elements={};
 for(const id of ['page','status','position','zoomLevel','prev','next','plus','minus','surface']){
  elements[id]={id,style:{display:id==='page'?'none':'block'},disabled:false,scrollLeft:0,scrollTop:0,clientWidth:viewWidth,clientHeight:viewHeight,textContent:'',onclick:null};
 }
 const page=elements.page;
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
  ReactNativeWebView:{postMessage:()=>{}},addEventListener:(event,fn)=>{listeners[event]=fn}},
  document:{getElementById:id=>elements[id]},pdfjsLib,clearTimeout,setTimeout,
  URL:{createObjectURL:()=> 'blob:mock'},Blob,Math,Uint8Array,JSON,atob,Error,Number,parseFloat};
 vm.runInNewContext(js,ctx,{timeout:1000});
 return {elements,listeners,getRenderCount:()=>renderCount,html};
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
 assert.match(native,/pdf&&pdfLandscape\?ScreenOrientation\.OrientationLock\.LANDSCAPE_LEFT:ScreenOrientation\.OrientationLock\.PORTRAIT_UP/);
 assert.match(native,/useEffect\(\(\)=>\(\)=>\{orientationRequest\.current\+\+;void ScreenOrientation\.lockAsync\(ScreenOrientation\.OrientationLock\.PORTRAIT_UP\)/);
 assert.match(native,/\{pdf\?<Pressable accessibilityRole="button"/);
 assert.match(app,/ScreenOrientation\.OrientationLock\.PORTRAIT_UP/);
});
