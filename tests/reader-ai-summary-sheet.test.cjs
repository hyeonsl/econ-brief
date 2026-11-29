const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const file=name=>fs.readFileSync(path.join(root,name),'utf8');

test('Korean Recent tab is localized without changing the English label',()=>{
 const i18n=file('src/lib/i18n.ts');
 assert.match(i18n,/today:\['최근','Recent'\]/);
 assert.match(i18n,/aiSummarySheet:\['AI 요약','AI summary'\]/);
});

test('PDF and Web share an accessible AI summary action at the top bar',()=>{
 const reader=file('src/ui/original-reader.tsx');
 assert.match(reader,/onAiSummary:\(\)=>void/);
 assert.match(reader,/onPress=\{onAiSummary\}/);
 assert.match(reader,/accessibilityLabel=\{english\?'Generate AI summary':'AI 요약 생성'\}/);
 assert.match(reader,/<AiSparklesIcon size=\{22\} color=\{p\.text\}\/>/);
 assert.doesNotMatch(reader,/AI<\/Text>/);
 const start=reader.indexOf('<TopBar title={pdf?');
 const end=reader.indexOf("mode==='loading'?",start);
 assert.ok(start>0&&end>start);
 const header=reader.slice(start,end);
 assert.ok(header.indexOf('onPress={onShare}')<header.indexOf('onPress={onBookmark}'));
 assert.ok(header.indexOf('onPress={onBookmark}')<header.indexOf('onPress={onAiSummary}'));
 assert.ok(header.includes('onPress={onOpenWeb}'));
 assert.ok(header.includes('onPress={onOpenPdf}'));
});

test('Summary sheet slides from bottom, supports drag-to-dismiss and scrollable text and cancel',()=>{
 const panel=file('src/ui/ai-summary-sheet.tsx');
 assert.match(panel,/Modal visible=\{visible\} transparent animationType="slide"/);
 assert.match(panel,/PanResponder\.create/);
 assert.match(panel,/g\.dy>105\|\|g\.vy>1\.1/);
 assert.match(panel,/onRequestClose=\{onClose\}/);
 assert.match(panel,/<ScrollView style=\{\{flex:1\}\}/);
 assert.match(panel,/selectable style=\{\{color:p.text/);
 assert.match(panel,/onPress=\{busy\?onCancel:onGenerate\}/);
 assert.match(panel,/summary\?'aiAgain':'aiGenerate'/);
});

test('Reader AI button reuses original PDF/web vision summarizer, provider preferences, existing cache',()=>{
 const main=file('src/app/index.tsx');
 assert.match(main,/onAiSummary=\{\(\)=>void openReaderSummary\(\)\}/);
 assert.match(main,/const openReaderSummary=async\(\)=>/);
 assert.match(main,/setSummarySheet\(true\)/);
 assert.match(main,/readSummary\(article\.id,prefs\.aiProvider,fullTextCacheModel\(\)\)/);
 assert.match(main,/if\(cached\)\{setSummary\(cached\);return;\}/);
 assert.match(main,/void summaryAction\(article\)/);
 assert.match(main,/const summaryAction=async\(articleOverride\?:Article\)=>/);
 assert.match(main,/const article=articleOverride\|\|detail/);
 assert.match(main,/writeSummary\(article\.id,provider\+':'\+fullTextCacheModel\(\),body\)/);
 assert.match(main,/preparePdfForVision\(original,provider\)/);
 assert.match(main,/prepareWebVisuals\(original\.sourceUrl,controller\.signal\)/);
 assert.match(main,/onCancel=\{cancelSummary\}/);
});

test('Preview extracted text button and its state/handler are gone',()=>{
 const main=file('src/app/index.tsx');
 assert.doesNotMatch(main,/previewOriginalText|setSourcePreview|sourcePreview|aiPreview'\)/);
 assert.match(main,/onPress=\{aiBusy\?cancelSummary:\(\)=>void summaryAction\(\)\}/);
});

test('Reader summary panel preserves the underlying PDF/web reader and cancels obsolete work on exit',()=>{
 const main=file('src/app/index.tsx');
 assert.match(main,/const overlay=reader\?<OriginalReader/);
 assert.match(main,/AiSummarySheet visible=\{summarySheet&&!!summarySheetArticle\}/);
 assert.match(main,/onBack=\{\(\)=>\{cancelSummary\(\);summarySheetRequest\.current\+=1;setSummarySheet\(false\);readerRequest\.current\+=1;setReader\(null\);\}\}/);
 assert.match(main,/summarySheetRequest\.current\+=1;\s*const token=\+\+readerRequest.current;/);
 assert.match(main,/if\(token!==summaryToken\.current\)return;/);
});
