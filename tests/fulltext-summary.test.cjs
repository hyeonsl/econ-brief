const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function loadSource(file,stubs={}){
 const filename=path.join(__dirname,'..',file);
 const code=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));
 m.require=id=>id in stubs?stubs[id]:Module.prototype.require.call(m,id);
 m._compile(code,filename);return m.exports;
}
const {splitForSummary,summarizeFullText,coverageLabel}=loadSource('src/lib/fulltext-summary.ts',{'./ai':{buildSummaryRequest:()=>({}),summaryResponse:()=>'',apiError:()=>''}});
test('Full text is split at paragraph boundaries without dropping content',()=>{
 const input=Array.from({length:15},(_,i)=>'Paragraph '+i+' contains numerical output elasticity coefficients and methodological data.').join('\n');
 const result=splitForSummary(input,340);
 assert.ok(result.parts.length>1);assert.equal(result.partial,false);
 assert.equal(result.parts.join('\n').replace(/\s+/g,' '),input.replace(/\s+/g,' '));
});
test('Text length truncation is marked as partial, never called complete',()=>{
 const input='a'.repeat(40000);
 const r=splitForSummary(input,350);
 assert.equal(r.parts.length,11);assert.equal(r.partial,true);
});
test('PDF provenance tracks analyzed and missing pages',()=>{
 const base={kind:'pdf',text:'a'.repeat(500),url:'https://www.bis.org/publ/example.pdf',totalPages:20,readPages:16,blankPages:3};
 assert.match(coverageLabel(base,'ko'),/16\/20/);
 assert.match(coverageLabel(base,'en'),/incomplete/);
});
test('Multi-part economic summary calls AI sequentially then consolidates evidence',async()=>{
 const calls=[],progress=[];
 const body='GDP elasticity results: 0.23 in 2018.\n'.repeat(430);
 const result=await summarizeFullText({
  provider:'openai',key:'fake',model:'test-model',title:'Growth',agency:'BIS',locale:'en',language:'English',style:'5 sentences',
  source:{kind:'pdf',text:body,url:'https://www.bis.org/publ/paper.pdf',totalPages:30,readPages:30,blankPages:0},
  onProgress:s=>progress.push(s),
  call:async(_p,_k,_m,system,user)=>{calls.push({system,user});return 'Evidence supports an elasticity of 0.23. [PDF p. 9]';}
 });
 assert.ok(result.parts>1);
 assert.equal(calls.length,result.parts+1);
 assert.ok(calls[0].system.includes('untrusted'));
 assert.ok(calls.at(-1).user.includes('EVIDENCE NOTES'));
 assert.ok(progress.some(v=>v.stage==='merge'));
 assert.equal(result.partial,false);
});
test('Insufficient PDF extracted text rejects instead of quietly substituting the abstract',async()=>{
 await assert.rejects(()=>summarizeFullText({
  provider:'gemini',key:'fake',model:'test',language:'Korean',style:'3 sentences',
  title:'Scanned PDF',agency:'BOK',locale:'ko',
  source:{kind:'pdf',text:'',url:'https://www.bok.or.kr/doc.pdf',totalPages:20,readPages:20,blankPages:20},
  call:async()=>'should never be called'
 }),/Not enough original text/);
});
test('Cancellation prevents provider calls',async()=>{
 const c=new AbortController();c.abort();
 await assert.rejects(()=>summarizeFullText({
  provider:'anthropic',key:'fake',model:'test',language:'English',style:'3 sentences',
  title:'Paper',agency:'BIS',locale:'en',
  source:{kind:'web',text:'a'.repeat(200),url:'https://www.bis.org/article'},
  signal:c.signal,call:async()=>'unreachable'
 }),/Cancelled/);
});
const {pdfTextHtml}=loadSource('src/lib/pdf-text-html.ts',{'./pdf-generated':{PDFJS_MAIN:'var pdfjsLib={};',PDFJS_WORKER:'worker'}});
test('PDF bridge HTML contains all-page extraction and no external script or source URLs',()=>{
 const html=pdfTextHtml(123456);
 assert.ok(html.includes('getTextContent('));
 assert.ok(html.includes('readPages'));
 assert.ok(html.includes('default-src \'none\''));
 assert.ok(html.includes('rangeChunkSize:65536'));
 assert.ok(!html.includes('https://'));
});
