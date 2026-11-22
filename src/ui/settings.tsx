import React,{useState} from 'react';
import {Alert,Pressable,ScrollView,Switch,Text,TextInput,View} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {AGENCIES} from '../lib/sources';
import type {Prefs} from '../lib/storage';
import type {Palette,Appearance,TextSize} from './palette';
import {ACCENT_OPTIONS} from './palette';
import {ActionRow,ChoiceChip,Divider,KeyValueLabel,SmallMeta,TopBar} from './parts';

const pad={paddingHorizontal:22,paddingBottom:52};
const field=(p:Palette)=>({borderRadius:9,borderColor:p.border,borderWidth:1,backgroundColor:p.input,color:p.text,paddingHorizontal:15,minHeight:49,fontSize:15} as const);
function Check({checked,p}: {checked:boolean;p:Palette}){
 return <View style={{width:21,height:21,borderRadius:3,borderColor:checked?p.accent:p.muted,borderWidth:1.6,alignItems:'center',justifyContent:'center',backgroundColor:checked?p.accent:'transparent'}}>
 {checked?<Feather name="check" color="#FFF" size={15}/>:null}
 </View>;
}
export function SourceSettings({prefs,p,onUpdate,onBack,feed}: {prefs:Prefs;p:Palette;onUpdate:(next:Partial<Prefs>)=>void;onBack:()=>void;feed:boolean}){
 const selected=feed?prefs.feedAgencies:prefs.agencies;
 const channels=feed?prefs.feedChannels:prefs.channels;
 return <>
 <TopBar title={feed?'피드 기관 설정':'홈 기관 설정'} p={p} onBack={onBack}/>
 <ScrollView contentContainerStyle={pad}>
 <KeyValueLabel title="기관 및 자료 유형" description={feed?'피드에 포함할 기관과 각 기관의 자료 유형을 선택하세요. 홈과 독립적으로 설정됩니다.':'홈의 Today 및 기관 탭에 표시할 기관·자료 유형을 설정합니다. 기관의 순서는 홈의 + 버튼에서 변경할 수 있습니다.'} p={p}/>
 {AGENCIES.map(a=>{
  const on=selected.includes(a.id);
  return <View key={a.id} style={{borderTopWidth:1,borderTopColor:p.border,paddingTop:5,paddingBottom:13}}>
  <Pressable onPress={()=>{
   const next=on?selected.filter(x=>x!==a.id):[...selected,a.id];
   if(feed)onUpdate({feedAgencies:next});
   else onUpdate({agencies:next,homeOrder:on?prefs.homeOrder:prefs.homeOrder.includes(a.id)?prefs.homeOrder:[...prefs.homeOrder,a.id]});
  }} style={{flexDirection:'row',alignItems:'center',gap:13,minHeight:57}}>
   <Check checked={on} p={p}/><Text style={{fontSize:17,color:p.text,fontWeight:'700'}}>{a.name}</Text>
  </Pressable>
  {on?a.channels.map(c=>{
   const checked=(channels[a.id]||[]).includes(c.id);
   return <Pressable onPress={()=>{
    const list=channels[a.id]||[];
    const next={...channels,[a.id]:checked?list.filter(id=>id!==c.id):[...list,c.id]};
    if(feed)onUpdate({feedChannels:next});
    else onUpdate({channels:next});
   }} key={c.id} style={{flexDirection:'row',alignItems:'center',paddingLeft:34,gap:12,minHeight:43}}>
    <Check checked={checked} p={p}/><Text style={{fontSize:14,color:p.muted}}>{c.name}</Text>
   </Pressable>;
  }):null}
  </View>;
 })}
 <Text style={{fontSize:12,lineHeight:18,color:p.muted,marginTop:18}}>변경한 채널의 신규 게시물은 새로고침할 때 수집됩니다.</Text>
 </ScrollView>
 </>;
}
export function FeedSettings({prefs,p,onBack,onOpen}: {prefs:Prefs;p:Palette;onBack:()=>void;onOpen:(page:'sourcesFeed'|'keywords'|'ai')=>void}){
 return <>
 <TopBar title="피드 맞춤 설정" p={p} onBack={onBack}/>
 <ScrollView contentContainerStyle={pad}>
 <KeyValueLabel title="내 관심 피드" description="관심 기관과 자료 유형, 키워드, AI 요약 설정을 개별적으로 관리합니다." p={p}/>
 <ActionRow title="구독 기관 및 자료 종류" subtitle={prefs.feedAgencies.length+'개 기관 · 자료 유형 선택'} onPress={()=>onOpen('sourcesFeed')} p={p} icon="layers"/>
 <ActionRow title="관심 키워드" subtitle={prefs.keywords.join(' · ')||'등록된 키워드 없음'} onPress={()=>onOpen('keywords')} p={p} icon="hash"/>
 <ActionRow title="AI API 및 사용 모델" subtitle="API 키, 모델, 요약 언어와 형식" onPress={()=>onOpen('ai')} p={p} icon="cpu"/>
 </ScrollView>
 </>;
}
export function KeywordSettings({prefs,p,onBack,onUpdate}:{prefs:Prefs;p:Palette;onBack:()=>void;onUpdate:(next:Partial<Prefs>)=>void}){
 const [input,setInput]=useState('');
 const add=()=>{const words=input.split(',').map(x=>x.trim()).filter(Boolean);const unique=words.filter(x=>!prefs.keywords.some(k=>k.toLowerCase()===x.toLowerCase()));if(unique.length)onUpdate({keywords:[...prefs.keywords,...unique]});setInput('');};
 return <>
 <TopBar title="관심 키워드" p={p} onBack={onBack}/>
 <ScrollView contentContainerStyle={pad} keyboardShouldPersistTaps="handled">
 <KeyValueLabel title="등록한 키워드" description="한국어·영어 키워드를 함께 입력할 수 있습니다. 터치하면 키워드가 삭제됩니다." p={p}/>
 <View style={{flexDirection:'row',flexWrap:'wrap',marginVertical:12}}>
 {prefs.keywords.map(k=><ChoiceChip key={k} label={k} chosen remove onPress={()=>onUpdate({keywords:prefs.keywords.filter(x=>x!==k)})} p={p}/>)}
 </View>
 <Text style={{color:p.muted,fontSize:13,marginTop:17,marginBottom:10}}>키워드 추가</Text>
 <View style={{flexDirection:'row',gap:9}}>
 <TextInput style={[field(p),{flex:1}]} placeholder="예: CPI, 통화정책" placeholderTextColor={p.muted} autoCorrect={false} value={input} onChangeText={setInput} onSubmitEditing={add} returnKeyType="done"/>
 <Pressable onPress={add} accessibilityLabel="키워드 추가" style={{width:54,height:49,alignItems:'center',justifyContent:'center',backgroundColor:p.accent,borderRadius:9}}><Feather name="plus" color="#FFF" size={24}/></Pressable>
 </View>
 <Text style={{color:p.muted,fontSize:12,marginTop:18,lineHeight:19}}>쉼표로 여러 키워드를 한번에 입력할 수 있습니다. 등록한 키워드가 없으면 맞춤 피드에서 구독한 모든 자료를 표시합니다.</Text>
 </ScrollView>
 </>;
}
export function PreferenceSettings({prefs,p,onBack,onUpdate}: {prefs:Prefs;p:Palette;onBack:()=>void;onUpdate:(next:Partial<Prefs>)=>void}){
 const options:{value:Appearance;label:string;icon:React.ComponentProps<typeof Feather>['name']}[]=[
 {value:'light',label:'Light',icon:'sun'},{value:'system',label:'System',icon:'smartphone'},{value:'dark',label:'Dark',icon:'moon'}
 ];
 const sizes:{value:TextSize;label:string}[]=[{value:'normal',label:'기본'},{value:'large',label:'크게'},{value:'extra',label:'매우 크게'}];
 return <>
 <TopBar title="환경설정" p={p} onBack={onBack}/>
 <ScrollView contentContainerStyle={pad}>
 <KeyValueLabel title="화면 테마" p={p}/>
 <View style={{flexDirection:'row',borderWidth:1,borderColor:p.border,borderRadius:28,overflow:'hidden',height:49,marginBottom:32}}>
 {options.map(x=><Pressable key={x.value} accessibilityRole="button" accessibilityState={{selected:prefs.appearance===x.value}} onPress={()=>onUpdate({appearance:x.value})} style={{flex:1,borderRadius:27,backgroundColor:prefs.appearance===x.value?p.text:'transparent',alignItems:'center',justifyContent:'center',flexDirection:'row',gap:7}}>
 <Feather name={x.icon} color={prefs.appearance===x.value?p.background:p.text} size={16}/><Text style={{fontWeight:'700',fontSize:13,color:prefs.appearance===x.value?p.background:p.text}}>{x.label}</Text>
 </Pressable>)}
 </View>
 <KeyValueLabel title="전체 컬러 테마" description="배경, 카드, 탭, 버튼까지 일관된 색상으로 변경합니다." p={p}/>
 <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:25,gap:11}}>
 {ACCENT_OPTIONS.map(t=>{
  const active=(prefs.accentTone||'orange')===t.id;
  const color=p.dark?t.dark:t.light;
  return <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={t.label+' 테마'} accessibilityState={{selected:active}} onPress={()=>onUpdate({accentTone:t.id})}
   style={{width:'22%',minWidth:72,alignItems:'center',paddingVertical:8,borderWidth:1,borderColor:active?color:p.border,borderRadius:12,backgroundColor:active?p.accentFaint:p.background}}>
   <View style={{width:31,height:31,borderRadius:17,backgroundColor:color,justifyContent:'center',alignItems:'center'}}>
   {active?<Feather name="check" size={18} color="#FFFFFF"/>:null}</View>
   <Text style={{fontSize:11,marginTop:6,color:active?color:p.text,fontWeight:active?'800':'500'}}>{t.label}</Text>
  </Pressable>;
 })}
 </View>
 <Divider p={p}/>
 <View style={{minHeight:73,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
 <Text style={{fontSize:15,fontWeight:'700',color:p.text}}>피드 이미지 숨기기</Text><Switch value={prefs.hideImages} onValueChange={v=>onUpdate({hideImages:v})} thumbColor="#FFF" trackColor={{true:p.accent,false:p.panel}}/>
 </View>
 <View style={{minHeight:73,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
 <Text style={{fontSize:15,fontWeight:'700',color:p.text}}>헤드라인 아래 초록 표시</Text><Switch value={prefs.showExcerpts} onValueChange={v=>onUpdate({showExcerpts:v})} thumbColor="#FFF" trackColor={{true:p.accent,false:p.panel}}/>
 </View>
 <Divider p={p}/>
 <KeyValueLabel title="자료 제목 글자 크기" description="기사 목록과 자료 상세 화면의 글자 크기를 변경합니다." p={p}/>
 <View style={{flexDirection:'row',marginBottom:27}}>
 {sizes.map(x=><ChoiceChip key={x.value} label={x.label} chosen={prefs.textSize===x.value} p={p} onPress={()=>onUpdate({textSize:x.value})}/>)}
 </View>
 <Divider p={p}/>
 <KeyValueLabel title="오프라인 읽기" description="마지막으로 수집한 제목·초록과 북마크·AI 요약은 기기에 저장되어 오프라인에서도 확인할 수 있습니다. PDF 원문은 아직 오프라인 저장을 지원하지 않습니다." p={p}/>
 </ScrollView>
 </>;
}
export function AISettings({prefs,p,onBack,onUpdate,apiKey,onApiKey,saveSecret}:{
 prefs:Prefs;p:Palette;onBack:()=>void;onUpdate:(next:Partial<Prefs>)=>void;apiKey:string;onApiKey:(v:string)=>void;saveSecret:()=>Promise<void>;
}){
 const [visible,setVisible]=useState(false);
 return <>
 <TopBar title="AI 설정" p={p} onBack={onBack}/>
 <ScrollView contentContainerStyle={pad} keyboardShouldPersistTaps="handled">
 <KeyValueLabel title="OpenAI API" description="요청 시 사용자 API 키로 초록 기반 한국어 요약을 생성합니다. API 이용료는 사용자에게 청구될 수 있습니다." p={p}/>
 <Text style={{color:p.muted,fontSize:13,marginTop:10,marginBottom:10}}>API 키</Text>
 <View style={{flexDirection:'row',gap:6,alignItems:'center'}}>
 <TextInput secureTextEntry={!visible} style={[field(p),{flex:1}]} value={apiKey} onChangeText={onApiKey} placeholder="sk-..." placeholderTextColor={p.muted} autoCapitalize="none" autoCorrect={false}/>
 <Pressable onPress={()=>setVisible(!visible)} style={{padding:10}}><Feather name={visible?'eye-off':'eye'} color={p.muted} size={21}/></Pressable>
 </View>
 <Pressable onPress={saveSecret} style={{marginTop:12,borderRadius:9,backgroundColor:p.accent,alignItems:'center',paddingVertical:14}}><Text style={{fontSize:15,fontWeight:'800',color:'#FFF'}}>API 키 저장</Text></Pressable>
 <Text style={{color:p.muted,fontSize:12,marginTop:11,lineHeight:18}}>키는 기기의 보안 저장소에 저장합니다. 별도 개발자 서버로 전송되지 않습니다.</Text>
 <Divider p={p}/>
 <KeyValueLabel title="사용 모델" description="사용할 수 있는 모델 ID를 입력합니다. 계정·모델별 호출 권한을 확인하세요." p={p}/>
 <TextInput style={field(p)} value={prefs.aiModel} onChangeText={v=>onUpdate({aiModel:v})} autoCapitalize="none" autoCorrect={false}/>
 <KeyValueLabel title="요약 언어" p={p}/>
 <TextInput style={field(p)} value={prefs.aiLanguage} onChangeText={v=>onUpdate({aiLanguage:v})}/>
 <KeyValueLabel title="요약 형식" p={p}/>
 <View style={{flexDirection:'row',flexWrap:'wrap'}}>{['핵심 3문장','핵심 5문장','연구질문·방법·결론'].map(x=><ChoiceChip key={x} label={x} chosen={prefs.aiStyle===x} p={p} onPress={()=>onUpdate({aiStyle:x})}/>)}</View>
 <Text style={{color:p.muted,fontSize:12,lineHeight:19,marginTop:17}}>AI 요약은 자료 상세에서 명시적으로 요청할 때만 작동합니다. 초록만 제공된 자료는 전문 분석으로 표시하지 않습니다.</Text>
 </ScrollView>
 </>;
}
