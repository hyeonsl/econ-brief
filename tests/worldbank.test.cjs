const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const file=path.resolve(__dirname,'../src/lib/sources.ts');
const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));mod._compile(js,file);
const {AGENCIES,parseWorldBankDocuments,fetchChannel}=mod.exports;
const wb=AGENCIES.find(a=>a.id==='worldbank');
const fixture={total:2,documents:{D123:{id:'D123',docty:'Policy Research Working Paper',display_title:'Inflation &amp; Growth',docdt:'2026-11-20T05:00:00Z',url:'http://documents.worldbank.org/curated/en/123',pdfurl:'https://documents.worldbank.org/curated/en/123/pdf/paper.pdf',abstracts:{'cdata!':'This paper analyzes inflation dynamics.'}},D456:{id:'D456',docty:'Loan Agreement',display_title:'Loan agreement',docdt:'2026-11-20T05:00:00Z',url:'http://documents.worldbank.org/curated/en/456'},facets:{docty:['x']}}};
test('World Bank contributes exactly three type-specific free official API channels',()=>{
 assert.ok(wb);assert.equal(wb.short,'World Bank');assert.equal(wb.channels.length,3);
 for(const ch of wb.channels){assert.equal(ch.format,'worldbank');assert.ok(ch.docType);assert.match(ch.url,/^https:\/\/search\.worldbank\.org\/api\/v3\/wds$/);}
});
test('World Bank documents normalize titles, abstract, date, HTTPS permalink and official PDF',()=>{
 const articles=parseWorldBankDocuments(fixture,wb,wb.channels[0]);
 assert.equal(articles.length,1);
 const a=articles[0];assert.equal(a.id,'worldbank:working:D123');assert.equal(a.title,'Inflation & Growth');
 assert.equal(a.url,'https://documents.worldbank.org/curated/en/123');assert.match(a.pdfUrl,/\.pdf$/);
 assert.ok(a.pdfUrl.startsWith('https://documents1.worldbank.org/'));
 assert.equal(a.description,'This paper analyzes inflation dynamics.');assert.equal(a.date,'2026-11-20T05:00:00.000Z');
 assert.equal(a.author,'World Bank');
});
test('World Bank parser excludes malformed, non-official and wrong-category records',()=>{
 const data={documents:{D1:{docty:'Policy Research Working Paper',display_title:'Injected link',url:'https://untrusted.example.com/article',pdfurl:'https://untrusted.example.com/file.pdf'},D2:{docty:'Policy Research Working Paper',display_title:'Valid metadata',url:'',pdfurl:'https://documents1.worldbank.org/curated/en/55.pdf'},D3:{docty:'Country Economic Memorandum',display_title:'Wrong category',url:'https://documents.worldbank.org/example'}}};
 const papers=parseWorldBankDocuments(data,wb,wb.channels[0]);assert.equal(papers.length,1);
 assert.equal(papers[0].id,'worldbank:working:D2');assert.ok(papers[0].url.startsWith('https://documents1.worldbank.org'));
});
test('World Bank fetch applies exact document type and end-date, without an API key',async()=>{
 const previous=global.fetch;
 let request='';
 global.fetch=async(url)=>{request=String(url);return {ok:true,json:async()=>fixture};};
 try{const list=await fetchChannel(wb,wb.channels[0]);assert.equal(list.length,1);const u=new URL(request);
 assert.equal(u.searchParams.get('format'),'json');assert.equal(u.searchParams.get('rows'),'30');
 assert.equal(u.searchParams.get('docty_exact'),'Policy Research Working Paper');
 assert.match(u.searchParams.get('enddate'),/^\d{4}-\d{2}-\d{2}$/);
 assert.ok(!u.searchParams.has('api_key')&&!u.searchParams.has('key'));
 }finally{global.fetch=previous;}
});
