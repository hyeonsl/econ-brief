const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(root,rel),'utf8');

test('PDF landscape mode hides native header and the embedded 40px toolbar',()=>{
 const reader=read('src/ui/original-reader.tsx');
 const viewer=read('src/lib/pdf-viewer-html.ts');
 assert.match(reader,/const pdfLandscape=pdf&&pdfRotation%2===1/);
 assert.match(reader,/<StatusBar hidden=\{pdfLandscape\}\/>/);
 assert.match(reader,/\{!pdfLandscape\?<TopBar title=\{pdf\?'PDF'/);
 assert.match(viewer,/@media \(orientation:landscape\)\{#tools\{display:none!important\}#surface\{height:100vh!important;height:100dvh!important\}\}/);
 assert.match(viewer,/#surface\{height:calc\(100vh - 40px\);height:calc\(100dvh - 40px\)/);
 assert.match(viewer,/<div id="tools">/);
});

test('PDF landscape retains an accessible portrait return affordance and consumes Android back',()=>{
 const reader=read('src/ui/original-reader.tsx');
 assert.match(reader,/if\(!pdfLandscape\)return;/);
 assert.match(reader,/BackHandler\.addEventListener\('hardwareBackPress',\(\)=>\{setPdfRotation\(0\);return true;\}\)/);
 assert.match(reader,/\{pdfLandscape\?<Pressable accessibilityRole="button"/);
 assert.match(reader,/PDF 세로 보기로 복귀/);
 assert.match(reader,/onPress=\{\(\)=>setPdfRotation\(0\)\}/);
 assert.match(reader,/<Feather name="smartphone" size=\{21\} color=\{p\.text\}/);
 assert.match(reader,/setPdfRotation\(value=>\(value\+1\)%PDF_ORIENTATION_CYCLE.length\)/);
});

test('Reader header shares Read Publication action sequence, including AI and source switch',()=>{
 const app=read('src/app/index.tsx');
 const reader=read('src/ui/original-reader.tsx');
 const detail=app.slice(app.indexOf('const detailScreen='),app.indexOf('// The reader and detail views are layered'));
 const actions=reader.slice(reader.indexOf('action={<View',reader.indexOf('return <View style={{flex:1,backgroundColor:p.background}}>')),reader.indexOf("</View>}/>:null}",reader.indexOf('return <View style={{flex:1,backgroundColor:p.background}}>')));
 const a=['onPress={onShare}','onPress={onBookmark}','onPress={onAiSummary}','onPress={onOpenWeb}'];
 let prev=-1;
 for(const token of a){const index=actions.indexOf(token);assert.ok(index>prev,token+' must preserve action order');prev=index;}
 assert.ok(actions.indexOf('onPress={onOpenPdf}')>actions.indexOf('onPress={onAiSummary}'));
 assert.ok(detail.indexOf("void sharePublication(detail)")<detail.indexOf("toggleSaved(detail.id)"));
 assert.match(reader,/<AiSparklesIcon size=\{22\} color=\{p\.text\}/);
 assert.doesNotMatch(reader,/star-four-points-outline|>AI<\/Text>/);
});

test('AI sparkles are consistent across reader, summary sheet, details and settings',()=>{
 const files=['src/ui/original-reader.tsx','src/ui/ai-summary-sheet.tsx','src/app/index.tsx','src/ui/parts.tsx'];
 for(const name of files){assert.match(read(name),/AiSparklesIcon/,name);}
 const icon=read('src/ui/app-icons.tsx');
 assert.match(icon,/name="sparkles-outline"/);
 assert.match(read('src/ui/settings.tsx'),/aiIcon/);
 assert.doesNotMatch(read('src/app/index.tsx'),/icon="cpu"|name="cpu"/);
 assert.doesNotMatch(read('src/ui/ai-summary-sheet.tsx'),/name="cpu"/);
});

test('Release version and README reflect supported behaviors and GitHub downloads',()=>{
 const config=JSON.parse(read('app.json')).expo;
 assert.equal(config.version,'0.2.0');
 assert.equal(config.android.versionCode,2);
 const readme=read('README.md');
 assert.match(readme,/https:\/\/github.com\/hyeonsl\/econ-brief\/releases/);
 assert.match(readme,/가로 모드/);
 assert.match(readme,/Android/);
 assert.match(readme,/SHA-256/);
 assert.doesNotMatch(readme,/version.*0\.1\.0/);
});
