import type {Article,Agency,Channel} from './sources';
import {parseFeed,newestFirst} from './sources';
import type {Locale} from './i18n';

export type NewsRegion='kr'|'global';
export type NewsTopic='economy'|'finance';
export type NewsSection='recent'|'kr'|'global'|'economy'|'finance'|'saved';
export type NewsSource={
 id:string;nameKo:string;nameEn:string;short:string;region:NewsRegion;
 feeds:{id:NewsTopic;url:string}[];
};
export const NEWS_SOURCES:NewsSource[]=[
 {id:'yna',nameKo:'연합뉴스',nameEn:'Yonhap News',short:'연합뉴스',region:'kr',feeds:[
  {id:'economy',url:'https://www.yna.co.kr/rss/economy.xml'}]},
 {id:'hankyung',nameKo:'한국경제',nameEn:'Korea Economic Daily',short:'한국경제',region:'kr',feeds:[
  {id:'economy',url:'https://www.hankyung.com/feed/economy'},
  {id:'finance',url:'https://www.hankyung.com/feed/finance'}]},
 {id:'mk',nameKo:'매일경제',nameEn:'Maeil Business Newspaper',short:'매일경제',region:'kr',feeds:[
  {id:'economy',url:'https://www.mk.co.kr/rss/30100041/'},
  {id:'finance',url:'https://www.mk.co.kr/rss/50200011/'}]},
 {id:'newsis',nameKo:'뉴시스',nameEn:'Newsis',short:'뉴시스',region:'kr',feeds:[
  {id:'economy',url:'https://nwww.newsis.com/RSS/economy.xml'},
  {id:'finance',url:'https://nwww.newsis.com/RSS/bank.xml'}]},
 {id:'bbc',nameKo:'BBC 비즈니스',nameEn:'BBC Business',short:'BBC',region:'global',feeds:[
  {id:'economy',url:'https://feeds.bbci.co.uk/news/business/rss.xml'}]},
 {id:'cnbc',nameKo:'CNBC',nameEn:'CNBC',short:'CNBC',region:'global',feeds:[
  {id:'finance',url:'https://www.cnbc.com/id/10001147/device/rss/rss.html'}]},
 {id:'guardian',nameKo:'가디언',nameEn:'The Guardian',short:'Guardian',region:'global',feeds:[
  {id:'economy',url:'https://www.theguardian.com/business/economics/rss'}]}
];
export const DEFAULT_NEWS_SOURCES=NEWS_SOURCES.map(s=>s.id);
export const newsAgencyId=(id:string)=>'news_'+id;
export const isNewsArticle=(item:Article)=>item.agency.startsWith('news_');
export const newsSource=(article:Pick<Article,'agency'>)=>NEWS_SOURCES.find(s=>newsAgencyId(s.id)===article.agency);
export function newsSourceLabel(article:Pick<Article,'agency'>,locale:Locale){
 const src=newsSource(article);
 if(src)return locale==='ko'?src.nameKo:src.nameEn;
 return article.agency==='news_google'?'Google News':article.agency;
}
export function newsSourceShort(article:Pick<Article,'agency'>){
 return newsSource(article)?.short||(article.agency==='news_google'?'Google News':article.agency);
}
const domainFor=(src:NewsSource,uri:string)=>{
 try{
  const u=new URL(uri);
  if(u.protocol!=='https:'||u.username||u.password)return false;
  // RSS entries may be published on publisher-owned regional or mobile subdomains.
  const h=u.hostname.toLowerCase();
  return src.id==='yna'?h==='yna.co.kr'||h.endsWith('.yna.co.kr'):
   src.id==='hankyung'?h==='hankyung.com'||h.endsWith('.hankyung.com'):
   src.id==='mk'?h==='mk.co.kr'||h.endsWith('.mk.co.kr'):
   src.id==='newsis'?h==='newsis.com'||h.endsWith('.newsis.com'):
   src.id==='bbc'?h==='bbc.com'||h.endsWith('.bbc.com')||h==='bbc.co.uk'||h.endsWith('.bbc.co.uk'):
   src.id==='cnbc'?h==='cnbc.com'||h.endsWith('.cnbc.com'):
   src.id==='guardian'?h==='theguardian.com'||h.endsWith('.theguardian.com'):false;
 }catch{return false;}
};
const normalizeUrl=(link:string)=>{
 try{
  const u=new URL(link);
  u.hash='';
  for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid$|gclid$)/i.test(k))u.searchParams.delete(k);
  return u.toString();
 }catch{return link;}
};
export function parseNewsRss(xml:string,src:NewsSource,topic:NewsTopic):Article[]{
 const agency:Agency={id:newsAgencyId(src.id),name:src.nameKo,nameEn:src.nameEn,short:src.short,channels:[]};
 const channel:Channel={id:topic,name:topic,url:src.feeds.find(x=>x.id===topic)?.url||''};
 return parseFeed(xml,agency,channel)
  .filter(a=>domainFor(src,a.url))
  .slice(0,50)
  .map(a=>({...a,url:normalizeUrl(a.url),id:'news:'+src.id+':'+normalizeUrl(a.url)}));
}
async function fetchXml(url:string):Promise<string>{
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),12000);
 try{
  const resp=await fetch(url,{signal:ac.signal,headers:{Accept:'application/rss+xml,application/xml,text/xml,*/*'}});
  if(!resp.ok)throw new Error('HTTP '+resp.status);
  const xml=await resp.text();
  if(!/<(?:rss|feed|rdf:RDF)\b/i.test(xml.slice(0,1000)))throw new Error('Not a valid RSS feed');
  return xml;
 }finally{clearTimeout(timer);}
}
export async function fetchNewsSource(src:NewsSource){
 const collected:Article[]=[],errors:string[]=[];
 await Promise.all(src.feeds.map(async feed=>{
  try{collected.push(...parseNewsRss(await fetchXml(feed.url),src,feed.id));}
  catch(e){errors.push(src.short+'/'+feed.id+': '+String(e instanceof Error?e.message:e));}
 }));
 return {items:dedupeNews(collected),errors};
}
export function dedupeNews(items:Article[]):Article[]{
 const out=new Map<string,Article>();
 // Source-level duplicate feed category uses one article with a stable ID.
 for(const a of newestFirst(items)){
  const key=normalizeUrl(a.url);
  if(!out.has(key))out.set(key,a);
 }
 return [...out.values()];
}
export function newsGoogleUrl(keyword:string,locale:Locale):string{
 const ko=locale==='ko'||/[가-힣]/.test(keyword);
 const url=new URL('https://news.google.com/rss/search');
 url.searchParams.set('q',keyword.slice(0,90)+' when:2d');
 url.searchParams.set('hl',ko?'ko':'en-US');
 url.searchParams.set('gl',ko?'KR':'US');
 url.searchParams.set('ceid',ko?'KR:ko':'US:en');
 return url.toString();
}
export async function fetchGoogleNews(keywords:string[],locale:Locale):Promise<{items:Article[];errors:string[]}>{
 const seen=new Set<string>(),items:Article[]=[],errors:string[]=[];
 const terms=keywords.map(k=>k.trim()).filter(Boolean).slice(0,4);
 for(const term of terms){
  const url=newsGoogleUrl(term,locale);
  try{
   const fake:Agency={id:'news_google',name:'Google News',short:'Google News',channels:[]};
   const feed:Channel={id:/금융|금리|주식|증시|finance|stock|market|bank/i.test(term)?'finance':'economy',name:term,url};
   const found=parseFeed(await fetchXml(url),fake,feed).slice(0,18);
   for(const a of found){
    if(!new URL(a.url).hostname.endsWith('news.google.com'))continue;
    const key=a.title.toLocaleLowerCase().replace(/\s+-\s+[^-]{2,60}$/,'').trim();
    if(seen.has(key))continue;
    seen.add(key);
    items.push({...a,id:'news:google:'+a.url});
   }
  }catch(e){errors.push('Google News/'+term+': '+String(e instanceof Error?e.message:e));}
 }
 return {items:newestFirst(items),errors};
}
export function filterNews(items:Article[],section:NewsSection,sourceIds:string[],keywords:string[],googleEnabled:boolean,savedIds:string[]=[]):Article[]{
 if(section==='saved')return newestFirst(items.filter(a=>savedIds.includes(a.id)));
 const enabled=new Set(sourceIds);
 const terms=keywords.map(k=>k.toLocaleLowerCase().trim()).filter(Boolean);
 return newestFirst(items.filter(a=>{
  if(a.agency==='news_google'){
   if(!googleEnabled)return false;
  }else if(!enabled.has(a.agency.replace(/^news_/,'')))return false;
  const region=a.agency==='news_google'?(/[가-힣]/.test(a.title)?'kr':'global'):newsSource(a)?.region;
  if((section==='kr'||section==='global')&&region!==section)return false;
  if((section==='economy'||section==='finance')&&a.channel!==section)return false;
  if(terms.length&&!terms.some(k=>(a.title+' '+a.description).toLocaleLowerCase().includes(k)))return false;
  return true;
 }));
}
