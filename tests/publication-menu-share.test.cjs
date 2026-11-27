const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function load(file,overrides={}){
 const full=path.join(root,file);
 const js=ts.transpileModule(read(file),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React}}).outputText;
 const mod=new Module(full,module);
 mod.filename=full;mod.paths=Module._nodeModulePaths(path.dirname(full));
 const normal=mod.require.bind(mod);
 mod.require=name=>Object.prototype.hasOwnProperty.call(overrides,name)?overrides[name]:normal(name);
 mod._compile(js,full);
 return mod.exports;
}
const links=load('src/lib/document-links.ts',{'./sources':{cleanFeedText:s=>s}});
const {publicationSharePayload}=load('src/lib/share-publication.ts',{'./document-links':links});
const {articleMenuPosition,ARTICLE_MENU_WIDTH,ARTICLE_MENU_HEIGHT}=load('src/ui/article-actions-menu.tsx',{
 react:{},'react-native':{},'@expo/vector-icons':{},'./scaled-text':{},'../lib/i18n':{t:()=>''}
});
test('Share payload includes publication title and the HTTPS source, not a local file',()=>{
 const payload=publicationSharePayload({title:'BOK Economic Outlook',url:'https://www.bok.or.kr/research?id=100'});
 assert.equal(payload.title,'BOK Economic Outlook');
 assert.equal(payload.url,'https://www.bok.or.kr/research?id=100');
 assert.equal(payload.message,'BOK Economic Outlook\nhttps://www.bok.or.kr/research?id=100');
});
test('PDF URL can be shared if the article link is missing or invalid',()=>{
 assert.equal(publicationSharePayload({title:'PDF',url:'',pdfUrl:'https://www.bis.org/abc.pdf'}).url,'https://www.bis.org/abc.pdf');
});
test('Share rejects unsupported and local URLs',()=>{
 for(const url of ['javascript:alert(1)','file:///sdcard/secret.pdf','http://example.com','https://127.0.0.1/private','https://localhost/private']){
  assert.equal(publicationSharePayload({title:'Test',url}),null,url);
 }
});
test('Dropdown stays on screen horizontally and opens above bottom rows',()=>{
 assert.equal(ARTICLE_MENU_WIDTH,208);
 assert.equal(ARTICLE_MENU_HEIGHT,155);
 const upper=articleMenuPosition(300,200,34,30,360,800);
 assert.ok(upper.left>=8&&upper.left+ARTICLE_MENU_WIDTH<=360-8);
 assert.equal(upper.top,236);
 const lower=articleMenuPosition(308,750,32,29,360,800);
 assert.equal(lower.top,750-ARTICLE_MENU_HEIGHT-6);
 assert.ok(lower.top>0&&lower.top+ARTICLE_MENU_HEIGHT<800);
});
test('Ellipsis uses an anchored compact action menu, not a blocking Alert dialog',()=>{
 const row=read('src/ui/article-row.tsx'),menu=read('src/ui/article-actions-menu.tsx'),app=read('src/app/index.tsx'),list=read('src/ui/article-list.tsx');
 assert.match(row,/ref=\{moreRef\}/);
 assert.match(row,/measureInWindow/);
 assert.match(row,/<ArticleActionsMenu visible=\{menuVisible\}/);
 assert.match(menu,/position:'absolute',left,top,width:ARTICLE_MENU_WIDTH/);
 assert.match(menu,/onRequestClose=\{onClose\}/);
 assert.match(menu,/t\(locale,'sharePublication'\)/);
 assert.match(menu,/t\(locale,'officialOpen'\)/);
 assert.match(menu,/t\(locale,bookmarked\?'cancelSave':'bookmark'\)/);
 assert.doesNotMatch(app,/const moreOptions=\(a:Article\)=>\{\s*Alert\.alert/);
 assert.match(list,/onOriginal:\(a:Article\)=>void;onShare:\(a:Article\)=>void/);
});
test('Native share sheet is available in list, details and PDF/web viewer',()=>{
 const app=read('src/app/index.tsx'),reader=read('src/ui/original-reader.tsx');
 assert.match(app,/await Share\.share\(Platform\.OS==='ios'/);
 assert.match(app,/onShare:a=>\{void sharePublication\(a\);\}/);
 assert.match(app,/onShare=\{\(\)=>void sharePublication\(reader\.article\)\}/);
 assert.match(app,/onPress=\{\(\)=>void sharePublication\(detail\)\}/);
 assert.match(reader,/onShare:\(\)=>void/);
 assert.match(reader,/onPress=\{onShare\}/);
});
test('Reader AI is four-point star with no AI caption; PDF and Web buttons are neutral',()=>{
 const reader=read('src/ui/original-reader.tsx');
 assert.match(reader,/<MaterialCommunityIcons name="star-four-points-outline" size=\{24\} color=\{p\.text\}/);
 assert.doesNotMatch(reader,/<Text[^>]*>AI<\/Text>/);
 assert.match(reader,/<Feather name="globe" size=\{19\} color=\{p\.text\}/);
 assert.match(reader,/<Feather name="file" size=\{19\} color=\{p\.text\}/);
 assert.match(reader,/>Web<\/Text>/);
 assert.match(reader,/>PDF<\/Text>/);
});
