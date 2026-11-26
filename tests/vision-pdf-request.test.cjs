const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const sourcePath=path.join(__dirname,'../src/lib/vision-ai.ts');
const m=new Module(sourcePath,module);
m.filename=sourcePath;m.paths=Module._nodeModulePaths(path.dirname(sourcePath));
const originalRequire=m.require.bind(m);
m.require=name=>name==='./ai'?{apiError:(json,status)=>json?.error?.message||'HTTP '+status}:originalRequire(name);
m._compile(ts.transpileModule(fs.readFileSync(sourcePath,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,sourcePath);
const {buildVisionRequest}=m.exports;
const filePart=body=>JSON.parse(body).input.find(item=>item.role==='user').content.find(item=>item.type==='input_file');
test('OpenAI Responses PDF URL is submitted without a filename or file_id',()=>{
 const req=buildVisionRequest('openai','dummy','gpt-4.1-mini','Source instructions',{prompt:'Analyze',pdf:{sourceUrl:'https://bok.or.kr/bok.pdf'}});
 assert.equal(req.url,'https://api.openai.com/v1/responses');
 const part=filePart(req.body);
 assert.deepEqual(part,{type:'input_file',file_url:'https://bok.or.kr/bok.pdf'});
 assert.equal('filename'in part,false);
 assert.equal('file_data'in part,false);
 assert.equal('file_id'in part,false);
});
test('OpenAI Responses inline PDF still carries its filename and data URI',()=>{
 const req=buildVisionRequest('openai','dummy','gpt-4.1-mini','System',{prompt:'Review',pdf:{sourceUrl:'https://bok.or.kr/bok.pdf',data:'JVBERi0xLjQK'}});
 assert.deepEqual(filePart(req.body),{type:'input_file',filename:'publication.pdf',file_data:'data:application/pdf;base64,JVBERi0xLjQK'});
});
test('Anthropic and Gemini PDF request formats remain unchanged',()=>{
 const anthropic=buildVisionRequest('anthropic','dummy','claude-sonnet-5','System',{prompt:'Review',pdf:{sourceUrl:'https://bok.or.kr/bok.pdf'}});
 const doc=JSON.parse(anthropic.body).messages[0].content[0];
 assert.equal(doc.source.type,'url');
 assert.equal(doc.source.url,'https://bok.or.kr/bok.pdf');
 const gemini=buildVisionRequest('gemini','dummy','gemini-3.5-flash','System',{prompt:'Review',pdf:{sourceUrl:'https://bok.or.kr/bok.pdf',data:'JVBERg=='}});
 assert.equal(JSON.parse(gemini.body).contents[0].parts[1].inlineData.mimeType,'application/pdf');
});
