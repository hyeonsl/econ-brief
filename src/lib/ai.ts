export type AIProvider='openai'|'anthropic'|'gemini';
export const PROVIDERS:AIProvider[]=['openai','anthropic','gemini'];
export const AI_DEFAULT_MODELS:Record<AIProvider,string>={
 openai:'gpt-4.1-mini',
 anthropic:'claude-sonnet-5',
 gemini:'gemini-3.5-flash'
};
export function normalizeProvider(raw:unknown):AIProvider{
 return raw==='anthropic'||raw==='gemini'?raw:'openai';
}
export type APIRequest={url:string;method:'POST';headers:Record<string,string>;body:string};
export function buildSummaryRequest(provider:AIProvider,key:string,model:string,system:string,user:string):APIRequest{
 if(!key.trim())throw new Error('Missing API key');
 const target=model.trim()||AI_DEFAULT_MODELS[provider];
 if(!/^[a-zA-Z0-9._:-]+$/.test(target))throw new Error('Invalid model identifier');
 const contentType={'Content-Type':'application/json'};
 if(provider==='anthropic')return {
  url:'https://api.anthropic.com/v1/messages',method:'POST',
  headers:{...contentType,'x-api-key':key.trim(),'anthropic-version':'2023-06-01'},
  body:JSON.stringify({model:target,max_tokens:1100,system,messages:[{role:'user',content:user}]})
 };
 if(provider==='gemini')return {
  url:'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(target)+':generateContent',method:'POST',
  headers:{...contentType,'x-goog-api-key':key.trim()},
  body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:user}]}],generationConfig:{temperature:0.2,maxOutputTokens:1600}})
 };
 return {
  url:'https://api.openai.com/v1/chat/completions',method:'POST',
  headers:{...contentType,Authorization:'Bearer '+key.trim()},
  body:JSON.stringify({model:target,temperature:0.2,messages:[{role:'system',content:system},{role:'user',content:user}]})
 };
}
export function summaryResponse(provider:AIProvider,result:any):string{
 let output='';
 if(provider==='anthropic')output=(Array.isArray(result?.content)?result.content:[]).filter((x:any)=>x?.type==='text').map((x:any)=>x.text||'').join('\n\n');
 else if(provider==='gemini')output=(Array.isArray(result?.candidates?.[0]?.content?.parts)?result.candidates[0].content.parts:[]).filter((x:any)=>typeof x?.text==='string'&&!x?.thought).map((x:any)=>x.text).join('\n\n');
 else output=typeof result?.choices?.[0]?.message?.content==='string'?result.choices[0].message.content:'';
 return output.trim();
}
export function apiError(result:any,status:number):string{
 const err=result?.error;
 return String(typeof err==='string'?err:err?.message||result?.message||'HTTP '+status).slice(0,400);
}
