import {Directory,File,FileMode,Paths} from 'expo-file-system';
import type {Article} from './sources';
import {db} from './storage';
import {discoverPdfUrl,extractReadablePage,looksLikePdfUrl,safeDocumentUrl,stableFilename} from './document-links';

export type OfflineOriginal={articleId:string;kind:'pdf'|'page';filename:string;sourceUrl:string;savedAt:string;size:number};
type RecordRow={article_id:string;kind:string;filename:string;source_url:string;saved_at:string;byte_size:number};
export const MAX_PDF_BYTES=60*1024*1024;
export const MAX_HTML_CHARS=2*1024*1024;
const pending=new Map<string,Promise<OfflineOriginal>>();
const directory=()=>new Directory(Paths.document,'econbrief-originals');
const fileFor=(filename:string)=>new File(directory(),filename);
function asOriginal(row:RecordRow):OfflineOriginal{
 return {articleId:row.article_id,kind:row.kind==='pdf'?'pdf':'page',filename:row.filename,sourceUrl:row.source_url,savedAt:row.saved_at,size:row.byte_size};
}
export function offlineFile(original:OfflineOriginal){return fileFor(original.filename);}
export async function getOfflineOriginal(articleId:string):Promise<OfflineOriginal|null>{
 const row=await (await db()).getFirstAsync<RecordRow>('SELECT article_id,kind,filename,source_url,saved_at,byte_size FROM offline_documents WHERE article_id=?',articleId);
 if(!row)return null;
 const file=fileFor(row.filename);
 if(!file.exists||file.size===0){
  await (await db()).runAsync('DELETE FROM offline_documents WHERE article_id=?',articleId);
  return null;
 }
 return asOriginal(row);
}
async function recordOriginal(article:Article,kind:OfflineOriginal['kind'],filename:string,sourceUrl:string){
 const file=fileFor(filename);
 const record:OfflineOriginal={articleId:article.id,kind,filename,sourceUrl,savedAt:new Date().toISOString(),size:file.size};
 await (await db()).runAsync('INSERT OR REPLACE INTO offline_documents(article_id,kind,filename,source_url,saved_at,byte_size) VALUES(?,?,?,?,?,?)',record.articleId,record.kind,record.filename,record.sourceUrl,record.savedAt,record.size);
 return record;
}
async function pageResponse(url:string){
 const abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(),18000);
 try{
  const response=await fetch(url,{signal:abort.signal,headers:{Accept:'text/html,application/xhtml+xml,application/pdf;q=0.8'}});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const type=(response.headers.get('content-type')||'').toLowerCase();
  if(type.includes('pdf'))return {pdfUrl:url,html:''};
  if(type&&!type.includes('html')&&!type.includes('text/plain'))throw new Error('Unsupported original content-type: '+type);
  const contentLength=Number(response.headers.get('content-length')||0);
  if(contentLength>MAX_HTML_CHARS*2)throw new Error('Original HTML is too large for offline capture.');
  const html=await response.text();
  if(html.length>MAX_HTML_CHARS)throw new Error('Original HTML is too large for offline capture.');
  return {pdfUrl:discoverPdfUrl(html,url),html};
 }finally{clearTimeout(timer);}
}
async function downloadPdf(article:Article,url:string,onProgress?:(loaded:number,total:number)=>void){
 if(Paths.availableDiskSpace<MAX_PDF_BYTES+15*1024*1024)throw new Error('Not enough free storage for a PDF.');
 const folder=directory();
 folder.create({idempotent:true,intermediates:true});
 const name=stableFilename(article.id,'pdf');
 const file=fileFor(name);
 if(file.exists)file.delete();
 const abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(),90000);
 try{
  const downloaded=await File.downloadFileAsync(url,file,{signal:abort.signal,onProgress:({bytesWritten,totalBytes})=>{
   onProgress?.(bytesWritten,totalBytes);
   if(bytesWritten>MAX_PDF_BYTES||totalBytes>MAX_PDF_BYTES)abort.abort();
  }});
  if(!downloaded.exists||downloaded.size<9||downloaded.size>MAX_PDF_BYTES)throw new Error('PDF is empty or exceeds the 60 MB offline limit.');
  const handle=downloaded.open(FileMode.ReadOnly);
  let header:Uint8Array;
  try{header=await handle.readBytes(16);}finally{handle.close();}
  const marker=Array.from(header).map(b=>String.fromCharCode(b)).join('');
  if(!marker.startsWith('%PDF-'))throw new Error('Official link did not return a valid PDF.');
  return recordOriginal(article,'pdf',name,url);
 }catch(e){if(file.exists)file.delete();throw e;}
 finally{clearTimeout(timer);}
}
async function saveWebpage(article:Article,html:string,url:string){
 const text=extractReadablePage(html);
 if(text.length<160)throw new Error('No accessible original article text to cache.');
 if(text.length>300000)throw new Error('Original webpage text exceeds offline capture limit.');
 const folder=directory();folder.create({idempotent:true,intermediates:true});
 const name=stableFilename(article.id,'txt');
 const file=fileFor(name);
 await file.write(text);
 try{return await recordOriginal(article,'page',name,url);}
 catch(e){if(file.exists)file.delete();throw e;}
}
async function doSaveOriginal(article:Article,onProgress?:(loaded:number,total:number)=>void):Promise<OfflineOriginal>{
 const existing=await getOfflineOriginal(article.id);
 // A readable text fallback must not prevent a later available PDF from replacing it.
 if(existing&&!(existing.kind==='page'&&article.pdfUrl))return existing;
 const page=safeDocumentUrl(article.url);
 if(!page)throw new Error('Official source URL is not a secure HTTPS address.');
 const directPdf=article.pdfUrl&&safeDocumentUrl(article.pdfUrl,page);
 let html='';
 let candidate=directPdf||(looksLikePdfUrl(page)?page:undefined);
 if(!candidate){
  const landing=await pageResponse(page);
  candidate=landing.pdfUrl;html=landing.html;
 }
 let pdfError:unknown;
 if(candidate){
  try{
   const pdf=await downloadPdf(article,candidate,onProgress);
   // Replace obsolete text snapshots when the official PDF becomes available.
   if(existing?.kind==='page'){
    try{const previous=fileFor(existing.filename);if(previous.exists)previous.delete();}catch{}
   }
   return pdf;
  }catch(e){pdfError=e;}
 }
 if(!html&&!looksLikePdfUrl(page)){
  try{const landing=await pageResponse(page);html=landing.html;}catch(e){if(!pdfError)pdfError=e;}
 }
 if(html){
  try{return await saveWebpage(article,html,page);}
  catch(e){if(!pdfError)pdfError=e;}
 }
 throw pdfError instanceof Error?pdfError:new Error('Official PDF or readable webpage could not be saved.');
}
export async function findPublicationPdf(article:Article):Promise<string|undefined>{
 const page=safeDocumentUrl(article.url);
 if(!page)throw new Error('Official source URL is not a secure HTTPS address.');
 const specified=article.pdfUrl&&safeDocumentUrl(article.pdfUrl,page);
 if(specified)return specified;
 if(looksLikePdfUrl(page))return page;
 const response=await pageResponse(page);
 return response.pdfUrl;
}
export function saveOfflineOriginal(article:Article,onProgress?:(loaded:number,total:number)=>void):Promise<OfflineOriginal>{
 const running=pending.get(article.id);
 if(running)return running;
 const job=doSaveOriginal(article,onProgress).finally(()=>pending.delete(article.id));
 pending.set(article.id,job);
 return job;
}
export async function removeOfflineOriginal(articleId:string){
 const original=await getOfflineOriginal(articleId);
 if(original){const file=offlineFile(original);if(file.exists)file.delete();}
 await (await db()).runAsync('DELETE FROM offline_documents WHERE article_id=?',articleId);
}
