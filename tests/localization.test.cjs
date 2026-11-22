const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const base=path.join(__dirname,'..');
function load(rel){const f=path.join(base,rel);const js=ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const mod=new Module(f,module);mod.filename=f;mod.paths=Module._nodeModulePaths(path.dirname(f));mod._compile(js,f);return mod.exports;}
const {AGENCIES,parseFeed}=load('src/lib/sources.ts');
const {t,agencyLabel,channelLabel}=load('src/lib/i18n.ts');

test('Seven institutions have localized names and non-empty categories',()=>{
 assert.equal(AGENCIES.length,7);
 for(const a of AGENCIES){assert.ok(a.short);assert.ok(agencyLabel(a,'ko'));assert.ok(agencyLabel(a,'en'));assert.ok(a.channels.length);for(const c of a.channels)assert.ok(channelLabel(c,'en'));}
});
test('Every displayed translation has English and Korean text',()=>{
 const source=fs.readFileSync(path.join(base,'src/lib/i18n.ts'),'utf8');
 assert.equal(t('ko','preferences'),'환경설정');
 assert.equal(t('en','preferences'),'Preferences');
 assert.equal(t('en','offline'),'Offline reading');
 assert.equal(t('en','days',{count:3}),'3 days ago');
 assert.ok(source.includes('addSections'));
});
test('New institution feeds parse RSS 1.0 and RSS 2.0 without server',()=>{
 const agencies=['boc','rba','snb'].map(id=>AGENCIES.find(a=>a.id===id));
 const rdf='<rdf:RDF><item><title>Economic research</title><link>https://research.example.org/paper</link><description>Abstract text.</description><date>2026-11-20</date></item></rdf:RDF>';
 const rss='<rss><channel><item><title>Research report</title><link>https://research.example.org/report</link><description>Policy analysis.</description><pubDate>Fri, 20 Nov 2026 10:00:00 GMT</pubDate></item></channel></rss>';
 for(const a of agencies){assert.equal(parseFeed(rdf,a,a.channels[0]).length,1);assert.equal(parseFeed(rss,a,a.channels[0]).length,1);}
});
