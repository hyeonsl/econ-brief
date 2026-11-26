const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const ts=require('typescript');
const root=path.join(__dirname,'..');
const read=(name)=>fs.readFileSync(path.join(root,name),'utf8');
function loadTypeScript(file){
 const name=path.join(root,file);
 const m=new Module(name,module);
 m.filename=name;m.paths=Module._nodeModulePaths(path.dirname(name));
 m._compile(ts.transpileModule(read(file),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText,name);
 return m.exports;
}
test('Publication category filters have exactly 5px more top padding with equal inset increase',()=>{
 const parts=read('src/ui/parts.tsx');
 const padding=Number(parts.match(/paddingTop:(\d+),paddingBottom:4,alignItems:'center'/)?.[1]);
 const inset=Number(parts.match(/FILTER_OVERLAY_HEIGHT=(\d+);/)?.[1]);
 assert.equal(padding,13);
 assert.equal(inset,51);
 assert.ok(parts.includes("marginRight:8,borderWidth:1"));
});
test('New installations use Ocean Blue theme but saved user preferences remain merged',()=>{
 const storage=read('src/lib/storage.ts');
 const palette=loadTypeScript('src/ui/palette.ts');
 assert.match(storage,/appearance:'dark',accentTone:'ocean'/);
 assert.match(storage,/return \{\.\.\.DEFAULT_PREFS,\.\.\.rest,/);
 assert.ok(palette.ACCENT_OPTIONS.some(item=>item.id==='ocean'));
 const initial=palette.paletteFor('dark',false);
 const chosen=palette.paletteFor('dark',false,'ocean');
 assert.deepEqual(initial,chosen);
 assert.equal(chosen.background,'#171B20');
 assert.equal(palette.paletteFor('light',false,'ocean').background,'#FAFBFC');
 const app=JSON.parse(read('app.json'));
 const splash=app.expo.plugins.find(item=>Array.isArray(item)&&item[0]==='expo-splash-screen')[1];
 assert.equal(splash.backgroundColor,'#FAFBFC');
 assert.equal(splash.dark.backgroundColor,'#171B20');
});
test('OriginalReader no longer shows an abstract or Read Publication shortcut in web or PDF header',()=>{
 const native=read('src/ui/original-reader.tsx');
 assert.doesNotMatch(native,/onOpenAbstract|Read abstract and AI summary|초록 및 AI 요약 보기/);
 assert.match(native,/onBack=\{onBack\}/);
 assert.match(native,/onPress=\{onOpenWeb\}/);
 assert.match(native,/onPress=\{onOpenPdf\}/);
 assert.match(native,/onPress=\{onBookmark\}/);
});
test('Opening original from publication details preserves detail underneath loading, PDF and web reader',()=>{
 const main=read('src/app/index.tsx');
 const start=main.indexOf('const openPublication=async');
 const end=main.indexOf('const openOriginal=',start);
 assert.ok(start>=0&&end>start);
 const opener=main.slice(start,end);
 assert.doesNotMatch(opener,/setDetail\(null\)/);
 assert.match(opener,/setReader\(\{article:a,original:null,mode:'loading'\}\)/);
 assert.match(opener,/setReader\(\{article:a,original:cached,mode:'offline'\}\)/);
 assert.match(opener,/setReader\(\{article:a,original:cached,mode:'web'\}\)/);
 assert.match(main,/const overlay=reader\?<OriginalReader/);
 assert.match(main,/:detail\?detailScreen:null/);
});
test('Back button and Android hardware back both close reader first then detail, without clearing saved list position',()=>{
 const main=read('src/app/index.tsx');
 const start=main.indexOf('const goBack=()=>');
 const end=main.indexOf('useEffect(',start);
 assert.ok(start>=0&&end>start);
 const back=main.slice(start,end);
 assert.match(back,/if\(reader\)\{cancelSummary\(\);summarySheetRequest\.current\+=1;setSummarySheet\(false\);readerRequest\.current\+=1;setReader\(null\);return;\}/);
 assert.match(back,/if\(detail\)\{cancelSummary\(\);setDetail\(null\);return;\}/);
 assert.match(main,/onBack=\{\(\)=>\{cancelSummary\(\);summarySheetRequest\.current\+=1;setSummarySheet\(false\);readerRequest\.current\+=1;setReader\(null\);\}\}/);
 assert.match(main,/if\(reader\|\|detail\|\|page!=='main'\|\|tab!=='home'\)\{goBack\(\);return true;\}/);
 assert.match(main,/View style=\{\[StyleSheet\.absoluteFill,\{backgroundColor:p\.background\}\]\}/);
 assert.doesNotMatch(main,/onOpenAbstract/);
});
