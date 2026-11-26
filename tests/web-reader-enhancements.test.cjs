const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),Module=require('node:module'),ts=require('typescript');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
function load(file,overrides={}){
 const full=path.join(root,file);
 const js=ts.transpileModule(read(file),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
 const mod=new Module(full,module);mod.filename=full;mod.paths=Module._nodeModulePaths(path.dirname(full));
 const orig=mod.require.bind(mod);
 mod.require=name=>overrides[name]||orig(name);
 mod._compile(js,full);return mod.exports;
}
const policy=load('src/lib/web-reader-policy.ts');
const generated=load('src/lib/web-reader-bootstrap.generated.ts');
const script=load('src/lib/web-reader-script.ts',{'./web-reader-policy':policy,'./web-reader-bootstrap.generated':generated});
const settings={webAdBlockEnabled:true,webAdBlockExceptions:[],webPinchZoomEnabled:true,webImageZoomEnabled:true,webChartZoomEnabled:true};
test('Default preferences and existing preference migration enable all four web reader features',()=>{
 const data=read('src/lib/storage.ts');
 for(const name of ['webAdBlockEnabled','webPinchZoomEnabled','webImageZoomEnabled','webChartZoomEnabled']){
  assert.match(data,new RegExp(name+':true'));
  assert.match(data,new RegExp(name+':rest\\.'+name+'!==false'));
 }
 assert.match(data,/webAdBlockExceptions:\[\]/);
 assert.match(data,/webAdBlockExceptions:Array\.isArray/);
});
test('Publisher exceptions are case-insensitive host keys and do not accidentally match arbitrary domains',()=>{
 assert.equal(policy.validSiteHostname('https://www.ecb.europa.eu/docs'),'www.ecb.europa.eu');
 assert.equal(policy.validSiteHostname('javascript:alert(1)'),'');
 assert.equal(policy.validSiteHostname('https://username:password@www.bbc.com/article'),'');
 assert.equal(policy.adResourceHost('https://g.doubleclick.net/pagead/id'),true);
 assert.equal(policy.adResourceHost('https://googleads.g.doubleclick.net/pagead/id'),true);
 assert.equal(policy.adResourceHost('https://notdoubleclick.net/path'),false);
 assert.equal(policy.adResourceHost('https://www.theguardian.com/business'),false);
 assert.equal(policy.webReaderOptions(settings,'https://bbc.com/business').blockAds,true);
 assert.equal(policy.webReaderOptions({...settings,webAdBlockExceptions:['bbc.com']},'https://bbc.com/business').blockAds,false);
 assert.equal(policy.webReaderOptions({...settings,webAdBlockEnabled:false},'https://bbc.com/business').blockAds,false);
 assert.equal(policy.webReaderOptions(settings,'file:///local').blockAds,false);
});
function elem(tag,box){
 const children=[],attrs={},listeners={};
 const self={tagName:tag.toUpperCase(),style:{},children,attrs,listeners,
  appendChild(child){children.push(child);child.parent=this;return child;},
  append(...values){for(const value of values)this.appendChild(value);},
  setAttribute(k,v){attrs[k]=String(v);},getAttribute(k){return attrs[k]||null;},
  remove(){this.removed=true;if(this.parent){const i=this.parent.children.indexOf(this);if(i>=0)this.parent.children.splice(i,1);}},
  addEventListener(k,f){(listeners[k]??=[]).push(f);},
  removeEventListener(k,f){const a=listeners[k]||[];const i=a.indexOf(f);if(i>=0)a.splice(i,1);},
  getBoundingClientRect(){return box||{width:390,height:720,left:0,top:0,right:390,bottom:720};},
  cloneNode(){return elem(tag,box);},
  closest(){return null;},textContent:'',id:''
 };
 return self;
}
function browser(options){
 const head=elem('head'),body=elem('body'),rootEl=elem('html'),events={};
 const frame=elem('iframe');frame.setAttribute('src','https://g.doubleclick.net/pagead/ads');
 const validFrame=elem('iframe');validFrame.setAttribute('src','https://www.ecb.europa.eu/iframe');
 const doc={head,body,documentElement:rootEl,baseURI:'https://www.ecb.europa.eu/reports',readyState:'complete',
  createElement:tag=>elem(tag),querySelector(sel){return sel==='meta[name="viewport"]'?head.children.find(x=>x.tagName==='META')||null:null;},
  querySelectorAll(sel){return sel==='iframe[src]'?[frame,validFrame]:[];},
  addEventListener(k,f){(events[k]??=[]).push(f);},
  removeEventListener(k,f){const a=events[k]||[];const i=a.indexOf(f);if(i>=0)a.splice(i,1);}
 };
 const win={fetch:input=>Promise.resolve({url:input}),XMLHttpRequest:function(){},addEventListener(){},removeEventListener(){},setTimeout};
 win.XMLHttpRequest.prototype.open=function(method,url){this.url=url;};
 const context={window:win,document:doc,URL,Math,Promise,Date,setTimeout,MutationObserver:class{observe(){}},console};
 const injected=script.webReaderInjectedScript(options);
 assert.doesNotThrow(()=>new vm.Script(injected));
 vm.runInNewContext(injected,context,{timeout:1200});
 return {doc,win,frame,validFrame,events};
}
test('Injected adblock hides verified ad slots, removes known iframe ads, blocks fetch/XHR to ad hosts',async()=>{
 const b=browser({blockAds:true,pinchZoom:true,imageZoom:true,chartZoom:true});
 const styles=b.doc.head.children.find(c=>c.id==='econbrief-ad-styles');
 assert.ok(styles&&styles.textContent.includes('ins.adsbygoogle'));
 assert.equal(b.frame.removed,true);
 assert.notEqual(b.validFrame.removed,true);
 await assert.rejects(b.win.fetch('https://securepubads.g.doubleclick.net/ad'),/Blocked advertisement/);
 const good=await b.win.fetch('https://www.ecb.europa.eu/report');assert.equal(good.url,'https://www.ecb.europa.eu/report');
 assert.throws(()=>new b.win.XMLHttpRequest().open('GET','https://adsrvr.org/banner'),/Blocked/);
 b.win.__econbriefReader.configure({blockAds:false,pinchZoom:true,imageZoom:true,chartZoom:true});
 assert.equal(styles.removed,true);
 assert.equal((await b.win.fetch('https://g.doubleclick.net/ad')).url,'https://g.doubleclick.net/ad');
});
test('When ads are disabled, no hiding or subresource request blocking occurs',async()=>{
 const b=browser({blockAds:false,pinchZoom:false,imageZoom:false,chartZoom:false});
 assert.equal(b.doc.head.children.some(c=>c.id==='econbrief-ad-styles'),false);
 assert.equal(b.frame.removed,undefined);
 assert.equal((await b.win.fetch('https://g.doubleclick.net/ad')).url,'https://g.doubleclick.net/ad');
});
test('Enabling webpage pinch zoom adjusts restrictive viewport settings',()=>{
 const b=browser({blockAds:false,pinchZoom:true,imageZoom:false,chartZoom:false});
 const viewport=b.doc.head.children.find(x=>x.tagName==='META');
 assert.ok(viewport);
 assert.match(viewport.getAttribute('content'),/user-scalable=yes/);
 assert.match(viewport.getAttribute('content'),/maximum-scale=6/);
});
function click(b,target){
 const evt={target,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},stopPropagation(){},stopImmediatePropagation(){}};
 for(const fn of b.events.click||[])fn(evt);
 return evt;
}
test('Full-screen image viewer opens from article image, zooms, then closes',()=>{
 const b=browser({blockAds:false,pinchZoom:true,imageZoom:true,chartZoom:true});
 const img=elem('img',{width:360,height:220,left:10,top:100,right:370,bottom:320});
 img.currentSrc='https://www.ecb.europa.eu/figures/chart.png';img.naturalWidth=1600;img.naturalHeight=1000;
 img.closest=selector=>selector==='img,svg,canvas'?img:null;
 assert.equal(click(b,img).defaultPrevented,true);
 const overlay=b.doc.body.children.find(n=>n.id==='econbrief-media-preview');
 assert.ok(overlay,'Media viewer overlay must be added');
 assert.equal(overlay.attrs['role'],'dialog');
 const toolbar=overlay.children[0],stage=overlay.children[1];
 assert.equal(stage.children[0].tagName,'IMG');
 assert.equal(stage.children[0].src,img.currentSrc);
 const plus=toolbar.children[3];
 plus.listeners.click[0]({preventDefault(){},stopPropagation(){}});
 const reset=toolbar.children[2];
 assert.equal(reset.children[0].textContent,'150%');
 reset.listeners.click[0]({preventDefault(){},stopPropagation(){}});
 assert.equal(reset.children[0].textContent,'100%');
 toolbar.children[4].listeners.click[0]({preventDefault(){},stopPropagation(){}});
 assert.equal(overlay.removed,true);
});
test('Inline SVG and Canvas charts open in the same viewer, but are optional',()=>{
 const b=browser({blockAds:false,pinchZoom:true,imageZoom:true,chartZoom:true});
 const svg=elem('svg',{width:350,height:240,left:0,top:0,right:350,bottom:240});
 svg.viewBox={baseVal:{width:800,height:480}};
 svg.closest=selector=>selector==='img,svg,canvas'?svg:null;
 click(b,svg);
 let overlay=b.doc.body.children.find(n=>n.id==='econbrief-media-preview');
 assert.ok(overlay);assert.equal(overlay.children[1].children[0].tagName,'SVG');
 overlay.children[0].children[4].listeners.click[0]({preventDefault(){},stopPropagation(){}});
 const canvas=elem('canvas',{width:350,height:240,left:0,top:0,right:350,bottom:240});
 canvas.width=800;canvas.height=500;canvas.closest=selector=>selector==='img,svg,canvas'?canvas:null;
 let drawn=0;
 b.doc.createElement=tag=>{const node=elem(tag);if(tag==='canvas')node.getContext=()=>({drawImage(){drawn++;}});return node;};
 click(b,canvas);overlay=b.doc.body.children.find(n=>n.id==='econbrief-media-preview');
 assert.ok(overlay);assert.equal(overlay.children[1].children[0].tagName,'CANVAS');assert.equal(drawn,1);
 const c=browser({blockAds:false,pinchZoom:true,imageZoom:true,chartZoom:false});
 const chart=elem('svg',{width:350,height:240,left:0,top:0,right:350,bottom:240});
 chart.closest=selector=>selector==='img,svg,canvas'?chart:null;
 assert.equal(click(c,chart).defaultPrevented,false);
});
test('WebView settings are connected to stored preferences and WebView native pinch zoom',()=>{
 const reader=read('src/ui/original-reader.tsx');
 const app=read('src/app/index.tsx'),settingsSrc=read('src/ui/settings.tsx');
 assert.match(reader,/setBuiltInZoomControls=\{webSettings.webPinchZoomEnabled\}/);
 assert.match(reader,/setDisplayZoomControls=\{false\}/);
 assert.match(reader,/injectedJavaScriptBeforeContentLoaded=\{initialReader\}/);
 assert.match(reader,/injectedJavaScript=\{initialReader\}/);
 assert.match(reader,/onLoadEnd=\{/);
 assert.match(reader,/webReaderOptions\(webSettings,currentWebUrl\)/);
 assert.match(reader,/onToggleSiteAdBlock\(webHost\)/);
 assert.match(app,/webSettings=\{prefs\}/);
 for(const key of ['webAdBlockEnabled','webPinchZoomEnabled','webImageZoomEnabled','webChartZoomEnabled']){
  assert.match(settingsSrc,new RegExp(key));
 }
});

test('Publisher gallery buttons with a large article image use EconBrief preview',()=>{
 const b=browser({blockAds:true,pinchZoom:true,imageZoom:true,chartZoom:true});
 const img=elem('img',{width:500,height:260,left:0,top:200,right:500,bottom:460});
 img.src='https://www.theguardian.com/photo.jpg';img.naturalWidth=1600;img.naturalHeight=1000;
 const button=elem('button');
 img.closest=selector=>{
  if(selector==='img,svg,canvas')return img;
  if(selector==='button,[role="button"]')return button;
  return null;
 };
 assert.equal(click(b,img).defaultPrevented,true);
 assert.ok(b.doc.body.children.find(n=>n.id==='econbrief-media-preview'));
});
test('Injected WebView has the onMessage bridge required for Android script execution',()=>{
 assert.match(read('src/ui/original-reader.tsx'),/onMessage=\{event=>\{if\(event\.nativeEvent\.data==='econbrief-reader-ready'\)/);
});

test('Release WebView payload is a precompiled static string, not a Hermes Function.toString call',()=>{
 const source=read('src/lib/web-reader-script.ts');
 assert.ok(generated.WEB_READER_BOOTSTRAP.startsWith('function installReader('));
 assert.ok(generated.WEB_READER_BOOTSTRAP.includes('econbrief-media-preview'));
 assert.ok(generated.WEB_READER_BOOTSTRAP.length>10000);
 assert.doesNotMatch(source,/installReader\.toString\(\)/);
 assert.match(source,/WEB_READER_BOOTSTRAP/);
 const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const original=vm.runInNewContext(compiled+'\ninstallReader.toString()', {exports:{},require:()=>({})},{timeout:2000});
 assert.equal(generated.WEB_READER_BOOTSTRAP,original,'Static payload must be regenerated if the reader source changes');
});
