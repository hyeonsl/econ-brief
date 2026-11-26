const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const root=path.join(__dirname,'..');
const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
function load(file,overrides={}){
 const full=path.join(root,file),mod=new Module(full,module);
 mod.filename=full;mod.paths=Module._nodeModulePaths(path.dirname(full));
 const original=mod.require.bind(mod);
 mod.require=name=>overrides[name]||original(name);
 mod._compile(ts.transpileModule(read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,full);
 return mod.exports;
}

test('Home, News and Feed tabs swipe through the native pager, not a JS PanResponder',()=>{
 const main=read('src/app/index.tsx'),pager=read('src/ui/swipe-pager.tsx');
 assert.doesNotMatch(main,/PanResponder|horizontalResponder|panHandlers/);
 assert.equal((main.match(/<SwipePager /g)||[]).length,3);
 assert.match(main,/pages=\{homePages\} selected=\{homeAgency\}/);
 assert.match(main,/pages=\{NEWS_SECTIONS\} selected=\{newsSection\}/);
 assert.match(main,/pages=\{FEED_TABS\} selected=\{feedTab\}/);
 assert.match(pager,/horizontal pagingEnabled/);
 assert.match(pager,/onMomentumScrollEnd/);
 assert.match(pager,/getItemLayout/);
 // Filter chips scroll horizontally, so they live outside the pager instead of inside each page.
 assert.match(main,/<\/SwipePager>|renderPage=\{[^]*?\}\/>\s*\{homeChips\.length\?<RoundedFilterTabs/);
 // The selected tab label follows a swipe.
 assert.match(read('src/ui/parts.tsx'),/strip\.current\?\.scrollTo/);
});

test('News has no Saved tab; Feed > Saved lists research and news bookmarks together',()=>{
 const main=read('src/app/index.tsx');
 assert.doesNotMatch(main,/\{id:'saved',label:tr\('saved'\)\}/);
 assert.match(main,/savedArticles\(\[items,newsItems\],savedSet\)/);
 assert.match(main,/id==='saved'\?savedList:feedList/);
 const news=load('src/lib/news.ts',{'./sources':load('src/lib/sources.ts')});
 assert.deepEqual([...news.NEWS_SECTIONS],['recent','kr','global']);
 // Saved research items outside the newest 1500 are still loaded.
 assert.match(read('src/lib/storage.ts'),/FROM items WHERE id IN \(SELECT id FROM items ORDER BY date DESC LIMIT 1500\) OR id IN \(SELECT id FROM bookmarks\)/);
});

test('Webpage text size: clamped steps, saved preference and native WebView textZoom',()=>{
 const zoom=load('src/lib/web-text-zoom.ts');
 assert.equal(zoom.clampWebTextZoom(undefined),100);
 assert.equal(zoom.clampWebTextZoom('abc'),100);
 assert.equal(zoom.clampWebTextZoom(10),zoom.WEB_TEXT_ZOOM_MIN);
 assert.equal(zoom.clampWebTextZoom(999),zoom.WEB_TEXT_ZOOM_MAX);
 assert.equal(zoom.clampWebTextZoom(124),120);
 assert.equal(zoom.stepWebTextZoom(100,1),110);
 assert.equal(zoom.stepWebTextZoom(zoom.WEB_TEXT_ZOOM_MAX,1),zoom.WEB_TEXT_ZOOM_MAX);
 assert.equal(zoom.stepWebTextZoom(zoom.WEB_TEXT_ZOOM_MIN,-1),zoom.WEB_TEXT_ZOOM_MIN);
 assert.match(zoom.webTextZoomScript(150),/webkitTextSizeAdjust='150%'/);
 const prefs=read('src/lib/storage.ts'),reader=read('src/ui/original-reader.tsx'),main=read('src/app/index.tsx'),settings=read('src/ui/settings.tsx');
 assert.match(prefs,/webTextZoom:WEB_TEXT_ZOOM_DEFAULT/);
 assert.match(prefs,/webTextZoom:clampWebTextZoom\(/);
 assert.match(reader,/textZoom=\{textZoom\}/);
 assert.match(reader,/<TextZoomControl zoom=\{textZoom\}/);
 assert.match(reader,/fontSize:16\*textZoom\/100/);
 assert.match(main,/textZoom=\{prefs\.webTextZoom\} onTextZoom=\{webTextZoom=>updatePrefs\(\{webTextZoom\}\)\}/);
 assert.match(settings,/WEB_TEXT_ZOOM_PRESETS\.map/);
 const i18n=load('src/lib/i18n.ts');
 for(const key of ['webTextSize','webTextSizeHelp','webTextSmaller','webTextLarger','webTextReset']){
  assert.ok(i18n.t('ko',key)&&i18n.t('ko',key)!==key);assert.ok(i18n.t('en',key)&&i18n.t('en',key)!==key);
 }
});

test('Performance: memoized rows, stable handlers, lazy PDF.js, prepared inserts and launch sync throttle',()=>{
 const row=read('src/ui/article-row.tsx'),list=read('src/ui/article-list.tsx'),main=read('src/app/index.tsx');
 assert.match(row,/export const ArticleRow=React\.memo\(/);
 assert.match(row,/from 'expo-image'/);
 assert.match(row,/cachePolicy="memory-disk"/);
 assert.match(list,/export const ArticleList=React\.memo\(/);
 assert.match(list,/windowSize=\{9\}/);
 assert.match(main,/const rowHandlers=useMemo<RowHandlers>\(/);
 assert.match(main,/savedSet=useMemo\(\(\)=>new Set\(saved\)/);
 assert.match(main,/recentlySynced\(SYNC_STAMP\.research\)/);
 assert.match(main,/StyleSheet\.absoluteFill/);
 for(const file of ['src/lib/pdf-viewer-html.ts','src/lib/pdf-text-html.ts']){
  const source=read(file);
  assert.doesNotMatch(source,/^import[^\n]*pdf-generated/m,file+' must not load PDF.js at start-up');
  assert.match(source,/require\('\.\/pdf-generated'\)/);
 }
 assert.match(read('src/lib/storage.ts'),/prepareAsync\('INSERT OR REPLACE INTO '\+table/);
 assert.match(read('src/lib/storage.ts'),/idx_items_date/);
});
