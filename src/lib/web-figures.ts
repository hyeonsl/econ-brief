import {cleanFeedText} from './sources';
import {safeDocumentUrl} from './document-links';

export type WebFigure={url:string;caption:string;score:number};
export type FigureDiscovery={figures:WebFigure[];unsupportedVisuals:number;candidateCount:number};
const CAPTION_RX=/(?:graph|chart|fig(?:ure)?|plot|trend|regression|scatter|index|inflation|GDP|data|result|economic|그래프|그림|도표|차트|물가|성장|실업|추세|수치)/i;
function attribute(tag:string,name:string):string{
 const match=tag.match(new RegExp('\\b'+name+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'));
 return match?.[1]||match?.[2]||match?.[3]||'';
}
const normalizeText=(html:string)=>cleanFeedText(html).replace(/\s+/g,' ').trim().slice(0,250);
function imgSource(tag:string):string{
 const raw=attribute(tag,'data-src')||attribute(tag,'data-original')||attribute(tag,'src')||'';
 if(raw&&!raw.startsWith('data:image/gif'))return raw;
 const srcset=attribute(tag,'data-srcset')||attribute(tag,'srcset');
 return srcset?.split(',').map(x=>x.trim().split(/\s+/)[0]).filter(Boolean).pop()||raw;
}
function isPhotoFormat(url:string):boolean{
 try{
  const {pathname}=new URL(url);
  return !/\.(?:svg|gif|ico|bmp|tiff?)(?:$)/i.test(pathname);
 }catch{return false;}
}
export function discoverWebFigures(html:string,url:string,max=4):FigureDiscovery{
 const page=safeDocumentUrl(url);
 if(!page)return {figures:[],unsupportedVisuals:0,candidateCount:0};
 const safeHtml=html.slice(0,2_000_000)
  .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,'');
 const root=safeHtml.match(/<article\b[^>]*>[\s\S]*?<\/article>/i)?.[0]
  ||safeHtml.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]||safeHtml;
 const figures:WebFigure[]=[];
 let unsupportedVisuals=(root.match(/<(?:canvas|svg)\b/gi)||[]).length;
 const taken=new Set<string>();
 function add(img:string,caption:string,insideFigure:boolean){
  const raw=imgSource(img);
  const inline=raw.length<=4_000_000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(raw);
  const resolved=inline?raw:(raw&&safeDocumentUrl(raw,page));
  if(!resolved||taken.has(resolved)){if(raw&&/\.svg(?:[?#]|$)/i.test(raw))unsupportedVisuals++;return;}
  if(!inline&&!isPhotoFormat(resolved)){unsupportedVisuals++;return;}
  if(/(?:logo|icon|avatar|tracking|pixel|spacer|banner|social|favicon|emoji)/i.test(resolved+' '+attribute(img,'class')))return;
  const width=Number(attribute(img,'width')||0),height=Number(attribute(img,'height')||0);
  if((width>0&&width<140)||(height>0&&height<90))return;
  const alt=attribute(img,'alt'),title=attribute(img,'title');
  const label=(caption+' '+alt+' '+title).trim().slice(0,250);
  let score=(insideFigure?5:0)+(CAPTION_RX.test(label)?7:0)+(width>=350?2:0)+(label?1:0);
  if(!label&&!insideFigure)score-=5;
  taken.add(resolved);figures.push({url:resolved,caption:label||'Figure from official publication',score});
 }
 for(const m of root.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure\s*>/gi)){
  const content=m[0],caption=normalizeText(content.match(/<figcaption\b[^>]*>[\s\S]*?<\/figcaption>/i)?.[0]||'');
  for(const img of content.match(/<img\b[^>]*>/gi)||[])add(img,caption,true);
 }
 for(const img of root.match(/<img\b[^>]*>/gi)||[])add(img,'',false);
 figures.sort((a,b)=>b.score-a.score);
 return {figures:figures.slice(0,max),unsupportedVisuals,candidateCount:figures.length};
}
