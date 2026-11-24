const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const root=path.join(__dirname,'..');
function load(relative,inject={}){
 const file=path.join(root,relative),mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
 const old=mod.require.bind(mod);mod.require=name=>inject[name]||old(name);
 mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,file);
 return mod.exports;
}
const sources=load('src/lib/sources.ts'),news=load('src/lib/news.ts',{'./sources':sources});
async function check(s){
 const {items,errors}=await news.fetchNewsSource(s);
 const valid=items.filter(a=>a.title&&a.url.startsWith('https://')).length;
 console.log(JSON.stringify({id:s.id,items:items.length,valid,errors,first:items[0]&&{title:items[0].title.slice(0,80),url:items[0].url}}));
}
(async()=>{
 for(const src of news.NEWS_SOURCES)await check(src);
 const g=await news.fetchGoogleNews(['inflation'],'en');console.log(JSON.stringify({id:'google',items:g.items.length,errors:g.errors,first:g.items[0]?.url}));
})().catch(e=>{console.error(e);process.exitCode=1});
