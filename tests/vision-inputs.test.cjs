const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function load(file,stubs={}){
 const filename=path.resolve(__dirname,'../src/lib',file+'.ts');
 const source=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));
 m.require=id=>id in stubs?stubs[id]:Module.prototype.require.call(m,id);
 m._compile(source,filename);return m.exports;
}
const ai=load('vision-ai',{'./ai':{apiError:(v,s)=>v?.error?.message||'HTTP '+s}});
const web=load('web-figures',{'./sources':{cleanFeedText:v=>v.replace(/<[^>]+>/g,' ').trim()},
 './document-links':{safeDocumentUrl:(v,b)=>{const u=new URL(v,b);return u.protocol==='https:'&&!/localhost|127\.0\.0\.1|\.internal/.test(u.hostname)?u.href:undefined;}}});
const b64='dGVzdA==';
const input={prompt:'Analyze charts and policy significance',
 pdf:{sourceUrl:'https://www.bis.org/publ/study.pdf',data:b64},
 images:[{mimeType:'image/png',data:b64,caption:'Figure 2 Inflation rate'}]};
for(const provider of ['openai','anthropic','gemini']){
 test(provider+' sends real PDF and figure bytes in native multimodal content parts',()=>{
  const request=ai.buildVisionRequest(provider,'test-key','model-test','You are a research economist',input);
  assert.match(request.url,/api\.openai|api\.anthropic|generativelanguage/);
  const body=JSON.parse(request.body);
  if(provider==='openai'){
   assert.ok(request.url.endsWith('/responses'));
   const parts=body.input[1].content;
   assert.ok(parts.some(p=>p.type==='input_file'&&p.file_data==='data:application/pdf;base64,'+b64));
   assert.ok(parts.some(p=>p.type==='input_image'&&p.image_url==='data:image/png;base64,'+b64));
  }else if(provider==='anthropic'){
   const parts=body.messages[0].content;
   assert.ok(parts.some(p=>p.type==='document'&&p.source.data===b64));
   assert.ok(parts.some(p=>p.type==='image'&&p.source.media_type==='image/png'));
  }else{
   const parts=body.contents[0].parts;
   assert.ok(parts.some(p=>p.inlineData?.mimeType==='application/pdf'&&p.inlineData.data===b64));
   assert.ok(parts.some(p=>p.inlineData?.mimeType==='image/png'&&p.inlineData.data===b64));
  }
 });
}
test('Large public PDFs use URL for OpenAI/Claude but not Gemini',()=>{
 const pdf={sourceUrl:'https://www.bis.org/publ/volume.pdf'};
 assert.equal(JSON.parse(ai.buildVisionRequest('openai','key','model','sys',{prompt:'abc',pdf}).body).input[1].content[1].file_url,pdf.sourceUrl);
 assert.equal(JSON.parse(ai.buildVisionRequest('anthropic','key','model','sys',{prompt:'abc',pdf}).body).messages[0].content[0].source.type,'url');
 assert.throws(()=>ai.buildVisionRequest('gemini','key','model','sys',{prompt:'abc',pdf}),/inline PDF/);
});
test('Responses API parser reads output message content',()=>{
 assert.equal(ai.visionResponse('openai',{output:[{content:[{type:'output_text',text:'Evidence from charts'}]}]}),'Evidence from charts');
 assert.equal(ai.visionResponse('anthropic',{content:[{type:'text',text:'Claude summary'}]}),'Claude summary');
 assert.equal(ai.visionResponse('gemini',{candidates:[{content:{parts:[{text:'Gemini summary'}]}}]}),'Gemini summary');
});
test('Web figures prioritize meaningful economic charts and ignore icons and unsafe URLs',()=>{
 const html='<html><main><img src="/assets/logo.png" width="55" height="30">'+
 '<figure><img src="/charts/cpi.png" width="780" height="490" alt="CPI indexed 2020"><figcaption>Figure 3. Annual inflation changes</figcaption></figure>'+
 '<img src="https://localhost/local.png" width="900">'+
 '<figure><img src="https://www.imf.org/figures/debt.webp" width="640" alt="Government debt path"/></figure>'+
 '<svg><text>Dynamic line chart</text></svg><canvas></canvas></main></html>';
 const result=web.discoverWebFigures(html,'https://www.imf.org/research/study');
 assert.equal(result.figures.length,2);
 assert.match(result.figures[0].caption,/Figure 3/);
 assert.ok(result.unsupportedVisuals>=2);
});
test('Image magic detection rejects HTML errors masquerading as JPGs',()=>{
 const vision=load('vision-source',{'expo-file-system':{},'./document-links':{},'./offline-originals':{},'./web-figures':{}});
 assert.equal(vision.detectImageMime(Uint8Array.from([255,216,255,225])),'image/jpeg');
 assert.equal(vision.detectImageMime(Uint8Array.from([137,80,78,71,13,10,26,10])),'image/png');
 assert.equal(vision.detectImageMime(Uint8Array.from(Buffer.from('RIFF0000WEBP'))),'image/webp');
 assert.equal(vision.detectImageMime(Uint8Array.from(Buffer.from('<html>'))),null);
});

test('Actual webpage HTML graph image is downloaded, signature-checked and embedded for AI',async()=>{
 const png=Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
 class FakeFile{
  constructor(_root,name){this.name=name;this.exists=true;this.size=png.length;}
  open(){return{readBytes:async()=>png,close(){}};}
  async base64(){return Buffer.from(png).toString('base64');}
  delete(){this.exists=false;}
  static async downloadFileAsync(url,file,{onProgress}){
   assert.equal(url,'https://www.bis.org/charts/growth.png');
   onProgress({bytesWritten:png.length,totalBytes:png.length});
   return file;
  }
 }
 const source=load('vision-source',{
  'expo-file-system':{File:FakeFile,FileMode:{ReadOnly:'read'},Paths:{cache:'/cache'}},
  './document-links':{safeDocumentUrl:(url,base)=>new URL(url,base).href},
  './offline-originals':{offlineFile:()=>({base64:async()=>Buffer.from('PDF').toString('base64')})},
  './web-figures':web
 });
 const oldFetch=global.fetch;
 global.fetch=async()=>({ok:true,headers:{get:(n)=>n==='content-type'?'text/html':null},text:async()=>
  '<article><figure><img src="/charts/growth.png" width="700" height="500" alt="Growth chart">'+
  '<figcaption>Figure 4 GDP expansion</figcaption></figure></article>'});
 try{
  const r=await source.prepareWebVisuals('https://www.bis.org/article');
  assert.equal(r.images.length,1);
  assert.equal(r.images[0].mimeType,'image/png');
  assert.match(r.images[0].caption,/Figure 4/);
  assert.equal(r.images[0].data,Buffer.from(png).toString('base64'));
  assert.equal(r.omitted,0);
 }finally{global.fetch=oldFetch;}
});
test('PDF vision respects inline memory threshold and accepts secure URL fallback',async()=>{
 const source=load('vision-source',{
  'expo-file-system':{},
  './document-links':{safeDocumentUrl:url=>url.startsWith('https://')?url:undefined},
  './offline-originals':{offlineFile:()=>({base64:async()=>'UERG'})},
  './web-figures':{}
 });
 const pdf={kind:'pdf',size:1000,sourceUrl:'https://www.bis.org/publ/doc.pdf'};
 const inline=await source.preparePdfForVision(pdf,'gemini');
 assert.equal(inline.data,'UERG');
 const large={...pdf,size:18*1024*1024};
 assert.equal(await source.preparePdfForVision(large,'gemini'),null);
 const remote=await source.preparePdfForVision(large,'anthropic');
 assert.equal(remote.sourceUrl,large.sourceUrl);
 assert.equal(remote.data,undefined);
});
