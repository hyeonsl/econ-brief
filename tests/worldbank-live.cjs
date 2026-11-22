const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const f=path.resolve(__dirname,'../src/lib/sources.ts');
const js=ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const m=new Module(f,module);m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));m._compile(js,f);
const {AGENCIES,fetchChannel}=m.exports;
(async()=>{const a=AGENCIES.find(x=>x.id==='worldbank');let passed=0;
 for(const c of a.channels){try{
  const docs=await fetchChannel(a,c);
  if(docs.length===0)throw Error('no matching publications');
  for(const x of docs)if(!x.url.startsWith('https://')||!x.title||!x.date)throw Error('invalid document metadata');
  passed++;
  console.log('PASS',c.id,'articles',docs.length,'first',JSON.stringify({date:docs[0].date,title:docs[0].title,pdf:!!docs[0].pdfUrl}).slice(0,350));
 }catch(e){console.error('FAIL',c.id,String(e));process.exitCode=1;}}
 console.log('WORLDBANK_LIVE_CHANNELS',passed,'/',a.channels.length);
})();