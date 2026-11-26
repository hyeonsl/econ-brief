type PdfAssets={PDFJS_MAIN:string;PDFJS_WORKER:string};
let cachedScripts:{main:string;worker:string}|undefined;
const safeScript=(input:string)=>input.replaceAll('</script','<\\\\/script');
export const MAX_PDF_TEXT_PAGES=240;
export const MAX_PDF_TEXT_CHARS=200000;
// PDF.js (~1.4 MB of source) is loaded on the first PDF summary instead of at app start-up,
// and the escaped script text is reused for later documents.
function scripts(){
 if(!cachedScripts){
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const {PDFJS_MAIN,PDFJS_WORKER}=require('./pdf-generated') as PdfAssets;
  cachedScripts={main:safeScript(PDFJS_MAIN),worker:safeScript(JSON.stringify(PDFJS_WORKER))};
 }
 return cachedScripts;
}
/** PDF.js runs inside an offline, restricted WebView, requesting small file ranges from native Expo FileSystem. */
export function pdfTextHtml(size:number):string{
 const {main,worker}=scripts();
 return `<!doctype html><html><head><meta charset="UTF-8">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline' blob: data:;worker-src blob:;style-src 'unsafe-inline'"></head>
 <body><script>${main}</script><script>
 (function(){
   let transport=null;
   const emit=(data)=>window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify(data));
   window.receiveRange=(start,base64)=>{
    try{
     if(!transport)return;
     const binary=atob(base64);const bytes=new Uint8Array(binary.length);
     for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
     transport.onDataRange(start,bytes);
    }catch(e){emit({kind:'error',message:String(e)});}
   };
   window.failRange=(message)=>emit({kind:'error',message:String(message)});
   function lineText(items){
    let text='',lastY=null;
    for(const token of items){
     if(typeof token.str!=='string'||!token.str)continue;
     const y=Array.isArray(token.transform)?Number(token.transform[5]):null;
     if(text){
      if(token.hasEOL||(lastY!==null&&y!==null&&Math.abs(y-lastY)>4))text+='\\n';
      else if(!/\\s$/.test(text)&&!/^\\s/.test(token.str))text+=' ';
     }
     text+=token.str;
     if(y!==null&&Number.isFinite(y))lastY=y;
    }
    return text.trim();
   }
   (async()=>{
    try{
     pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([${worker}],{type:'text/javascript'}));
     transport=new pdfjsLib.PDFDataRangeTransport(${Number(size)||0},null,false);
     transport.requestDataRange=(start,end)=>emit({kind:'range',start,end});
     const task=pdfjsLib.getDocument({range:transport,rangeChunkSize:65536,disableAutoFetch:true,disableStream:true,isEvalSupported:false});
     transport.transportReady();
     const doc=await task.promise;
     let chars=0,blankPages=0,readPages=0,partial=doc.numPages>${MAX_PDF_TEXT_PAGES};
     emit({kind:'started',totalPages:doc.numPages});
     for(let page=1;page<=Math.min(doc.numPages,${MAX_PDF_TEXT_PAGES});page++){
      const p=await doc.getPage(page);
      const c=await p.getTextContent();
      let text=lineText(c.items);
      const available=${MAX_PDF_TEXT_CHARS}-chars;
      if(text.length>available){text=text.slice(0,available);partial=true;}
      if(text.length>0)emit({kind:'page',page,text});
      else blankPages++;
      chars+=text.length;readPages=page;
      p.cleanup();
      if(page%3===0||page===doc.numPages)emit({kind:'progress',page,totalPages:doc.numPages});
      if(chars>=${MAX_PDF_TEXT_CHARS}){partial=page<doc.numPages||partial;break;}
     }
     emit({kind:'complete',totalPages:doc.numPages,readPages,blankPages,chars,partial});
     await task.destroy();
    }catch(e){emit({kind:'error',message:String(e&&e.message||e).slice(0,300)});}
   })();
 })();
 </script></body></html>`;
}
