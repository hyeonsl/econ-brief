import React,{useEffect,useRef} from 'react';
import {ScrollView,Pressable,View,StyleSheet} from 'react-native';
import {Text} from './scaled-text';
import {Feather} from '@expo/vector-icons';
import {AiSparklesIcon} from './app-icons';
import type {Palette} from './palette';
import {t,type Locale} from '../lib/i18n';
export const TITLE_BAR_HEIGHT=54;
export type IconName=React.ComponentProps<typeof Feather>['name'];

export function IconButton({name, onPress,p,size=23,label}: {name:IconName;onPress:()=>void;p:Palette;size?:number;label:string}){
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><Feather name={name} size={size} color={p.text}/></Pressable>;
}
export function Divider({p}:{p:Palette}){return <View style={{height:StyleSheet.hairlineWidth,backgroundColor:p.border}}/>;}
export function SmallMeta({children,p}:{children:React.ReactNode;p:Palette}){return <Text style={{color:p.muted,fontSize:12,lineHeight:18}}>{children}</Text>;}
export function TopBar({title,p,onBack,action,subtitle,locale='ko'}: {title:string;p:Palette;onBack?:()=>void;action?:React.ReactNode;subtitle?:string;locale?:Locale}){
 return <View style={{height:TITLE_BAR_HEIGHT,paddingHorizontal:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
 {onBack?<IconButton name="chevron-left" label={t(locale,'back')} onPress={onBack} p={p} size={27}/>:null}
 <View style={{flex:1,paddingLeft:onBack?6:0}}><Text style={{fontSize:onBack?18:23,fontWeight:'800',letterSpacing:-0.65,color:p.text}}>{title}</Text>{subtitle?<SmallMeta p={p}>{subtitle}</SmallMeta>:null}</View>
 {action||null}
 </View>;
}
export function UnderlineTabs({items,selected,onSelect,p,plus,plusLabel,small=false,locale='ko'}:{
 items:{id:string;label:string}[];selected:string;onSelect:(id:string)=>void;p:Palette;plus?:()=>void;plusLabel?:string;small?:boolean;locale?:Locale;
}){
 const strip=useRef<React.ComponentRef<typeof ScrollView>>(null);
 const offsets=useRef<Record<string,number>>({});
 // Keep the selected tab visible when it changes by swiping the page below.
 useEffect(()=>{
  const x=offsets.current[selected];
  if(x!==undefined)strip.current?.scrollTo({x:Math.max(0,x-48),animated:true});
 },[selected]);
 return <View style={{flexDirection:'row',alignItems:'center'}}> 
 <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingLeft:17,paddingRight:plus?0:10}}>
 {items.map(t=><Pressable accessibilityRole="tab" accessibilityState={{selected:selected===t.id}} key={t.id} onPress={()=>onSelect(t.id)}
  onLayout={e=>{offsets.current[t.id]=e.nativeEvent.layout.x;}} style={{marginRight:26,paddingHorizontal:2,paddingTop:small?10:15,paddingBottom:13,borderBottomWidth:3,borderBottomColor:selected===t.id?p.accent:'transparent'}}><Text style={{fontSize:small?14:17,fontWeight:selected===t.id?'800':'700',color:selected===t.id?p.accent:p.text}}>{t.label}</Text></Pressable>)}
 </ScrollView>
 {plus?<Pressable onPress={plus} accessibilityRole="button" accessibilityLabel={plusLabel||t(locale,'editSources')} style={{height:49,width:51,alignItems:'center',justifyContent:'center',}}><Feather name="plus" size={24} color={p.text}/></Pressable>:null}
 </View>;
}
export function ActionRow({title,p,onPress,subtitle,icon,aiIcon=false,end}: {title:string;p:Palette;onPress:()=>void;subtitle?:string;icon?:IconName;aiIcon?:boolean;end?:React.ReactNode}){
 return <Pressable accessibilityRole="button" onPress={onPress} style={{minHeight:69,flexDirection:'row',alignItems:'center',gap:13,paddingVertical:15,borderBottomWidth:1,borderBottomColor:p.border}}>
 {aiIcon?<AiSparklesIcon size={21} color={p.muted}/>:icon?<Feather name={icon} size={21} color={p.muted}/>:null}
 <View style={{flex:1}}><Text style={{fontSize:16,fontWeight:'700',color:p.text}}>{title}</Text>{subtitle?<Text numberOfLines={2} style={{fontSize:12,color:p.muted,marginTop:5,lineHeight:18}}>{subtitle}</Text>:null}</View>
 {end||<Feather name="chevron-right" size={22} color={p.muted}/>}
 </Pressable>;
}
export function ChoiceChip({label,chosen,p,onPress,remove=false}: {label:string;chosen?:boolean;p:Palette;onPress:()=>void;remove?:boolean}){
 return <Pressable onPress={onPress} accessibilityRole="button" style={{borderRadius:25,borderWidth:1,borderColor:chosen?p.accent:p.border,backgroundColor:chosen?p.accentFaint:p.background,flexDirection:'row',gap:6,alignItems:'center',paddingHorizontal:13,paddingVertical:10,marginRight:8,marginBottom:8}}>
 <Text style={{fontSize:13,fontWeight:'700',color:chosen?p.accent:p.text}}>{label}</Text>{remove?<Feather name="x" size={13} color={p.muted}/>:null}
 </Pressable>;
}
export function KeyValueLabel({title,description,p}: {title:string;description?:string;p:Palette}){
 return <View style={{paddingTop:18,paddingBottom:13}}><Text style={{fontSize:15,fontWeight:'700',color:p.text}}>{title}</Text>{description?<Text style={{fontSize:13,color:p.muted,lineHeight:20,marginTop:6}}>{description}</Text>:null}</View>;
}

export const FILTER_OVERLAY_HEIGHT=51;
export function RoundedFilterTabs({items,selected,onToggle,p}:{
 items:{id:string;label:string}[];selected:string[];onToggle:(id:string)=>void;p:Palette;
}){
 if(!items.length)return null;
 return <View pointerEvents="box-none" style={{position:'absolute',top:0,left:0,right:0,zIndex:9,backgroundColor:'transparent'}}>
 <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{backgroundColor:'transparent'}} contentContainerStyle={{paddingHorizontal:16,paddingTop:13,paddingBottom:4,alignItems:'center',backgroundColor:'transparent'}}>
 {items.map(item=>{
  const chosen=selected.includes(item.id);
  return <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{checked:chosen}} onPress={()=>onToggle(item.id)}
   style={{paddingHorizontal:13,paddingVertical:7,marginRight:8,borderWidth:1,borderRadius:22,borderColor:chosen?p.accent:p.border,backgroundColor:chosen?p.accentFaint:p.surface}}>
   <Text style={{fontSize:13,fontWeight:'700',color:chosen?p.accent:p.text}}>{item.label}</Text>
  </Pressable>;
 })}
 </ScrollView>
 </View>;
}
