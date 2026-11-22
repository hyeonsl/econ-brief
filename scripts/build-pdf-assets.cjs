const esbuild=require('esbuild');
const fs=require('node:fs'),path=require('node:path');
(async()=>{
 const base=path.join(__dirname,'..','node_modules','pdfjs-dist','build');
 const options={bundle:true,minify:true,platform:'browser',target:['chrome105'],write:false,logLevel:'warning',legalComments:'none'};
 const main=(await esbuild.build({...options,entryPoints:[path.join(base,'pdf.mjs')],format:'iife',globalName:'pdfjsLib'})).outputFiles[0].text;
 const worker=(await esbuild.build({...options,entryPoints:[path.join(base,'pdf.worker.mjs')],format:'esm'})).outputFiles[0].text;
 const target=path.join(__dirname,'..','src','lib','pdf-generated.ts');
 fs.writeFileSync(target,'// Generated from pdfjs-dist (Apache-2.0) by scripts/build-pdf-assets.cjs. Do not edit.\nexport const PDFJS_MAIN='+JSON.stringify(main)+';\nexport const PDFJS_WORKER='+JSON.stringify(worker)+';\n');
 console.log('Generated',target,'mainKB',Math.round(main.length/1024),'workerKB',Math.round(worker.length/1024));
})().catch(e=>{console.error(e);process.exitCode=1});
