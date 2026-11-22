import {cleanFeedText} from './sources';

export function safeDocumentUrl(raw:string,base?:string):string|undefined{
 try{
  const u=new URL(raw.trim(),base);
  if(u.protocol!=='https:'||u.username||u.password||u.hostname==='localhost'||u.hostname.endsWith('.local')||u.hostname.endsWith('.internal'))return undefined;
  if(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(u.hostname)||u.hostname.includes(':'))return undefined;
  return u.toString();
 }catch{return undefined;}
}
export function looksLikePdfUrl(url:string):boolean{
 try{return /\.pdf(?:$|[?#])/i.test(new URL(url).pathname+new URL(url).search)||/\/pdf\//i.test(new URL(url).pathname);}catch{return false;}
}
function attr(tag:string,name:string):string|undefined{
 const regex=new RegExp('\\b'+name+'\\s*=\\s*(?:"([^"]*)"|\x27([^\x27]*)\x27|([^\\s>]+))','i');
 const match=tag.match(regex);return match?.[1]||match?.[2]||match?.[3];
}
export function discoverPdfUrl(html:string,pageUrl:string):string|undefined{
 const tags=html.match(/<meta\b[^>]*>|<link\b[^>]*>|<a\b[^>]*>/gi)||[];
 const strong:string[]=[];const normal:string[]=[];
 for(const tag of tags){
  const a=tag.match(/^<(meta|link|a)\b/i)?.[1].toLowerCase();
  const name=(attr(tag,'name')||attr(tag,'property')||'').toLowerCase();
  const content=attr(tag,'content');
  const rel=(attr(tag,'rel')||'').toLowerCase(),type=(attr(tag,'type')||'').toLowerCase();
  const href=a==='meta'?content:attr(tag,'href');
  if(!href)continue;
  const url=safeDocumentUrl(href,pageUrl);if(!url)continue;
  if(a==='meta'&&['citation_pdf_url','dc.identifier.pdf','pdf_url'].includes(name))strong.push(url);
  else if(a==='link'&&(type.includes('pdf')||rel.includes('enclosure'))&&looksLikePdfUrl(url))strong.push(url);
  else if(a==='a'&&looksLikePdfUrl(url))normal.push(url);
 }
 return strong[0]||normal.find(link=>new URL(link).hostname===new URL(pageUrl).hostname)||normal[0];
}
export function extractReadablePage(html:string):string{
 const title=html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'';
 let s=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,'')
  .replace(/<(?:nav|footer|header|aside|form|noscript|svg)\b[^>]*>[\s\S]*?<\/(?:nav|footer|header|aside|form|noscript|svg)\s*>/gi,'');
 const main=s.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)||s.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
 if(main)s=main[1];
 else s=s.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]||'';
 const text=cleanFeedText(s).replace(/\n{3,}/g,'\n\n').trim();
 const heading=cleanFeedText(title);
 if(text.length<160)return '';
 return heading&& !text.startsWith(heading)?heading+'\n\n'+text:text;
}
export function stableFilename(id:string,extension:'pdf'|'txt'):string{
 let a=2166136261,b=5381;
 for(let i=0;i<id.length;i++){const n=id.charCodeAt(i);a=Math.imul(a^n,16777619)>>>0;b=(Math.imul(b,33)^n)>>>0;}
 return a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0')+'.'+extension;
}
