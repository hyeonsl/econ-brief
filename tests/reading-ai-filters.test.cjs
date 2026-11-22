const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
function load(relative){const file=path.resolve(__dirname,'..',relative),js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));mod._compile(js,file);return mod.exports;}
const {cleanFeedText,formatAbstractForReading}=load('src/lib/sources.ts');
const {toggleFilter,activeFilter,isAllSelected}=load('src/lib/filters.ts');
const {buildSummaryRequest,summaryResponse,normalizeProvider,apiError}=load('src/lib/ai.ts');
test('RSS paragraph and break tags preserve visible line breaks after escaping',()=>{
 assert.equal(cleanFeedText('&amp;lt;p&amp;gt;First paragraph.&amp;lt;/p&amp;gt;&amp;lt;p&amp;gt;Second paragraph.&amp;lt;br/&amp;gt;Line two.&amp;lt;/p&amp;gt;'),'First paragraph.\n\nSecond paragraph.\nLine two.');
 assert.equal(cleanFeedText('Line one\r\nLine two'),'Line one\nLine two');
});
test('Cached long abstracts gain sentence-boundary paragraph breaks',()=>{
 const raw='This study analyzes international monetary policy and price pressures in several regions. It reviews recent economic studies and assesses inflation dynamics with extensive data from central banks. The results show how supply-chain shocks change real interest rates and output. Policymakers therefore consider regional differences and uncertainty about long-run inflation expectations.';
 const out=formatAbstractForReading(raw);
 assert.ok(out.includes('\n\n'));
 assert.equal(out.replace(/\s+/g,' ').trim(),raw);
});
test('Filter chips: empty and all checked show all, partial is inclusive multi-select',()=>{
 const choices=['issue','research','outlook'];
 assert.deepEqual(activeFilter([],choices),[]);
 assert.deepEqual(activeFilter(['issue','research','outlook'],choices),[]);
 assert.deepEqual(activeFilter(['issue'],choices),['issue']);
 assert.deepEqual(activeFilter(['issue','outlook'],choices),['issue','outlook']);
 assert.deepEqual(toggleFilter(['issue'],'issue'),[]);
 assert.deepEqual(toggleFilter(['issue'],'research'),['issue','research']);
 assert.equal(isAllSelected(['issue','research','outlook'],choices),true);
 assert.deepEqual(activeFilter(['removed'],choices),[]);
});
test('AI request builder routes OpenAI to Chat Completions',()=>{
 const q=buildSummaryRequest('openai','oa-key','gpt-4.1-mini','system','user');
 assert.equal(q.url,'https://api.openai.com/v1/chat/completions');
 assert.equal(q.headers.Authorization,'Bearer oa-key');
 assert.equal(JSON.parse(q.body).messages[1].content,'user');
 assert.equal(summaryResponse('openai',{choices:[{message:{content:'Summary'}}]}),'Summary');
});
test('AI request builder routes Anthropic to Messages and handles text blocks',()=>{
 const q=buildSummaryRequest('anthropic','anth-key','claude-sonnet-5','system','user');
 assert.equal(q.url,'https://api.anthropic.com/v1/messages');
 assert.equal(q.headers['x-api-key'],'anth-key');
 assert.equal(JSON.parse(q.body).messages[0].content,'user');
 assert.equal(summaryResponse('anthropic',{content:[{type:'text',text:'A'},{type:'text',text:'B'}]}),'A\n\nB');
});
test('AI request builder routes Gemini to generateContent, parses text and errors',()=>{
 const q=buildSummaryRequest('gemini','google-key','gemini-3.5-flash','system','user');
 assert.match(q.url,/generateContent$/);
 assert.equal(q.headers['x-goog-api-key'],'google-key');
 assert.equal(JSON.parse(q.body).contents[0].parts[0].text,'user');
 assert.equal(summaryResponse('gemini',{candidates:[{content:{parts:[{text:'Result'}]}}]}),'Result');
 assert.equal(apiError({error:{message:'bad model'}},400),'bad model');
 assert.equal(normalizeProvider('mismatched'),'openai');
});
