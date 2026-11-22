const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const base=path.resolve(__dirname,'../src');
function importSource(file,stubs={}){
 const f=path.join(base,file),m=new Module(f,module);
 m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));
 m.require=(id)=>id in stubs?stubs[id]:Module.prototype.require.call(m,id);
 const compiled=ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 m._compile(compiled,f);return m.exports;
}
const links=importSource('lib/document-links.ts',{'./sources':{cleanFeedText:(v)=>v.replace(/<[^>]+>/g,' ').trim()}});
const docs=importSource('lib/offline-originals.ts',{'expo-file-system':{},'./sources':{},'./storage':{},'./document-links':links});
const palette=importSource('ui/palette.ts');
const article={id:'bis:research:article',agency:'bis',channel:'research',title:'Paper',url:'https://www.bis.org/publ/research-note',description:'',date:'',author:''};
test('A publication with RSS PDF enclosure resolves immediately, without fetching the page',async()=>{
 const backup=global.fetch;global.fetch=()=>{throw new Error('unexpected network fetch')};
 try{assert.equal(await docs.findPublicationPdf({...article,pdfUrl:'https://www.bis.org/publ/note.pdf'}),'https://www.bis.org/publ/note.pdf');}finally{global.fetch=backup;}
});
test('A direct PDF publication URL is prioritized',async()=>{
 const backup=global.fetch;global.fetch=()=>{throw new Error('unexpected network fetch')};
 try{assert.equal(await docs.findPublicationPdf({...article,url:'https://www.bis.org/publ/direct.pdf'}),'https://www.bis.org/publ/direct.pdf');}finally{global.fetch=backup;}
});
test('Official HTML metadata automatically discovers its PDF',async()=>{
 const backup=global.fetch;global.fetch=async()=>({ok:true,status:200,headers:{get:(k)=>k==='content-type'?'text/html;charset=UTF-8':null},text:async()=>'<html><head><meta name="citation_pdf_url" content="/paper/2026.pdf"></head></html>'});
 try{assert.equal(await docs.findPublicationPdf(article),'https://www.bis.org/paper/2026.pdf');}finally{global.fetch=backup;}
});
test('An HTML-only publication does not invent a PDF',async()=>{
 const backup=global.fetch;global.fetch=async()=>({ok:true,status:200,headers:{get:(k)=>k==='content-type'?'text/html':null},text:async()=>'<html><body><h1>Article only</h1></body></html>'});
 try{assert.equal(await docs.findPublicationPdf(article),undefined);}finally{global.fetch=backup;}
});
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function luminance(hex){const values=rgb(hex).map(c=>{const s=c/255;return s<=.04045?s/12.92:Math.pow((s+.055)/1.055,2.4)});return values[0]*.2126+values[1]*.7152+values[2]*.0722;}
function contrast(a,b){const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('All eight themes use subtle low-chroma surfaces in light and dark',()=>{
 for(const tone of palette.ACCENT_OPTIONS){for(const appearance of ['light','dark']){
  const colors=palette.paletteFor(appearance,appearance==='dark',tone.id);
  for(const key of ['background','surface','panel','input']){const channels=rgb(colors[key]);assert.ok(Math.max(...channels)-Math.min(...channels)<=28,tone.id+' '+appearance+' '+key+' too saturated');}
  assert.ok(contrast(colors.text,colors.background)>=7,tone.id+' '+appearance+' text/background contrast');
  assert.ok(contrast(colors.onAccent,colors.accent)>=4.5,tone.id+' '+appearance+' button foreground contrast');
 }}
});
