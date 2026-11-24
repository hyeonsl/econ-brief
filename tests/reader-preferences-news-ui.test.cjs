const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const root=path.join(__dirname,'..');
const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
function tsModule(file){
 const target=path.join(root,file),mod=new Module(target,module);
 mod.filename=target;mod.paths=Module._nodeModulePaths(path.dirname(target));
 mod._compile(ts.transpileModule(read(file),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText,target);
 return mod.exports;
}
const format=tsModule('src/lib/summary-format.ts');
test('AI summary preserves 3 existing formats and supports optional custom instruction',()=>{
 assert.deepEqual(format.PRESET_SUMMARY_FORMATS.map(x=>x.value),['핵심 3문장','핵심 5문장','연구질문·방법·결론']);
 assert.equal(format.resolveSummaryFormat('핵심 3문장','ignored'),'핵심 3문장');
 assert.equal(format.resolveSummaryFormat(format.CUSTOM_SUMMARY_FORMAT,'  Two paragraphs followed by counterarguments.  '),'Two paragraphs followed by counterarguments.');
 assert.throws(()=>format.resolveSummaryFormat(format.CUSTOM_SUMMARY_FORMAT,'   '),/custom/i);
 assert.equal(format.resolveSummaryFormat(format.CUSTOM_SUMMARY_FORMAT,'z'.repeat(2000)).length,1500);
});
test('Local AI cache differentiates edited custom prompts, but presets remain stable',()=>{
 const a=format.summaryFormatCacheId(format.CUSTOM_SUMMARY_FORMAT,'3 bullets');
 const b=format.summaryFormatCacheId(format.CUSTOM_SUMMARY_FORMAT,'3 bullets with numbers');
 assert.notEqual(a,b);
 assert.equal(a,format.summaryFormatCacheId(format.CUSTOM_SUMMARY_FORMAT,' 3 bullets '));
 assert.equal(format.summaryFormatCacheId('핵심 5문장','one'),'핵심 5문장');
});
test('AI text, visual PDF and web image summary paths use the resolved custom format',()=>{
 const main=read('src/app/index.tsx');
 assert.match(main,/resolveSummaryFormat\(prefs\.aiStyle,prefs\.aiCustomFormat\)/);
 assert.match(main,/summaryFormatCacheId\(prefs\.aiStyle,prefs\.aiCustomFormat\)/);
 assert.match(main,/Style: '\+summaryStyle/);
 assert.equal((main.match(/style:summaryStyle,/g)||[]).length,3);
 const ai=read('src/ui/settings.tsx');
 assert.match(ai,/summaryCustom/);
 assert.match(ai,/multiline textAlignVertical="top"/);
 assert.match(ai,/onUpdate\(\{aiCustomFormat:v\}\)/);
});
test('Thumbnail visibility is global, saved, and passed to all publication rows',()=>{
 const main=read('src/app/index.tsx'),prefs=read('src/lib/storage.ts'),row=read('src/ui/article-row.tsx'),settings=read('src/ui/settings.tsx');
 assert.match(prefs,/showThumbnails:true/);
 assert.match(prefs,/showThumbnails:rest\.showThumbnails!==false/);
 assert.match(settings,/value=\{prefs\.showThumbnails\}/);
 assert.match(main,/showThumbnail=\{prefs\.showThumbnails\}/);
 assert.match(row,/const img=showThumbnail\?article\.imageUrl:undefined/);
});
test('News search and grouped Korea/Global tabs offer publisher filters and + editor',()=>{
 const main=read('src/app/index.tsx');
 assert.match(main,/onPress=\{\(\)=>openSearch\('news'\)\}/);
 assert.match(main,/searchScope==='news'/);
 assert.match(main,/newsSourceLabel\(a,'ko'\)/);
 assert.match(main, /id:'kr',label:tr\('newsKorean'\)/);
 assert.match(main, /id:'global',label:tr\('newsGlobal'\)/);
 assert.match(main,/plus=\{\(\)=>setNewsSheet\(true\)\}/);
 assert.match(main,/CustomizeNewsSections/);
 assert.match(main,/newsPublisherFilters\[newsSection\]/);
 assert.match(main,/newsPublishersForRegion\(newsSection,prefs.newsSources\)/);
 assert.doesNotMatch(main,/newsKeywords|newsSyncTime|newsSettings|fetchGoogleNews/);
 const editor=read('src/ui/customize-news.tsx');
 assert.match(editor,/\(\['kr','global'\] as NewsRegion\[\]\)\.map/);
 assert.match(editor,/moveWithinRegion/);
 assert.ok(!fs.existsSync(path.join(root,'src/ui/news-settings.tsx')));
});
