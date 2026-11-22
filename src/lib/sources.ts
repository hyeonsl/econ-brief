import { XMLParser } from 'fast-xml-parser';

export type Channel = { id:string; name:string; url:string };
export type Agency = { id:string; name:string; short:string; channels:Channel[] };
export type Article = { id:string; agency:string; channel:string; title:string; description:string; url:string; date:string; author:string; imageUrl?:string };

export const AGENCIES:Agency[] = [
 {id:'bok',name:'한국은행',short:'BOK',channels:[
  {id:'issue',name:'BOK 이슈노트',url:'https://www.bok.or.kr/portal/bbs/P0002353/news.rss?menuNo=200433'},
  {id:'outlook',name:'경제전망',url:'https://www.bok.or.kr/portal/bbs/P0002359/news.rss?menuNo=200066'},
  {id:'research',name:'BOK 경제연구',url:'https://www.bok.or.kr/imer/bbs/P0002455/news.rss?menuNo=500788'}
 ]},
 {id:'bis',name:'국제결제은행',short:'BIS',channels:[
  {id:'research',name:'BIS·FSI Publications',url:'https://www.bis.org/doclist/bis_fsi_publs.rss'}
 ]},
 {id:'fed',name:'미국 연준',short:'Fed',channels:[
  {id:'feds',name:'FEDS',url:'https://www.federalreserve.gov/feeds/feds.xml'},
  {id:'ifdp',name:'IFDP',url:'https://www.federalreserve.gov/feeds/ifdp.xml'},
  {id:'notes',name:'FEDS Notes',url:'https://www.federalreserve.gov/feeds/feds_notes.xml'}
 ]},
 {id:'ecb',name:'유럽중앙은행',short:'ECB',channels:[
  {id:'research',name:'Working Papers',url:'https://www.ecb.europa.eu/rss/wppub.html'},
  {id:'bulletin',name:'Research Bulletin',url:'https://www.ecb.europa.eu/rss/rbu.html'}
 ]}
];

const parser=new XMLParser({ignoreAttributes:false,attributeNamePrefix:'@_',removeNSPrefix:true,textNodeName:'#text',trimValues:true});
const arr=(v:any):any[]=>v==null?[]:Array.isArray(v)?v:[v];
const val=(v:any):string=>{
 if(typeof v==='string')return v;
 if(typeof v==='number')return String(v);
 if(Array.isArray(v))return v.map(val).find(s=>s.trim().length>0)||'';
 if(v&&typeof v==='object')return val(v['#text']||v.name||'');
 return '';
};
const decodeEntities=(v:string)=>v
 .replace(/&#(x[0-9a-fA-F]+|\d+);/g,(_match,num:string)=>{
  const cp=num.toLowerCase().startsWith('x')?parseInt(num.slice(1),16):parseInt(num,10);
  return Number.isInteger(cp)&&cp>=32&&cp<=0x10ffff?String.fromCodePoint(cp):' ';
 })
 .replace(/&(amp|lt|gt|quot|apos|nbsp|lsquo|rsquo|ldquo|rdquo|ndash|mdash|hellip|bull|middot|thinsp|ensp|emsp|euro|copy|trade);/gi,(_match,entity:string)=>
  ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',ndash:'–',mdash:'—',hellip:'…',bull:'•',middot:'·',thinsp:' ',ensp:' ',emsp:' ',euro:'€',copy:'©',trade:'™'} as Record<string,string>)[entity.toLowerCase()]||_match);
export const cleanFeedText=(v:string)=>{
 let text=v;
 for(let i=0;i<3;i++)text=decodeEntities(text);
 return text.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
};
const safe=cleanFeedText;
const link=(item:any):string=>{
 const x=item.link;
 if(typeof x==='string')return x;
 const a=arr(x).find((q:any)=>q?.['@_rel']==='alternate')||arr(x)[0];
 return a?.['@_href']||val(a)||item.guid?.['#text']||val(item.guid)||'';
};
export function parseFeed(xml:string,agency:Agency,channel:Channel):Article[]{
 const body=parser.parse(xml);
 const entries=arr(body?.rss?.channel?.item||body?.feed?.entry||body?.RDF?.item);
 return entries.map((e:any)=>{
  const url=link(e);
  const title=safe(val(e.title)||val(e.paper?.simpleTitle));
  const media=arr(e.thumbnail).concat(arr(e.content)).concat(arr(e.enclosure));
  const image=media.find((m:any)=>m && typeof m==='object' && typeof m['@_url']==='string' && (m['@_medium']==='image'||String(m['@_type']||'').startsWith('image/')||m['@_width']))?.['@_url'];
  const imageUrl=typeof image==='string'&&image.startsWith('https://')?image:undefined;
  const rawDate=val(e.pubDate||e.published||e.updated||e.date||'');
  const time=Date.parse(rawDate);
  return {id:agency.id+':'+channel.id+':'+(val(e.guid)||val(e.id)||url||title),agency:agency.id,channel:channel.id,title,description:safe(val(e.description||e.summary||e.content||e.encoded||'')),url,imageUrl,date:Number.isFinite(time)?new Date(time).toISOString():'',author:val(e.author?.name||e.creator||e.author||'')};
 }).filter((x:Article)=>x.title.length>0&&x.url.startsWith('https://'));
}
export async function fetchChannel(agency:Agency,channel:Channel):Promise<Article[]>{
 const abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(),12000);
 try {
  const response=await fetch(channel.url,{signal:abort.signal,headers:{Accept:'application/rss+xml, application/atom+xml, application/xml, text/xml, */*'}});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const text=await response.text();
  if(!text.includes('<'))throw new Error('Invalid XML response');
  return parseFeed(text,agency,channel);
 } finally {clearTimeout(timer);}
}
export function scoreArticle(a:Article,keywords:string[]):number{
 if(!keywords.length)return 1;
 const title=a.title.toLocaleLowerCase(),body=a.description.toLocaleLowerCase();
 return keywords.reduce((sum,k)=>{const word=k.trim().toLocaleLowerCase();return word?sum+(title.includes(word)?5:0)+(body.includes(word)?2:0):sum;},0);
}
export function newestFirst(items:Article[]):Article[]{return [...items].sort((a,b)=>(b.date||'').localeCompare(a.date||''));}
