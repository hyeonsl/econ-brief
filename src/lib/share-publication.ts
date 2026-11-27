import type {Article} from './sources';
import {safeDocumentUrl} from './document-links';

/** Share the publication's canonical public URL, not a local cached file or API credentials. */
export function publicationSharePayload(article:Pick<Article,'title'|'url'|'pdfUrl'>):{title:string;message:string;url:string}|null{
 const url=safeDocumentUrl(article.url)||safeDocumentUrl(article.pdfUrl||'');
 if(!url)return null;
 const title=article.title.trim().slice(0,500)||url;
 return {title,message:title+'\n'+url,url};
}
