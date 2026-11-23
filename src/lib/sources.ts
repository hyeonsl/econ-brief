import { XMLParser } from 'fast-xml-parser';

export type Channel = { id:string; name:string; nameEn?:string; url:string; format?:'rss'|'worldbank'; docType?:string };
export type Agency = { id:string; name:string; nameEn?:string; short:string; channels:Channel[] };
export type Article = { id:string; agency:string; channel:string; title:string; description:string; url:string; date:string; author:string; imageUrl?:string; pdfUrl?:string };

// The ECB Working Papers RSS supplies a direct PDF URL, not a publication webpage.
// Use the official HTML catalogue for its website action while keeping the PDF for reading.
export function officialWebpageUrl(article:Pick<Article,'agency'|'channel'|'url'>):string{
 if(article.agency==='ecb'){
  try{
   const url=new URL(article.url);
   if(url.hostname==='www.ecb.europa.eu'&&/^\/+pub\/pdf\//.test(url.pathname)&&/\.pdf$/i.test(url.pathname)){
    return article.channel==='research'
     ?'https://www.ecb.europa.eu/press/research-publications/working-papers/html/index.en.html'
     :'https://www.ecb.europa.eu/pub/research/html/index.en.html';
   }
  }catch{ /* Invalid links continue through existing URL validation. */ }
 }
 return article.url;
}


export const AGENCIES:Agency[] = [
 {id:'bok',name:'한국은행',nameEn:'Bank of Korea',short:'BOK',channels:[
  {id:'issue',name:'BOK 이슈노트',nameEn:'BOK Issue Notes',url:'https://www.bok.or.kr/portal/bbs/P0002353/news.rss?menuNo=200433'},
  {id:'outlook',name:'경제전망',nameEn:'Economic Outlook',url:'https://www.bok.or.kr/portal/bbs/P0002359/news.rss?menuNo=200066'},
  {id:'research',name:'BOK 경제연구',nameEn:'BOK Research',url:'https://www.bok.or.kr/imer/bbs/P0002455/news.rss?menuNo=500788'}
 ]},
 {id:'bis',name:'국제결제은행',nameEn:'Bank for International Settlements',short:'BIS',channels:[
  {id:'research',name:'BIS·FSI Publications',url:'https://www.bis.org/doclist/bis_fsi_publs.rss'}
 ]},
 {id:'fed',name:'미국 연준',nameEn:'Federal Reserve',short:'Fed',channels:[
  {id:'feds',name:'FEDS',url:'https://www.federalreserve.gov/feeds/feds.xml'},
  {id:'ifdp',name:'IFDP',url:'https://www.federalreserve.gov/feeds/ifdp.xml'},
  {id:'notes',name:'FEDS Notes',url:'https://www.federalreserve.gov/feeds/feds_notes.xml'}
 ]},
 {id:'ecb',name:'유럽중앙은행',nameEn:'European Central Bank',short:'ECB',channels:[
  {id:'research',name:'Working Papers',url:'https://www.ecb.europa.eu/rss/wppub.html'},
  {id:'bulletin',name:'Research Bulletin',url:'https://www.ecb.europa.eu/rss/rbu.html'}
 ]},
 {id:'boc',name:'캐나다 중앙은행',nameEn:'Bank of Canada',short:'BoC',channels:[
  {id:'working',name:'연구논문',nameEn:'Staff Working Papers',url:'https://www.bankofcanada.ca/content_type/working-papers/feed/'},
  {id:'notes',name:'분석노트',nameEn:'Staff Analytical Notes',url:'https://www.bankofcanada.ca/content_type/staff-analytical-notes/feed/'},
  {id:'discussion',name:'토론논문',nameEn:'Staff Discussion Papers',url:'https://www.bankofcanada.ca/content_type/discussion-papers/feed/'},
  {id:'outlook',name:'통화정책보고서',nameEn:'Monetary Policy Report',url:'https://www.bankofcanada.ca/content_type/mpr/feed/'}
 ]},
 {id:'rba',name:'호주 중앙은행',nameEn:'Reserve Bank of Australia',short:'RBA',channels:[
  {id:'research',name:'연구논문',nameEn:'Research Discussion Papers',url:'https://www.rba.gov.au/rss/rss-cb-rdp.xml'},
  {id:'bulletin',name:'경제 분석',nameEn:'Bulletin',url:'https://www.rba.gov.au/rss/rss-cb-bulletin.xml'},
  {id:'stability',name:'금융안정보고서',nameEn:'Financial Stability Review',url:'https://www.rba.gov.au/rss/rss-cb-fsr.xml'},
  {id:'outlook',name:'통화정책보고서',nameEn:'Statement on Monetary Policy',url:'https://www.rba.gov.au/rss/rss-cb-smp.xml'}
 ]},
 {id:'worldbank',name:'세계은행',nameEn:'World Bank',short:'World Bank',channels:[
  {id:'working',name:'정책연구논문',nameEn:'Policy Research Working Papers',format:'worldbank',docType:'Policy Research Working Paper',url:'https://search.worldbank.org/api/v3/wds'},
  {id:'country',name:'국가경제분석',nameEn:'Country Economic Memoranda',format:'worldbank',docType:'Country Economic Memorandum',url:'https://search.worldbank.org/api/v3/wds'},
  {id:'development',name:'세계개발보고서',nameEn:'World Development Reports',format:'worldbank',docType:'World Development Report',url:'https://search.worldbank.org/api/v3/wds'}
 ]},
 {id:'snb',name:'스위스 중앙은행',nameEn:'Swiss National Bank',short:'SNB',channels:[
  {id:'research',name:'연구논문',nameEn:'Working Papers',url:'https://www.snb.ch/public/rss/en/papers'},
  {id:'reports',name:'연구보고서',nameEn:'Research Reports',url:'https://www.snb.ch/public/rss/en/researchreports'},
  {id:'quarterly',name:'분기보고서',nameEn:'Quarterly Bulletin',url:'https://www.snb.ch/public/rss/en/quartbul'}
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
 // Decode nested RSS escaping before recognizing paragraph boundaries.
 for(let i=0;i<3;i++)text=decodeEntities(text);
 return text
  .replace(/\r\n?/g,'\n')
  .replace(/<br\s*\/?\s*>/gi,'\n')
  .replace(/<\/(?:p|div|section|article|h[1-6]|ul|ol|blockquote)>/gi,'\n\n')
  .replace(/<li(?:\s[^>]*)?>/gi,'\n• ')
  .replace(/<\/li>/gi,'\n')
  .replace(/<[^>]*>/g,' ')
  .replace(/[^\S\n]+/g,' ')
  .replace(/[ \t]*\n[ \t]*/g,'\n')
  .replace(/\n{3,}/g,'\n\n')
  .trim();
};
// For older cached RSS items whose original HTML tags were already flattened,
// break very long unformatted abstracts at sentence boundaries for readability.
export function formatAbstractForReading(value:string):string{
 const text=cleanFeedText(value);
 if(text.length<260||text.includes('\n'))return text;
 const sentences=text.match(/[^.!?。！？]+(?:[.!?。！？]+(?=\s|$)|$)/g);
 if(!sentences||sentences.length<3)return text;
 const paragraphs:string[]=[];let block='';
 for(const item of sentences){
  const sentence=item.trim();if(!sentence)continue;
  if(block.length>=160&&block.length+sentence.length>230){
   paragraphs.push(block.trim());block=sentence;
  }else block+=(block?' ':'')+sentence;
 }
 if(block.trim())paragraphs.push(block.trim());
 return paragraphs.join('\n\n');
}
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
  const pdfNode=arr(e.enclosure).concat(arr(e.link)).find((q:any)=>q&&typeof q==='object'&&String(q['@_type']||'').toLowerCase().includes('pdf'));
  const pdfCandidate=pdfNode?.['@_url']||pdfNode?.['@_href'];
  const pdfUrl=typeof pdfCandidate==='string'&&pdfCandidate.startsWith('https://')?pdfCandidate:undefined;
  const rawDate=val(e.pubDate||e.published||e.updated||e.date||'');
  const time=Date.parse(rawDate);
  return {id:agency.id+':'+channel.id+':'+(val(e.guid)||val(e.id)||url||title),agency:agency.id,channel:channel.id,title,description:safe(val(e.description||e.summary||e.content||e.encoded||'')),url,imageUrl,pdfUrl,date:Number.isFinite(time)?new Date(time).toISOString():'',author:val(e.author?.name||e.creator||e.author||'')};
 }).filter((x:Article)=>x.title.length>0&&x.url.startsWith('https://'));
}
// World Bank publishes research through a JSON search API instead of per-series RSS.
const worldBankUrl=(value:unknown):string=>{
 if(typeof value!=='string'||!value.trim())return '';
 try{
  const u=new URL(value.trim());
  if(u.protocol==='http:')u.protocol='https:';
  return u.protocol==='https:'&&(u.hostname==='worldbank.org'||u.hostname.endsWith('.worldbank.org'))&&!u.username&&!u.password?u.toString():'';
 }catch{return '';}
};
export function parseWorldBankDocuments(data:unknown,agency:Agency,channel:Channel):Article[]{
 const result=data as {documents?:Record<string,any>};
 if(!result||typeof result.documents!=='object'||!result.documents)return [];
 return Object.entries(result.documents).flatMap(([key,record]):Article[]=>{
  if(!record||typeof record!=='object'||Array.isArray(record))return [];
  if(channel.docType&&record.docty!==channel.docType)return [];
  const title=record.display_title==null?'':safe(String(record.display_title));
  const url=worldBankUrl(record.url)||worldBankUrl(record.pdfurl);
  if(!title||!url)return [];
  // The official World Bank API returns a redirecting PDF host. Use its
  // final official documents1 host directly for native Android downloads.
  const rawPdf=worldBankUrl(record.pdfurl);
  const pdfUrl=rawPdf?rawPdf.replace('https://documents.worldbank.org/','https://documents1.worldbank.org/'):undefined;
  const abstractValue=record.abstracts;
  const rawAbstract=typeof abstractValue==='string'?abstractValue:
   abstractValue&&typeof abstractValue==='object'?(abstractValue['cdata!']||abstractValue['#text']||abstractValue.text||''):'';
  const description=safe(typeof rawAbstract==='string'?rawAbstract:'');
  const rawDate=typeof record.docdt==='string'?record.docdt:'';
  const ms=Date.parse(rawDate);
  const id=String(record.id||key);
  return [{id:agency.id+':'+channel.id+':'+id,agency:agency.id,channel:channel.id,title,description,url,pdfUrl,
   date:Number.isFinite(ms)?new Date(ms).toISOString():'',author:'World Bank'}];
 });
}
export async function fetchWorldBankChannel(agency:Agency,channel:Channel):Promise<Article[]>{
 if(!channel.docType)throw new Error('World Bank document type missing');
 const url=new URL(channel.url);
 url.searchParams.set('format','json');
 url.searchParams.set('rows','30');
 url.searchParams.set('os','0');
 url.searchParams.set('fl','docdt,docty,abstracts,pdfurl,lang');
 url.searchParams.set('docty_exact',channel.docType);
 url.searchParams.set('enddate',new Date().toISOString().slice(0,10));
 const abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(),18000);
 try{
  const response=await fetch(url.toString(),{signal:abort.signal,headers:{Accept:'application/json'}});
  if(!response.ok)throw new Error('World Bank API HTTP '+response.status);
  const data=await response.json();
  if(!data||!data.documents||!Number.isFinite(Number(data.total)))throw new Error('Invalid World Bank API response');
  return parseWorldBankDocuments(data,agency,channel);
 }finally{clearTimeout(timer);}
}
export async function fetchChannel(agency:Agency,channel:Channel):Promise<Article[]>{
 if(channel.format==='worldbank')return fetchWorldBankChannel(agency,channel);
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
