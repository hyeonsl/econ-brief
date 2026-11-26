import React,{useState} from 'react';
import {Pressable,ScrollView,Switch,View} from 'react-native';
import {Text,TextInput} from './scaled-text';
import {Feather} from '@expo/vector-icons';
import {AGENCIES} from '../lib/sources';
import {PROVIDERS,AI_DEFAULT_MODELS,type AIProvider} from '../lib/ai';
import type {Prefs,ReadingMode} from '../lib/storage';
import {agencyLabel,channelLabel,t,type Locale,type MessageKey} from '../lib/i18n';
import type {Palette,Appearance,TextSize} from './palette';
import {ACCENT_OPTIONS} from './palette';
import {ActionRow,ChoiceChip,Divider,KeyValueLabel,TopBar} from './parts';
import {PRESET_SUMMARY_FORMATS,CUSTOM_SUMMARY_FORMAT,MAX_CUSTOM_SUMMARY_LENGTH} from '../lib/summary-format';
import {WEB_TEXT_ZOOM_PRESETS} from '../lib/web-text-zoom';

const pad={paddingHorizontal:20,paddingBottom:52};
const field=(p:Palette)=>({borderRadius:9,borderColor:p.border,borderWidth:1,backgroundColor:p.input,color:p.text,paddingHorizontal:15,minHeight:48,fontSize:15} as const);
function Check({checked,p}: {checked:boolean;p:Palette}){
 return <View style={{width:21,height:21,borderRadius:3,borderColor:checked?p.accent:p.muted,borderWidth:1.6,alignItems:'center',justifyContent:'center',backgroundColor:checked?p.accent:'transparent'}}>
 {checked?<Feather name="check" color={p.onAccent} size={15}/>:null}
 </View>;
}
export function SourceSettings({prefs,p,onUpdate,onBack,feed}: {prefs:Prefs;p:Palette;onUpdate:(next:Partial<Prefs>)=>void;onBack:()=>void;feed:boolean}){
 const lang=prefs.language;
 const selected=feed?prefs.feedAgencies:prefs.agencies;
 const channels=feed?prefs.feedChannels:prefs.channels;
 return <>
 <TopBar title={t(lang,feed?'feedSources':'homeSources')} p={p} onBack={onBack} locale={lang}/>
 <ScrollView contentContainerStyle={pad}>
 <KeyValueLabel title={t(lang,'sourcesTypes')} description={t(lang,feed?'feedSourcesHelp':'homeSourcesHelp')} p={p}/>
 {AGENCIES.map(a=>{
  const on=selected.includes(a.id);
  return <View key={a.id} style={{borderTopWidth:1,borderTopColor:p.border,paddingTop:5,paddingBottom:13}}>
  <Pressable onPress={()=>{
   const next=on?selected.filter(x=>x!==a.id):[...selected,a.id];
   if(feed)onUpdate({feedAgencies:next});
   else onUpdate({agencies:next,homeOrder:on?prefs.homeOrder:prefs.homeOrder.includes(a.id)?prefs.homeOrder:[...prefs.homeOrder,a.id]});
  }} style={{flexDirection:'row',alignItems:'center',gap:13,minHeight:55}}>
   <Check checked={on} p={p}/><Text style={{fontSize:16,color:p.text,fontWeight:'700'}}>{agencyLabel(a,lang)}</Text>
  </Pressable>
  {on?a.channels.map(c=>{
   const checked=(channels[a.id]||[]).includes(c.id);
   return <Pressable onPress={()=>{
    const list=channels[a.id]||[];
    const next={...channels,[a.id]:checked?list.filter(id=>id!==c.id):[...list,c.id]};
    if(feed)onUpdate({feedChannels:next});
    else onUpdate({channels:next});
   }} key={c.id} style={{flexDirection:'row',alignItems:'center',paddingLeft:34,gap:12,minHeight:41}}>
    <Check checked={checked} p={p}/><Text style={{fontSize:14,color:p.muted}}>{channelLabel(c,lang)}</Text>
   </Pressable>;
  }):null}
  </View>;
 })}
 <Text style={{fontSize:12,lineHeight:18,color:p.muted,marginTop:18}}>{t(lang,'newItemsHelp')}</Text>
 </ScrollView>
 </>;
}
export function FeedSettings({prefs,p,onBack,onOpen}: {prefs:Prefs;p:Palette;onBack:()=>void;onOpen:(page:'sourcesFeed'|'keywords'|'ai')=>void}){
 const lang=prefs.language;
 return <>
 <TopBar title={t(lang,'feedSettings')} p={p} onBack={onBack} locale={lang}/>
 <ScrollView contentContainerStyle={pad}>
 <KeyValueLabel title={t(lang,'personalFeed')} description={t(lang,'personalFeedHelp')} p={p}/>
 <ActionRow title={t(lang,'feedSourcesAction')} subtitle={t(lang,'feedSourcesCount',{count:prefs.feedAgencies.length})} onPress={()=>onOpen('sourcesFeed')} p={p} icon="layers"/>
 <ActionRow title={t(lang,'keywords')} subtitle={prefs.keywords.join(' · ')||t(lang,'noneKeywords')} onPress={()=>onOpen('keywords')} p={p} icon="hash"/>
 <ActionRow title={t(lang,'aiProvider')} subtitle={t(lang,'aiProviderHelp')} onPress={()=>onOpen('ai')} p={p} icon="cpu"/>
 </ScrollView>
 </>;
}
export function KeywordSettings({prefs,p,onBack,onUpdate}:{prefs:Prefs;p:Palette;onBack:()=>void;onUpdate:(next:Partial<Prefs>)=>void}){
 const [input,setInput]=useState('');
 const lang=prefs.language;
 const add=()=>{const words=input.split(',').map(x=>x.trim()).filter(Boolean);const unique=words.filter(x=>!prefs.keywords.some(k=>k.toLowerCase()===x.toLowerCase()));if(unique.length)onUpdate({keywords:[...prefs.keywords,...unique]});setInput('');};
 return <>
 <TopBar title={t(lang,'keywords')} p={p} onBack={onBack} locale={lang}/>
 <ScrollView contentContainerStyle={pad} keyboardShouldPersistTaps="handled">
 <KeyValueLabel title={t(lang,'registeredKeywords')} description={t(lang,'keywordHelp')} p={p}/>
 <View style={{flexDirection:'row',flexWrap:'wrap',marginVertical:12}}>
 {prefs.keywords.map(k=><ChoiceChip key={k} label={k} chosen remove onPress={()=>onUpdate({keywords:prefs.keywords.filter(x=>x!==k)})} p={p}/>)}
 </View>
 <Text style={{color:p.muted,fontSize:13,marginTop:17,marginBottom:10}}>{t(lang,'keywordAdd')}</Text>
 <View style={{flexDirection:'row',gap:9}}>
 <TextInput style={[field(p),{flex:1}]} placeholder={t(lang,'keywordPlaceholder')} placeholderTextColor={p.muted} autoCorrect={false} value={input} onChangeText={setInput} onSubmitEditing={add} returnKeyType="done"/>
 <Pressable onPress={add} accessibilityLabel={t(lang,'keywordAdd')} style={{width:52,height:48,alignItems:'center',justifyContent:'center',backgroundColor:p.accent,borderRadius:9}}><Feather name="plus" color={p.onAccent} size={23}/></Pressable>
 </View>
 <Text style={{color:p.muted,fontSize:12,marginTop:18,lineHeight:19}}>{t(lang,'keywordMore')}</Text>
 </ScrollView>
 </>;
}
export function PreferenceSettings({prefs,p,onBack,onUpdate}: {prefs:Prefs;p:Palette;onBack:()=>void;onUpdate:(next:Partial<Prefs>)=>void}){
 const lang=prefs.language;
 const options:{value:Appearance;label:string;icon:React.ComponentProps<typeof Feather>['name']}[]=[
 {value:'light',label:'Light',icon:'sun'},{value:'system',label:'System',icon:'smartphone'},{value:'dark',label:'Dark',icon:'moon'}
 ];
 const sizes:{value:TextSize;key:MessageKey}[]=[{value:'normal',key:'normal'},{value:'large',key:'large'},{value:'extra',key:'extra'}];
 return <>
 <TopBar title={t(lang,'preferences')} p={p} onBack={onBack} locale={lang}/>
 <ScrollView contentContainerStyle={pad}>
 <KeyValueLabel title={t(lang,'language')} description={t(lang,'languageHelp')} p={p}/>
 <View style={{flexDirection:'row',gap:10,marginBottom:20}}>
 {(['ko','en'] as Locale[]).map(l=><Pressable key={l} accessibilityRole="button" accessibilityState={{selected:lang===l}} onPress={()=>onUpdate({language:l})}
  style={{flex:1,borderRadius:12,borderWidth:1,borderColor:lang===l?p.accent:p.border,paddingVertical:12,backgroundColor:lang===l?p.accentFaint:p.background,alignItems:'center'}}>
  <Text style={{fontSize:15,fontWeight:'800',color:lang===l?p.accent:p.text}}>{l==='ko'?'한국어':'English'}</Text>
 </Pressable>)}
 </View>
 <KeyValueLabel title={t(lang,'readingMode')} description={t(lang,'readingModeHelp')} p={p}/>
 <View style={{flexDirection:'row',gap:10,marginBottom:23}}>
 {(['abstract','original'] as ReadingMode[]).map(mode=>{
  const selected=prefs.readingMode===mode;
  return <Pressable key={mode} accessibilityRole="radio" accessibilityState={{checked:selected}}
   onPress={()=>onUpdate({readingMode:mode})}
   style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,paddingHorizontal:8,paddingVertical:13,borderRadius:12,borderWidth:1,borderColor:selected?p.accent:p.border,backgroundColor:selected?p.accentFaint:p.surface}}>
   <Feather name={mode==='abstract'?'file-text':'book-open'} size={17} color={selected?p.accent:p.text}/>
   <Text style={{fontSize:12.5,fontWeight:'700',color:selected?p.accent:p.text}}>{t(lang,mode==='abstract'?'readingAbstract':'readingOriginal')}</Text>
  </Pressable>;
 })}
 </View>
 <KeyValueLabel title={t(lang,'appearance')} p={p}/>
 <View style={{flexDirection:'row',borderWidth:1,borderColor:p.border,borderRadius:28,overflow:'hidden',height:47,marginBottom:28}}>
 {options.map(x=><Pressable key={x.value} accessibilityRole="button" accessibilityState={{selected:prefs.appearance===x.value}} onPress={()=>onUpdate({appearance:x.value})} style={{flex:1,borderRadius:27,backgroundColor:prefs.appearance===x.value?p.text:'transparent',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:7}}>
 <Feather name={x.icon} color={prefs.appearance===x.value?p.background:p.text} size={16}/><Text style={{fontWeight:'700',fontSize:13,color:prefs.appearance===x.value?p.background:p.text}}>{x.label}</Text>
 </Pressable>)}
 </View>
 <KeyValueLabel title={t(lang,'colorTheme')} description={t(lang,'colorHelp')} p={p}/>
 <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:22,gap:10}}>
 {ACCENT_OPTIONS.map(colorTheme=>{
  const active=(prefs.accentTone||'orange')===colorTheme.id;
  const color=p.dark?colorTheme.dark:colorTheme.light;
  const label=t(lang,colorTheme.id);
  return <Pressable key={colorTheme.id} accessibilityRole="button" accessibilityLabel={t(lang,'theme',{name:label})} accessibilityState={{selected:active}} onPress={()=>onUpdate({accentTone:colorTheme.id})}
   style={{width:'22%',minWidth:70,alignItems:'center',paddingVertical:8,borderWidth:1,borderColor:active?color:p.border,borderRadius:12,backgroundColor:active?p.accentFaint:p.background}}>
   <View style={{width:30,height:30,borderRadius:16,backgroundColor:color,justifyContent:'center',alignItems:'center'}}>
   {active?<Feather name="check" size={18} color={p.onAccent}/>:null}</View>
   <Text style={{fontSize:11,marginTop:6,color:active?color:p.text,fontWeight:active?'800':'500'}}>{label}</Text>
  </Pressable>;
 })}
 </View>
 <Divider p={p}/>
 <View style={{minHeight:69,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
 <Text style={{fontSize:15,fontWeight:'700',color:p.text}}>{t(lang,'showAbstract')}</Text><Switch value={prefs.showExcerpts} onValueChange={v=>onUpdate({showExcerpts:v})} thumbColor="#FFF" trackColor={{true:p.accent,false:p.panel}}/>
 </View>
 <Divider p={p}/>
 <View style={{minHeight:69,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}>
  <Text style={{fontSize:15,fontWeight:'700',color:p.text,flex:1}}>{t(lang,'showThumbnails')}</Text>
  <Switch accessibilityLabel={t(lang,'showThumbnails')} value={prefs.showThumbnails} onValueChange={v=>onUpdate({showThumbnails:v})} thumbColor="#FFF" trackColor={{true:p.accent,false:p.panel}}/>
 </View>
 <Divider p={p}/>
 <KeyValueLabel title={t(lang,'titleSize')} description={t(lang,'titleSizeHelp')} p={p}/>
 <View style={{flexDirection:'row',marginBottom:26}}>
 {sizes.map(x=><ChoiceChip key={x.value} label={t(lang,x.key)} chosen={prefs.textSize===x.value} p={p} onPress={()=>onUpdate({textSize:x.value})}/>)}
 </View>
 <Divider p={p}/>
 <KeyValueLabel title={t(lang,'webTextSize')} description={t(lang,'webTextSizeHelp')} p={p}/>
 <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:18}}>
 {WEB_TEXT_ZOOM_PRESETS.map(zoom=><ChoiceChip key={zoom} label={zoom+'%'} chosen={prefs.webTextZoom===zoom} p={p} onPress={()=>onUpdate({webTextZoom:zoom})}/>)}
 </View>
 <Divider p={p}/>
 <Divider p={p}/>
 <KeyValueLabel title={t(lang,'webAdBlock')} description={t(lang,'webAdBlockHelp')} p={p}/>
 <View style={{minHeight:46,flexDirection:'row',justifyContent:'flex-end',alignItems:'center',marginBottom:8}}>
  <Switch accessibilityLabel={t(lang,'webAdBlock')} value={prefs.webAdBlockEnabled} onValueChange={v=>onUpdate({webAdBlockEnabled:v})}
   thumbColor="#FFF" trackColor={{true:p.accent,false:p.panel}}/>
 </View>
 {prefs.webAdBlockExceptions.length>0?<View style={{marginBottom:14}}>
  <Text style={{fontSize:12,color:p.muted,marginBottom:8}}>{t(lang,'webAdBlockExceptions')+': '+prefs.webAdBlockExceptions.join(', ')}</Text>
  <Pressable accessibilityRole="button" accessibilityLabel={t(lang,'webAdBlockReset')}
   onPress={()=>onUpdate({webAdBlockExceptions:[]})} style={{paddingVertical:9,alignSelf:'flex-start'}}>
   <Text style={{color:p.accent,fontWeight:'700'}}>{t(lang,'webAdBlockReset')}</Text>
  </Pressable>
 </View>:null}
 <Divider p={p}/>
 {([
  ['webPinchZoomEnabled','webPinchZoom','webPinchZoomHelp'],
  ['webImageZoomEnabled','webImageZoom','webImageZoomHelp'],
  ['webChartZoomEnabled','webChartZoom','webChartZoomHelp']
 ] as const).map(([id,title,help])=><View key={id}>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:76,gap:16}}>
   <View style={{flex:1}}>
    <Text style={{fontSize:15,fontWeight:'700',color:p.text}}>{t(lang,title)}</Text>
    <Text style={{fontSize:12,color:p.muted,lineHeight:19,marginTop:5}}>{t(lang,help)}</Text>
   </View>
   <Switch accessibilityLabel={t(lang,title)} value={prefs[id]} onValueChange={v=>onUpdate({[id]:v})}
    thumbColor="#FFF" trackColor={{true:p.accent,false:p.panel}}/>
  </View>
  <Divider p={p}/>
 </View>)}
 <KeyValueLabel title={t(lang,'offline')} description={t(lang,'offlineHelp')} p={p}/>
 </ScrollView>
 </>;
}
export function AISettings({prefs,p,onBack,onUpdate,apiKey,onApiKey,saveSecret}:{
 prefs:Prefs;p:Palette;onBack:()=>void;onUpdate:(next:Partial<Prefs>)=>void;apiKey:string;onApiKey:(v:string)=>void;saveSecret:()=>Promise<void>;
}){
 const [visible,setVisible]=useState(false);
 const lang=prefs.language;
 return <>
 <TopBar title={t(lang,'aiSettings')} p={p} onBack={onBack} locale={lang}/>
 <ScrollView contentContainerStyle={pad} keyboardShouldPersistTaps="handled">
 <KeyValueLabel title={t(lang,'aiProviderSelect')} description={t(lang,'aiProviderHint')} p={p}/>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:9,marginBottom:16}}>
 {PROVIDERS.map(provider=><Pressable key={provider} accessibilityRole="radio" accessibilityState={{checked:prefs.aiProvider===provider}}
  onPress={()=>{onApiKey('');onUpdate({aiProvider:provider,aiModel:prefs.aiModels?.[provider]||AI_DEFAULT_MODELS[provider]});}}
  style={{paddingHorizontal:13,paddingVertical:10,borderWidth:1,borderRadius:20,borderColor:prefs.aiProvider===provider?p.accent:p.border,backgroundColor:prefs.aiProvider===provider?p.accentFaint:p.surface}}>
  <Text style={{color:prefs.aiProvider===provider?p.accent:p.text,fontWeight:'700',fontSize:13}}>{t(lang,provider==='openai'?'aiProviderOpenAI':provider==='anthropic'?'aiProviderAnthropic':'aiProviderGemini')}</Text>
 </Pressable>)}
 </View>
 <Text style={{color:p.muted,fontSize:12,lineHeight:19,marginBottom:8}}>{t(lang,'aiProviderCosts')}</Text>
 <Text style={{color:p.muted,fontSize:13,marginTop:10,marginBottom:10}}>{t(lang,'apiKey')}</Text>
 <View style={{flexDirection:'row',gap:6,alignItems:'center'}}>
 <TextInput secureTextEntry={!visible} style={[field(p),{flex:1}]} value={apiKey} onChangeText={onApiKey} placeholder={prefs.aiProvider==='openai'?'sk-...':prefs.aiProvider==='anthropic'?'sk-ant-...':'Gemini API key'} placeholderTextColor={p.muted} autoCapitalize="none" autoCorrect={false}/>
 <Pressable onPress={()=>setVisible(!visible)} style={{padding:10}}><Feather name={visible?'eye-off':'eye'} color={p.muted} size={21}/></Pressable>
 </View>
 <Pressable onPress={saveSecret} style={{marginTop:12,borderRadius:9,backgroundColor:p.accent,alignItems:'center',paddingVertical:14}}><Text style={{fontSize:15,fontWeight:'800',color:p.onAccent}}>{t(lang,'apiKeySave')}</Text></Pressable>
 <Text style={{color:p.muted,fontSize:12,marginTop:11,lineHeight:18}}>{t(lang,'apiSecurity')}</Text>
 <Divider p={p}/>
 <KeyValueLabel title={t(lang,'model')} description={t(lang,'aiProviderModel')} p={p}/>
 <TextInput style={field(p)} value={prefs.aiModel} onChangeText={v=>onUpdate({aiModel:v,aiModels:{...prefs.aiModels,[prefs.aiProvider]:v}})} autoCapitalize="none" autoCorrect={false}/>
 <KeyValueLabel title={t(lang,'summaryLanguage')} p={p}/>
 <TextInput style={field(p)} value={prefs.aiLanguage} onChangeText={v=>onUpdate({aiLanguage:v})}/>
 <KeyValueLabel title={t(lang,'summaryFormat')} p={p}/>
 <View style={{flexDirection:'row',flexWrap:'wrap'}}>
 {PRESET_SUMMARY_FORMATS.map(x=><ChoiceChip key={x.key} label={t(lang,x.key)} chosen={prefs.aiStyle===x.value} p={p} onPress={()=>onUpdate({aiStyle:x.value})}/>)}
 <ChoiceChip label={t(lang,'summaryCustom')} chosen={prefs.aiStyle===CUSTOM_SUMMARY_FORMAT} p={p} onPress={()=>onUpdate({aiStyle:CUSTOM_SUMMARY_FORMAT})}/>
 </View>
 {prefs.aiStyle===CUSTOM_SUMMARY_FORMAT?<View style={{marginTop:4}}>
  <Text style={{fontSize:12,color:p.muted,lineHeight:19,marginBottom:9}}>{t(lang,'summaryCustomHelp')}</Text>
  <TextInput multiline textAlignVertical="top" numberOfLines={5} maxLength={MAX_CUSTOM_SUMMARY_LENGTH}
   accessibilityLabel={t(lang,'summaryCustom')}
   placeholder={t(lang,'summaryCustomPlaceholder')} placeholderTextColor={p.muted}
   value={prefs.aiCustomFormat} onChangeText={v=>onUpdate({aiCustomFormat:v})}
   style={[field(p),{minHeight:125,paddingTop:13,paddingBottom:13}]}/>
  <Text style={{color:p.muted,textAlign:'right',fontSize:11,marginTop:5}}>{prefs.aiCustomFormat.length}/{MAX_CUSTOM_SUMMARY_LENGTH}</Text>
 </View>:null}
 <Text style={{color:p.muted,fontSize:12,lineHeight:19,marginTop:17}}>{t(lang,'aiNote')}</Text>
 </ScrollView>
 </>;
}
