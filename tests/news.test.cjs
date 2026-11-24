const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const ts=require('typescript');
const root=path.join(__dirname,'..');
function load(file,overrides={}){
 const full=path.join(root,file);
 const code=ts.transpileModule(fs.readFileSync(full,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
 const mod=new Module(full,module);mod.filename=full;mod.paths=Module._nodeModulePaths(path.dirname(full));
 const requireOriginal=mod.require.bind(mod);
 mod.require=name=>overrides[name]||requireOriginal(name);
 mod._compile(code,full);
 return mod.exports;
}
const sources=load('src/lib/sources.ts');
const news=load('src/lib/news.ts',{'./sources':sources});
const sample=(url)=>'<rss><channel><item><title>New economic policy</title><link>'+url+'</link><description>Inflation and employment outlook</description><pubDate>Tue, 24 Nov 2026 01:00:00 GMT</pubDate></item></channel></rss>';

test('Seven selectable news publishers cover 4 Korean and 3 international outlets',()=>{
 assert.equal(news.NEWS_SOURCES.length,7);
 assert.equal(news.NEWS_SOURCES.filter(s=>s.region==='kr').length,4);
 assert.equal(news.NEWS_SOURCES.filter(s=>s.region==='global').length,3);
 assert.equal(new Set(news.NEWS_SOURCES.map(s=>s.id)).size,7);
 for(const source of news.NEWS_SOURCES)for(const feed of source.feeds)assert.ok(feed.url.startsWith('https://'));
});
test('Publisher RSS is parsed with accurate source and stable URL-based ID',()=>{
 const src=news.NEWS_SOURCES.find(s=>s.id==='hankyung');
 const url='https://www.hankyung.com/economy/article/2026112401111?utm_source=external';
 const result=news.parseNewsRss(sample(url),src,'economy');
 assert.equal(result.length,1);
 assert.equal(result[0].agency,'news_hankyung');
 assert.equal(result[0].channel,'economy');
 assert.equal(result[0].title,'New economic policy');
 assert.ok(result[0].url.startsWith('https://www.hankyung.com'));
 assert.ok(!result[0].url.includes('utm_source'));
 assert.equal(result[0].id,'news:hankyung:'+result[0].url);
});
test('Publisher domain validation rejects RSS links outside verified publisher domains',()=>{
 const src=news.NEWS_SOURCES.find(s=>s.id==='newsis');
 assert.equal(news.parseNewsRss(sample('https://evil.example.com/story'),src,'finance').length,0);
 assert.equal(news.parseNewsRss(sample('https://nwww.newsis.com/view/NISX20261124_123'),src,'finance').length,1);
});
test('Deduplication collapses repeated articles without altering reading content',()=>{
 const src=news.NEWS_SOURCES.find(s=>s.id==='hankyung');
 const url='https://www.hankyung.com/economy/article/2026112405555';
 const a=news.parseNewsRss(sample(url),src,'economy')[0];
 const b={...a,channel:'finance'};
 assert.equal(news.dedupeNews([a,b]).length,1);
});
test('Korea, global, economy, finance, keywords and saved news filters are independent',()=>{
 const a={agency:'news_yna',channel:'economy',id:'x',title:'Inflation report',description:'Monetary policy',date:'2026-11-24',url:'https://www.yna.co.kr/a'};
 const b={agency:'news_cnbc',channel:'finance',id:'y',title:'Stocks climb',description:'Markets rally',date:'2026-11-24',url:'https://www.cnbc.com/b'};
 const items=[a,b];
 assert.equal(news.filterNews(items,'recent',['yna','cnbc'],[],false).length,2);
 assert.deepEqual(news.filterNews(items,'kr',['yna','cnbc'],[],false).map(x=>x.id),['x']);
 assert.deepEqual(news.filterNews(items,'global',['yna','cnbc'],[],false).map(x=>x.id),['y']);
 assert.deepEqual(news.filterNews(items,'economy',['yna','cnbc'],[],false).map(x=>x.id),['x']);
 assert.deepEqual(news.filterNews(items,'finance',['yna','cnbc'],[],false).map(x=>x.id),['y']);
 assert.deepEqual(news.filterNews(items,'recent',['yna','cnbc'],['stocks'],false).map(x=>x.id),['y']);
 assert.deepEqual(news.filterNews(items,'recent',['yna'],[],false).map(x=>x.id),['x']);
 assert.deepEqual(news.filterNews(items,'saved',[],[],false,['y']).map(x=>x.id),['y']);
});
test('Google News search is opt-in and query strings are URL-encoded',()=>{
 const uri=new URL(news.newsGoogleUrl('기준금리 인상','ko'));
 assert.equal(uri.hostname,'news.google.com');
 assert.equal(uri.searchParams.get('ceid'),'KR:ko');
 assert.match(uri.searchParams.get('q'),/기준금리 인상 when:2d/);
 const a={agency:'news_google',channel:'economy',id:'g',title:'경제 물가 뉴스',description:'',date:'2026-11-24'};
 assert.equal(news.filterNews([a],'recent',[],[],false).length,0);
 assert.equal(news.filterNews([a],'recent',[],[],true).length,1);
});
test('Existing research agencies retain distinct IDs and News does not alter the research source list',()=>{
 for(const id of news.DEFAULT_NEWS_SOURCES)assert.ok(!sources.AGENCIES.some(a=>a.id===news.newsAgencyId(id)));
 assert.ok(sources.AGENCIES.some(a=>a.id==='ecb'));
});
