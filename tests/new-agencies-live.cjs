const fs=require('fs'),path=require('path'),ts=require('typescript'),Module=require('module');
const f=path.resolve(__dirname,'../src/lib/sources.ts'),raw=fs.readFileSync(f,'utf8');
const code=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const m=new Module(f,module);m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));m._compile(code,f);
const {AGENCIES,fetchChannel}=m.exports;
(async()=>{
const agencies=AGENCIES.filter(a=>['boc','rba','snb'].includes(a.id));let successes=0, failures=[];
for(const ag of agencies){for(const c of ag.channels){try{const items=await fetchChannel(ag,c);if(!items.length)throw Error('zero valid entries');if(items.some(i=>!i.title||!i.url.startsWith('https://')))throw Error('invalid parsed item');
console.log('PASS',ag.short,c.id,'articles',items.length,'sample',items[0].title.slice(0,70));successes++;
}catch(e){failures.push(ag.id+'/'+c.id+': '+String(e));console.log('FAIL',ag.short,c.id,String(e))}}}
console.log('NEW_AGENCY_FEEDS',successes+'/'+agencies.reduce((n,a)=>n+a.channels.length,0));if(failures.length){console.error(failures);process.exitCode=1}
})();
