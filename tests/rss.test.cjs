const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const ts=require('typescript');
const root=path.join(__dirname,'..');
const file=path.join(root,'src','lib','sources.ts');
const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));mod._compile(js,file);
const {parseFeed,AGENCIES,scoreArticle}=mod.exports;
const agency=AGENCIES.find(a=>a.id==='bis');
const channel=agency.channels[0];
test('BIS RSS 1.0 with duplicate RDF title tags parses title/date/abstract',()=>{
 const xml='<?xml version="1.0"?><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/"><item><title>Working Paper 1400</title><title>Working Paper 1400</title><link>https://www.bis.org/publications/working-paper</link><description>Empirical evidence about inflation dynamics in monetary policy.</description><dc:creator>Research Author</dc:creator><dc:date>2026-11-20T00:00:00Z</dc:date></item></rdf:RDF>';
 const articles=parseFeed(xml,agency,channel);
 assert.equal(articles.length,1);
 assert.equal(articles[0].title,'Working Paper 1400');
 assert.ok(articles[0].description.startsWith('Empirical evidence'));
 assert.equal(articles[0].date,'2026-11-20T00:00:00.000Z');
 assert.equal(articles[0].author,'Research Author');
});
test('RSS descriptions handle escaped HTML and leave Korean content',()=>{
 const bok=AGENCIES[0],ch=bok.channels[0];
 const xml='<rss><channel><item><title>경제 연구</title><link>https://www.bok.or.kr/test</link><description>&amp;lt;p&amp;gt;인플레이션과 고용 시장&amp;lt;/p&amp;gt;</description></item></channel></rss>';
 const a=parseFeed(xml,bok,ch);
 assert.equal(a[0].description,'인플레이션과 고용 시장');
 assert.ok(scoreArticle(a[0],['인플레이션'])>0);
});
test('Every source uses secure HTTPS and has unique agency/channel identifiers',()=>{
 const keys=new Set();
 for(const ag of AGENCIES)for(const c of ag.channels){
  assert.ok(c.url.startsWith('https://'));
  assert.ok(!keys.has(ag.id+':'+c.id));
  keys.add(ag.id+':'+c.id);
 }
});

test('Cached excerpts decode HTML typographic entities',()=>{
 const {cleanFeedText}=mod.exports;
 assert.equal(cleanFeedText('The &amp;lsquo;policy&amp;rsquo; &amp;mdash; changed'),'The ‘policy’ — changed');
});
