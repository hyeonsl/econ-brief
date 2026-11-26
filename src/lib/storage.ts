import * as SQLite from 'expo-sqlite';
import * as SecureStore from 'expo-secure-store';
import type { Article } from './sources';
import { cleanFeedText } from './sources';
import type { AccentTone } from '../ui/palette';
import type { Locale } from './i18n';
import {DEFAULT_NEWS_SOURCES} from './news';
import {AI_DEFAULT_MODELS,normalizeProvider,type AIProvider} from './ai';
import {WEB_TEXT_ZOOM_DEFAULT,clampWebTextZoom} from './web-text-zoom';

export type ReadingMode='abstract'|'original';
export type Prefs={ readingMode:ReadingMode; agencies:string[]; homeOrder:string[]; channels:Record<string,string[]>; feedAgencies:string[]; feedChannels:Record<string,string[]>; keywords:string[]; aiProvider:AIProvider; aiModel:string; aiModels:Record<AIProvider,string>; aiLanguage:string; aiStyle:string; appearance:'light'|'system'|'dark'; accentTone:AccentTone; language:Locale; showExcerpts:boolean; textSize:'normal'|'large'|'extra'; showThumbnails:boolean; newsSources:string[]; aiCustomFormat:string; webTextZoom:number; webAdBlockEnabled:boolean; webAdBlockExceptions:string[]; webPinchZoomEnabled:boolean; webImageZoomEnabled:boolean; webChartZoomEnabled:boolean };
export const DEFAULT_PREFS:Prefs={
 agencies:['bok','bis','fed','ecb'],homeOrder:['bok','bis','fed','ecb'],
 readingMode:'original',
 channels:{worldbank:['working','country','development'],bok:['issue','outlook','research'],bis:['research'],fed:['feds','ifdp','notes'],ecb:['research','bulletin'],boc:['working','notes','discussion','outlook'],rba:['research','bulletin','stability','outlook'],snb:['research','reports','quarterly']},
 feedAgencies:['bok','bis','fed','ecb'],
 feedChannels:{worldbank:['working','country','development'],bok:['issue','outlook','research'],bis:['research'],fed:['feds','ifdp','notes'],ecb:['research','bulletin'],boc:['working','notes','discussion','outlook'],rba:['research','bulletin','stability','outlook'],snb:['research','reports','quarterly']},
 keywords:['인플레이션','통화정책','inflation','monetary policy'],
 newsSources:[...DEFAULT_NEWS_SOURCES],
 aiProvider:'openai',aiModel:'gpt-4.1-mini',aiModels:{...AI_DEFAULT_MODELS},aiLanguage:'한국어',aiStyle:'핵심 3문장',aiCustomFormat:'', appearance:'dark',accentTone:'orange',language:'ko',showExcerpts:true,showThumbnails:true,textSize:'normal',webTextZoom:WEB_TEXT_ZOOM_DEFAULT,webAdBlockEnabled:true,webAdBlockExceptions:[],webPinchZoomEnabled:true,webImageZoomEnabled:true,webChartZoomEnabled:true
};
let dbPromise:Promise<SQLite.SQLiteDatabase>|undefined;
export async function db(){
 if(!dbPromise)dbPromise=(async()=>{
  const conn=await SQLite.openDatabaseAsync('econbrief.db');
  await conn.execAsync("PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY,value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY,agency TEXT,channel TEXT,title TEXT,description TEXT,url TEXT,date TEXT,author TEXT); CREATE TABLE IF NOT EXISTS bookmarks(id TEXT PRIMARY KEY); CREATE TABLE IF NOT EXISTS summaries(id TEXT PRIMARY KEY,model TEXT,body TEXT);");
  const columns=await conn.getAllAsync<{name:string}>('PRAGMA table_info(items)');
  if(!columns.some(col=>col.name==='imageUrl'))await conn.execAsync('ALTER TABLE items ADD COLUMN imageUrl TEXT;');
  if(!columns.some(col=>col.name==='pdfUrl'))await conn.execAsync('ALTER TABLE items ADD COLUMN pdfUrl TEXT;');
  await conn.execAsync('CREATE TABLE IF NOT EXISTS offline_documents (article_id TEXT PRIMARY KEY, kind TEXT NOT NULL, filename TEXT NOT NULL, source_url TEXT NOT NULL, saved_at TEXT NOT NULL, byte_size INTEGER NOT NULL);');
  await conn.execAsync('CREATE TABLE IF NOT EXISTS news_items (id TEXT PRIMARY KEY,agency TEXT,channel TEXT,title TEXT,description TEXT,url TEXT,date TEXT,author TEXT,imageUrl TEXT,pdfUrl TEXT); CREATE INDEX IF NOT EXISTS idx_news_date ON news_items(date DESC);');
  // Newest-first list queries run on every launch and refresh; index them instead of sorting the whole table.
  await conn.execAsync('CREATE INDEX IF NOT EXISTS idx_items_date ON items(date DESC);');
  return conn;
 })();return dbPromise;
}
export async function loadPrefs():Promise<Prefs>{
 const conn=await db();const row=await conn.getFirstAsync<{value:string}>("SELECT value FROM settings WHERE key='prefs'");
 if(!row)return DEFAULT_PREFS;
 try{const parsed=JSON.parse(row.value);const {hideImages:_legacy,newsGoogleEnabled:_deprecatedNewsSearch,...rest}=parsed;const aiProvider=normalizeProvider(rest.aiProvider);const aiModels={...AI_DEFAULT_MODELS,...(rest.aiModels||{})};if(!rest.aiModels&&typeof rest.aiModel==='string')aiModels.openai=rest.aiModel;return {...DEFAULT_PREFS,...rest,readingMode:rest.readingMode==='abstract'?'abstract':'original',aiProvider,aiModels,aiModel:aiModels[aiProvider],language:rest.language==='en'?'en':'ko',channels:{...DEFAULT_PREFS.channels,...rest.channels},feedChannels:{...DEFAULT_PREFS.feedChannels,...rest.feedChannels},newsSources:Array.isArray(rest.newsSources)?rest.newsSources.filter((id:unknown)=>typeof id==='string'&&DEFAULT_NEWS_SOURCES.includes(id)):DEFAULT_PREFS.newsSources,showThumbnails:rest.showThumbnails!==false,webTextZoom:clampWebTextZoom(rest.webTextZoom??WEB_TEXT_ZOOM_DEFAULT),webAdBlockEnabled:rest.webAdBlockEnabled!==false,webPinchZoomEnabled:rest.webPinchZoomEnabled!==false,webImageZoomEnabled:rest.webImageZoomEnabled!==false,webChartZoomEnabled:rest.webChartZoomEnabled!==false,webAdBlockExceptions:Array.isArray(rest.webAdBlockExceptions)?rest.webAdBlockExceptions.filter((h:unknown)=>typeof h==='string'&&/^[a-z0-9.-]+$/i.test(h)&&h.length<254).slice(0,100):[],aiCustomFormat:typeof rest.aiCustomFormat==='string'?rest.aiCustomFormat.slice(0,1500):''};}catch{return DEFAULT_PREFS;}
}
export async function savePrefs(v:Prefs){const conn=await db();await conn.runAsync("INSERT OR REPLACE INTO settings(key,value) VALUES('prefs',?)",JSON.stringify(v));}
// Bookmarked publications stay loaded even when older than the newest 1500, so Feed > Saved never loses them.
export async function loadArticles():Promise<Article[]>{const rows=await (await db()).getAllAsync<Article>('SELECT * FROM items WHERE id IN (SELECT id FROM items ORDER BY date DESC LIMIT 1500) OR id IN (SELECT id FROM bookmarks) ORDER BY date DESC');return rows.map(a=>({...a,description:cleanFeedText(a.description||'')}));}
const UPSERT_COLUMNS='(id,agency,channel,title,description,url,date,author,imageUrl,pdfUrl) VALUES(?,?,?,?,?,?,?,?,?,?)';
/** One prepared statement per batch instead of re-parsing the SQL for every row. */
async function upsertAll(conn:SQLite.SQLiteDatabase,table:'items'|'news_items',items:Article[]){
 const statement=await conn.prepareAsync('INSERT OR REPLACE INTO '+table+UPSERT_COLUMNS);
 try{
  for(const a of items)await statement.executeAsync(a.id,a.agency,a.channel,a.title,a.description,a.url,a.date,a.author??null,a.imageUrl||null,a.pdfUrl||null);
 }finally{await statement.finalizeAsync();}
}
export async function saveArticles(items:Article[]){
 if(!items.length)return;
 const conn=await db();
 await conn.withTransactionAsync(()=>upsertAll(conn,'items',items));
}
export async function readSetting(key:string):Promise<string|undefined>{
 const row=await (await db()).getFirstAsync<{value:string}>('SELECT value FROM settings WHERE key=?',key);
 return row?.value;
}
export async function writeSetting(key:string,value:string){await (await db()).runAsync('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)',key,value);}
export async function loadNewsArticles():Promise<Article[]>{
 const rows=await (await db()).getAllAsync<Article>('SELECT * FROM news_items WHERE id IN (SELECT id FROM news_items ORDER BY date DESC LIMIT 1200) OR id IN (SELECT id FROM bookmarks) ORDER BY date DESC LIMIT 1600');
 return rows.map(a=>({...a,description:cleanFeedText(a.description||'')}));
}
export async function saveNewsArticles(items:Article[]){
 if(!items.length)return;
 const conn=await db();
 await conn.withTransactionAsync(async()=>{
  await upsertAll(conn,'news_items',items);
  await conn.runAsync('DELETE FROM news_items WHERE id NOT IN (SELECT id FROM news_items ORDER BY date DESC LIMIT 1200) AND id NOT IN (SELECT id FROM bookmarks)');
 });
}
export async function bookmarkIds(){const rows=await (await db()).getAllAsync<{id:string}>('SELECT id FROM bookmarks');return rows.map(x=>x.id);}
export async function setBookmark(id:string,enabled:boolean){const conn=await db();if(enabled)await conn.runAsync('INSERT OR IGNORE INTO bookmarks(id) VALUES(?)',id);else await conn.runAsync('DELETE FROM bookmarks WHERE id=?',id);}
const keyName=(provider:AIProvider)=>provider==='openai'?'econbrief-ai-api-key':'econbrief-ai-api-key-'+provider;
export async function saveKey(key:string,provider:AIProvider='openai'){if(key.trim())await SecureStore.setItemAsync(keyName(provider),key.trim());else await SecureStore.deleteItemAsync(keyName(provider));}
export async function getKey(provider:AIProvider='openai'){return (await SecureStore.getItemAsync(keyName(provider)))||'';}
export async function readSummary(id:string,provider?:AIProvider,model?:string):Promise<string|undefined>{const row=await (await db()).getFirstAsync<{model:string;body:string}>('SELECT model,body FROM summaries WHERE id=?',id);if(!row)return undefined;if(!provider||!model)return row.body;return row.model===provider+':'+model||(provider==='openai'&&row.model===model)?row.body:undefined;}
export async function writeSummary(id:string,model:string,body:string){await (await db()).runAsync('INSERT OR REPLACE INTO summaries(id,model,body) VALUES(?,?,?)',id,model,body);}
