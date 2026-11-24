import React from 'react';
import {Pressable,ScrollView,Switch,View} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {Text} from './scaled-text';
import {NEWS_SOURCES,type NewsRegion} from '../lib/news';
import {t} from '../lib/i18n';
import type {Prefs} from '../lib/storage';
import type {Palette} from './palette';
import {ActionRow,Divider,KeyValueLabel,TopBar} from './parts';

export function NewsSettings({prefs,p,onBack,onUpdate,onKeywords}:{
 prefs:Prefs;p:Palette;onBack:()=>void;onUpdate:(patch:Partial<Prefs>)=>void;onKeywords:()=>void;
}){
 const lang=prefs.language;
 const toggle=(id:string)=>{
  const selected=prefs.newsSources.includes(id);
  onUpdate({newsSources:selected?prefs.newsSources.filter(x=>x!==id):[...prefs.newsSources,id]});
 };
 const section=(region:NewsRegion)=><View>
  <KeyValueLabel p={p} title={t(lang,region==='kr'?'newsKorean':'newsGlobal')}/>
  {NEWS_SOURCES.filter(s=>s.region===region).map(source=>{
   const checked=prefs.newsSources.includes(source.id);
   return <Pressable key={source.id} accessibilityRole="checkbox" accessibilityState={{checked}}
    accessibilityLabel={lang==='en'?source.nameEn:source.nameKo}
    onPress={()=>toggle(source.id)} style={{minHeight:58,flexDirection:'row',alignItems:'center',gap:13,borderBottomWidth:1,borderBottomColor:p.border}}>
    <View style={{height:23,width:23,borderRadius:5,borderWidth:1.5,borderColor:checked?p.accent:p.muted,
     backgroundColor:checked?p.accent:'transparent',justifyContent:'center',alignItems:'center'}}>
     {checked?<Feather name="check" size={16} color={p.onAccent}/>:null}
    </View>
    <View style={{flex:1}}>
     <Text style={{fontSize:15,fontWeight:'700',color:p.text}}>{lang==='en'?source.nameEn:source.nameKo}</Text>
     <Text style={{fontSize:12,color:p.muted,marginTop:3}}>{source.feeds.map(c=>t(lang,c.id==='finance'?'newsFinance':'newsEconomy')).join(' · ')}</Text>
    </View>
   </Pressable>;
  })}
 </View>;
 return <View style={{flex:1,backgroundColor:p.background}}>
  <TopBar title={t(lang,'newsSettings')} onBack={onBack} p={p} locale={lang}/>
  <ScrollView contentContainerStyle={{paddingHorizontal:20,paddingBottom:56}}>
   <KeyValueLabel p={p} title={t(lang,'newsSources')} description={t(lang,'newsSourceHelp')}/>
   {section('kr')}
   {section('global')}
   <Divider p={p}/>
   <KeyValueLabel p={p} title={t(lang,'newsSearchExtras')}/>
   <View style={{minHeight:62,flexDirection:'row',alignItems:'center',gap:15}}>
    <View style={{flex:1}}>
     <Text style={{fontSize:15,color:p.text,fontWeight:'700'}}>Google News RSS</Text>
     <Text style={{fontSize:12,lineHeight:19,color:p.muted,marginTop:4}}>{t(lang,'newsGoogleHelp')}</Text>
    </View>
    <Switch accessibilityLabel="Google News RSS" value={prefs.newsGoogleEnabled}
     onValueChange={enabled=>onUpdate({newsGoogleEnabled:enabled})}
     thumbColor="#FFF" trackColor={{true:p.accent,false:p.panel}}/>
   </View>
   <ActionRow p={p} icon="hash" title={t(lang,'keywords')}
    subtitle={prefs.keywords.join(' · ')||t(lang,'noneKeywords')} onPress={onKeywords}/>
   <KeyValueLabel p={p} title={t(lang,'newsRightsTitle')} description={t(lang,'newsRightsHelp')}/>
  </ScrollView>
 </View>;
}
