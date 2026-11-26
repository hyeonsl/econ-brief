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
 const original=mod.require.bind(mod);
 mod.require=name=>overrides[name]||original(name);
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
test('Publisher domain validation rejects external links from RSS',()=>{
 const src=news.NEWS_SOURCES.find(s=>s.id==='newsis');
 assert.equal(news.parseNewsRss(sample('https://evil.example.com/story'),src,'finance').length,0);
 assert.equal(news.parseNewsRss(sample('https://nwww.newsis.com/view/NISX20261124_123'),src,'finance').length,1);
});
test('Repeated RSS publications deduplicate by canonical URL',()=>{
 const src=news.NEWS_SOURCES.find(s=>s.id==='hankyung');
 const article=news.parseNewsRss(sample('https://www.hankyung.com/economy/article/2026112405555'),src,'economy')[0];
 assert.equal(news.dedupeNews([article,{...article,channel:'finance'}]).length,1);
});
test('Recent, domestic and global news group publishers and allow per-region publisher filters',()=>{
 const a={agency:'news_yna',channel:'economy',id:'x',title:'Inflation report',description:'Monetary policy',date:'2026-11-24',url:'https://www.yna.co.kr/a'};
 const b={agency:'news_cnbc',channel:'finance',id:'y',title:'Stocks climb',description:'Markets rally',date:'2026-11-24',url:'https://www.cnbc.com/b'};
 const c={agency:'news_hankyung',channel:'finance',id:'z',title:'Stock trading',description:'Markets',date:'2026-11-24',url:'https://www.hankyung.com/z'};
 const items=[a,b,c];
 assert.deepEqual(news.filterNews(items,'recent',['yna','cnbc','hankyung']).map(x=>x.id).sort(),['x','y','z']);
 assert.deepEqual(news.filterNews(items,'kr',['yna','cnbc','hankyung']).map(x=>x.id).sort(),['x','z']);
 assert.deepEqual(news.filterNews(items,'global',['yna','cnbc','hankyung']).map(x=>x.id),['y']);
 assert.deepEqual(news.filterNews(items,'kr',['yna','cnbc','hankyung'],['hankyung']).map(x=>x.id),['z']);
 assert.deepEqual(news.filterNews(items,'kr',['yna','cnbc','hankyung'],['cnbc']).map(x=>x.id),[]);
 assert.deepEqual(news.filterNews(items,'global',['yna','cnbc','hankyung'],['cnbc']).map(x=>x.id),['y']);
 assert.deepEqual(news.filterNews(items,'recent',['yna']).map(x=>x.id),['x']);
 // News has no Saved tab any more; bookmarks are listed in Feed > Saved.
 assert.deepEqual([...news.NEWS_SECTIONS],['recent','kr','global']);
 assert.deepEqual(news.newsPublishersForRegion('kr',['cnbc','hankyung','yna']).map(x=>x.id),['hankyung','yna']);
 assert.deepEqual(news.newsPublishersForRegion('global',['cnbc','hankyung','bbc']).map(x=>x.id),['cnbc','bbc']);
});
test('Google keyword RSS is removed from news discovery and filtering',()=>{
 assert.equal(typeof news.fetchGoogleNews,'undefined');
 assert.equal(typeof news.newsGoogleUrl,'undefined');
 const prior={agency:'news_google',channel:'economy',id:'g',title:'Keyword result',description:'',date:'2026-11-24'};
 assert.deepEqual(news.filterNews([prior],'recent',['yna']),[]);
});
test('Feed > Saved merges research and news bookmarks, including unsubscribed legacy news',()=>{
 const filters=load('src/lib/filters.ts');
 const research=[{id:'r1',date:'2026-11-20'},{id:'r2',date:'2026-11-25'}];
 const newsItems=[{id:'g',agency:'news_google',date:'2026-11-24'},{id:'n1',date:'2026-11-26'},{id:'n2',date:'2026-11-21'}];
 assert.deepEqual(filters.savedArticles([research,newsItems],new Set(['r2','g','n1'])).map(x=>x.id),['n1','r2','g']);
 assert.deepEqual(filters.savedArticles([research,research],['r1']).map(x=>x.id),['r1']);
 assert.deepEqual(filters.savedArticles([research,newsItems],[]),[]);
});
test('Existing research agencies retain separate IDs from news publishers',()=>{
 for(const id of news.DEFAULT_NEWS_SOURCES)assert.ok(!sources.AGENCIES.some(a=>a.id===news.newsAgencyId(id)));
 assert.ok(sources.AGENCIES.some(a=>a.id==='ecb'));
});
