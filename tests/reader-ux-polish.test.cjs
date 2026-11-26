const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Top bar collapses in sync with scroll distance, not a delayed threshold animation',()=>{
 const app=read('src/app/index.tsx');
 assert.match(app,/headerHiddenPx=useRef\(0\)/);
 assert.match(app,/headerHiddenPx\.current\+delta/);
 assert.match(app,/headerMotion\.setValue\(1-headerHiddenPx\.current\/TITLE_BAR_HEIGHT\)/);
 assert.doesNotMatch(app,/Animated\.timing\(headerMotion/);
 assert.doesNotMatch(app,/scrollTravel/);
});
test('Home and News search icons share exactly the same header horizontal inset',()=>{
 const app=read('src/app/index.tsx'),parts=read('src/ui/parts.tsx');
 assert.match(app,/justifyContent:'space-between',paddingHorizontal:16,height:TITLE_BAR_HEIGHT/);
 assert.match(parts,/height:TITLE_BAR_HEIGHT,paddingHorizontal:16,flexDirection:'row'/);
});
test('News articles always open original WebView even with abstract-first preference',()=>{
 const app=read('src/app/index.tsx');
 assert.match(app,/isNewsArticle\(a\)\|\|prefs\.readingMode==='original'\?openPublication\(a\):openDetail\(a\)/);
 assert.match(app,/if\(isNewsArticle\(a\)\)\{/);
});
test('Home, News and Feed publication filters use compact inset and first-row padding',()=>{
 const parts=read('src/ui/parts.tsx'),list=read('src/ui/article-list.tsx'),row=read('src/ui/article-row.tsx'),app=read('src/app/index.tsx');
 assert.match(parts,/FILTER_OVERLAY_HEIGHT=46/);
 assert.match(parts,/contentContainerStyle=\{\{paddingHorizontal:16,paddingTop:8,paddingBottom:4/);
 assert.match(row,/compactTop\?8:featured\?23:19/);
 assert.match(list,/compactTop=\{topInset>0&&index===0\}/);
 assert.equal((app.match(/FILTER_OVERLAY_HEIGHT/g)||[]).length>=4,true);
});
test('Web reader toolbar matches 40px PDF tool strip and provides browser navigation',()=>{
 const native=read('src/ui/original-reader.tsx');
 const html=read('src/lib/pdf-viewer-html.ts');
 assert.match(html,/#tools\{.*height:40px/);
 assert.match(native,/height:40,flexDirection:'row',alignItems:'center'/);
 assert.match(native,/onNavigationStateChange=\{state=>\{setWebHistory/);
 for(const method of ['goBack','goForward','reload'])assert.match(native,new RegExp("webRef\\.current\\?\\."+method+"\\(\\)"));
 assert.match(native,/<TextZoomControl zoom=\{textZoom\}/);
});
test('90-degree PDF orientation cycle includes both landscape and upside-down positions',()=>{
 const native=read('src/ui/original-reader.tsx');
 for(const direction of ['PORTRAIT_UP','LANDSCAPE_LEFT','PORTRAIT_DOWN','LANDSCAPE_RIGHT'])assert.match(native,new RegExp('OrientationLock\\.'+direction));
 assert.match(native,/setPdfRotation\(value=>\(value\+1\)%PDF_ORIENTATION_CYCLE\.length\)/);
});
test('Startup defers native splash until preferences have loaded and uses stored palette',()=>{
 const app=read('src/app/index.tsx'),config=JSON.parse(read('app.json'));
 assert.match(app,/SplashScreen\.preventAutoHideAsync/);
 assert.match(app,/setPrefs\(initial\);setThemeReady\(true\)/);
 assert.match(app,/Appearance\.setColorScheme\(prefs\.appearance==='system'\?'auto':prefs\.appearance\)/);
 assert.match(app,/SystemUI\.setBackgroundColorAsync\(p\.background\)/);
 assert.match(app,/SplashScreen\.hideAsync\(\)/);
 const plugin=config.expo.plugins.find(x=>Array.isArray(x)&&x[0]==='expo-splash-screen');
 assert.ok(plugin&&plugin[1].dark.backgroundColor&&plugin[1].backgroundColor);
});

test('Web reader switch mirrors highlighted PDF reader button with an accessible label',()=>{
 const native=read('src/ui/original-reader.tsx');
 const web=native.slice(native.indexOf("{mode!=='web'?<Pressable"),native.indexOf(":null}",native.indexOf("{mode!=='web'?<Pressable"))+6);
 assert.match(web,/onPress=\{onOpenWeb\}/);
 assert.match(web,/minWidth:48,height:44/);
 assert.match(web,/<Feather name="globe" size=\{19\} color=\{p\.accent\}/);
 assert.match(web,/<Text style=\{\{fontSize:10,fontWeight:'800',color:p\.accent\}\}>Web<\/Text>/);
 const pdf=native.slice(native.indexOf("{mode==='web'&&original?.kind==='pdf'?"),native.indexOf(":null}",native.indexOf("{mode==='web'&&original?.kind==='pdf'?"))+6);
 assert.match(pdf,/minWidth:48,height:44/);
 assert.match(pdf,/fontSize:10,fontWeight:'800',color:p\.accent/);
 assert.match(pdf,/>PDF<\/Text>/);
});
test('PDF WebView receives the exact native reader palette colors',()=>{
 const native=read('src/ui/original-reader.tsx'),viewer=read('src/lib/pdf-viewer-html.ts');
 assert.match(native,/pdfViewerHtml\(original\.size,locale,p\.dark,\{border:p\.border,text:p\.text,muted:p\.muted\}\)/);
 assert.match(viewer,/toolBorder=toolbarTheme\?\.border/);
 assert.match(viewer,/toolText=toolbarTheme\?\.text/);
 assert.match(viewer,/toolMuted=toolbarTheme\?\.muted/);
});
