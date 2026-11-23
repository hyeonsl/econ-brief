const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const ts=require('typescript');
const root=path.join(__dirname,'..');
function load(relative){
 const file=path.join(root,relative);
 const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));mod._compile(js,file);
 return mod.exports;
}
const {parseFeed,AGENCIES,officialWebpageUrl}=load('src/lib/sources.ts');
const {textScaleFactor}=load('src/ui/palette.ts');
test('ECB PDF feed points website icon to official HTML working papers page, keeping PDF source',()=>{
 const ecb=AGENCIES.find(a=>a.id==='ecb'),channel=ecb.channels.find(c=>c.id==='research');
 const url='https://www.ecb.europa.eu//pub/pdf/scpwps/ecb.wp3312~6f0e0bfceb.en.pdf';
 const [article]=parseFeed('<rss><channel><item><title>Financial frictions</title><link>'+url+'</link></item></channel></rss>',ecb,channel);
 assert.equal(article.url,url);
 assert.equal(officialWebpageUrl(article),'https://www.ecb.europa.eu/press/research-publications/working-papers/html/index.en.html');
 assert.ok(!officialWebpageUrl(article).endsWith('.pdf'));
});
test('ECB other PDF uses official research catalogue',()=>{
 assert.equal(officialWebpageUrl({agency:'ecb',channel:'bulletin',url:'https://www.ecb.europa.eu/pub/pdf/other/report.en.pdf'}),'https://www.ecb.europa.eu/pub/research/html/index.en.html');
});
test('Non-ECB pages and ordinary ECB HTML retain their original web destinations',()=>{
 const a='https://www.bankofcanada.ca/2026/11/staff-working-paper';
 const b='https://www.ecb.europa.eu/pub/research/html/index.en.html';
 assert.equal(officialWebpageUrl({agency:'boc',channel:'working',url:a}),a);
 assert.equal(officialWebpageUrl({agency:'ecb',channel:'research',url:b}),b);
});
test('App text size preference scales all native text proportionally',()=>{
 assert.equal(textScaleFactor('normal'),1);
 assert.equal(textScaleFactor('large'),19/17);
 assert.equal(textScaleFactor('extra'),22/17);
 const rootSource=fs.readFileSync(path.join(root,'src/app/index.tsx'),'utf8');
 for(const file of ['src/ui/parts.tsx','src/ui/settings.tsx','src/ui/original-reader.tsx','src/ui/article-row.tsx']){
  assert.match(fs.readFileSync(path.join(root,file),'utf8'),/import\s*\{[^}]*Text[^}]*\}\s*from\s*['"]\.\/scaled-text['"]/);
 }
 assert.match(rootSource,/<TextScaleProvider size=\{prefs\.textSize\}>/);
 assert.match(rootSource,/label:tr\('today'\)/);
 assert.match(fs.readFileSync(path.join(root,'src/lib/i18n.ts'),'utf8'),/today:\['Recent','Recent'\]/);
 assert.match(rootSource,/name="sliders" label=\{tr\('feedSettings'\)\}/);
});
