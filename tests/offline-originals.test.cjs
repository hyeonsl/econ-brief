const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const file=path.resolve(__dirname,'../src/lib/document-links.ts');
const compiled=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod=new Module(file,module);
mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
mod.require=(id)=>id==='./sources'?{cleanFeedText:(value)=>value.replace(/<[^>]*>/g,' ').trim()}:Module.prototype.require.call(mod,id);
mod._compile(compiled,file);
const {safeDocumentUrl,looksLikePdfUrl,discoverPdfUrl,extractReadablePage,stableFilename}=mod.exports;
test('Absolute and relative secure PDF URLs are recognized',()=>{
 assert.equal(safeDocumentUrl('/files/my-paper.pdf','https://www.bis.org/research'), 'https://www.bis.org/files/my-paper.pdf');
 assert.equal(safeDocumentUrl('http://example.com/a.pdf'),undefined);
 assert.equal(safeDocumentUrl('https://localhost/private.pdf'),undefined);
 assert.equal(safeDocumentUrl('https://127.0.0.1/file.pdf'),undefined);
 assert.ok(looksLikePdfUrl('https://www.bis.org/documents/working-paper.pdf?x=1'));
 assert.ok(!looksLikePdfUrl('https://www.bis.org/publ/index.htm'));
});
test('Meta citation_pdf_url takes priority over unrelated PDF anchors',()=>{
 const src='<html><head><meta name="citation_pdf_url" content="/paper/official.pdf"/></head><body><a href="https://other.site/older.pdf">other</a></body></html>';
 assert.equal(discoverPdfUrl(src,'https://www.bis.org/paper/123'),'https://www.bis.org/paper/official.pdf');
});
test('Fallback PDF links use same institutional domain when possible',()=>{
 const src='<a href="https://external.example.org/cover.pdf">Other</a><a href="./report.pdf">Full Text PDF</a>';
 assert.equal(discoverPdfUrl(src,'https://www.bankofcanada.ca/article/view'),'https://www.bankofcanada.ca/article/report.pdf');
});
test('Page extraction never embeds scripts, forms, SVG or HTML markup',()=>{
 const src='<html><head><title>Inflation report</title></head><body><nav>Menu</nav><article><h1>Inflation report</h1><p>Inflation expectations can affect house prices and mortgage demand in a changing economy.</p><p>Research analyzes surveys and datasets, compares consumer price expectations and findings in five countries.</p><p>Policy effects reflect monetary and fiscal decisions for households and investors.</p><script>alert("x")</script><form>password</form></article></body></html>';
 const text=extractReadablePage(src);
 assert.ok(text.includes('Inflation expectations'));
 assert.ok(!text.includes('alert('));
 assert.ok(!text.includes('password'));
 assert.ok(!text.includes('<p>'));
});
test('Cache filenames are deterministic and do not expose URL paths',()=>{
 assert.equal(stableFilename('bis:research:https://www.bis.org/publ/abc','pdf'),stableFilename('bis:research:https://www.bis.org/publ/abc','pdf'));
 assert.ok(/^[a-f0-9]{16}\.pdf$/.test(stableFilename('korean 한글 연구', 'pdf')));
 assert.notEqual(stableFilename('research A','txt'),stableFilename('research B','txt'));
});
