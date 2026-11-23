import React,{useMemo,useRef,useState} from 'react';
import {Animated,Modal,PanResponder,Pressable,ScrollView,View} from 'react-native';
import {Text} from './scaled-text';
import {Feather} from '@expo/vector-icons';
import {AGENCIES,Agency} from '../lib/sources';
import {agencyLabel,t,type Locale} from '../lib/i18n';
import type {Palette} from './palette';
import {ChoiceChip,Divider} from './parts';

function DraggableAgencyRow({agency,index,total,p,locale,onMove,onRemove}:{
 agency:Agency;index:number;total:number;p:Palette;locale:Locale;onMove:(index:number,to:number)=>void;onRemove:()=>void;
}){
 const offset=useRef(new Animated.Value(0)).current;
 const [dragging,setDragging]=useState(false);
 const responder=useMemo(()=>PanResponder.create({
   onStartShouldSetPanResponder:()=>true,
   onMoveShouldSetPanResponder:()=>true,
   onPanResponderGrant:()=>setDragging(true),
   onPanResponderMove:(_e,g)=>offset.setValue(g.dy),
   onPanResponderRelease:(_e,g)=>{
     setDragging(false);offset.setValue(0);
     const to=Math.max(0,Math.min(total-1,index+Math.round(g.dy/59)));
     if(to!==index)onMove(index,to);
   },
   onPanResponderTerminate:()=>{setDragging(false);offset.setValue(0);}
 }),[index,total,onMove,offset]);
 return <Animated.View style={{minHeight:59,zIndex:dragging?99:0,elevation:dragging?9:0,transform:[{translateY:offset}],backgroundColor:dragging?p.panel:p.background,flexDirection:'row',alignItems:'center',paddingRight:4}}>
 <View {...responder.panHandlers} accessibilityLabel={t(locale,'dragSource',{name:agencyLabel(agency,locale)})} style={{height:58,width:42,alignItems:'flex-start',justifyContent:'center'}}>
  <Feather name="grid" color={p.muted} size={19}/>
 </View>
 <Text style={{fontSize:17,color:p.text,fontWeight:'700',flex:1}}>{agencyLabel(agency,locale)}</Text>
 <Pressable accessibilityRole="button" accessibilityLabel={t(locale,'removeSource',{name:agencyLabel(agency,locale)})} onPress={onRemove} hitSlop={12} style={{height:46,width:40,alignItems:'flex-end',justifyContent:'center'}}><Feather name="x" size={25} color={p.text}/></Pressable>
 </Animated.View>;
}

export function CustomizeSections({visible,p,selected,onChange,onClose,locale}:{
 visible:boolean;p:Palette;locale:Locale;selected:string[];onChange:(next:string[])=>void;onClose:()=>void;
}){
 const existing=selected.map(id=>AGENCIES.find(a=>a.id===id)).filter((a):a is Agency=>!!a);
 const missing=AGENCIES.filter(a=>!selected.includes(a.id));
 return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
 <View style={{flex:1,justifyContent:'flex-end',backgroundColor:p.overlay}}>
 <Pressable style={{flex:1}} onPress={onClose} accessibilityLabel={t(locale,'close')}/>
 <View style={{height:'89%',backgroundColor:p.background,borderTopLeftRadius:21,borderTopRightRadius:21,overflow:'hidden',paddingTop:12}}>
 <View style={{width:40,height:5,borderRadius:3,alignSelf:'center',backgroundColor:p.muted,marginBottom:17}}/>
 <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:20,marginBottom:11}}>
 <Text style={{fontSize:25,fontWeight:'800',color:p.text,flex:1}}>{t(locale,'editSection')}</Text>
 <Pressable onPress={onClose} accessibilityLabel={t(locale,'close')} hitSlop={12}><Feather name="x" size={27} color={p.text}/></Pressable>
 </View>
 <Text style={{fontSize:14,lineHeight:20,color:p.muted,paddingHorizontal:20,marginBottom:16}}>{t(locale,'editSectionHelp')}</Text>
 <ScrollView contentContainerStyle={{paddingHorizontal:20,paddingBottom:32}} keyboardShouldPersistTaps="handled">
 <Text style={{color:p.text,fontSize:20,fontWeight:'800',marginTop:8,marginBottom:15}}>{t(locale,'yourSections')}</Text>
 <View style={{height:59,flexDirection:'row',alignItems:'center',opacity:0.5}}>
 <Feather name="grid" size={19} color={p.muted} style={{width:42}}/><Text style={{color:p.text,flex:1,fontSize:17,fontWeight:'700'}}>{t(locale,'today')}</Text><Feather name="lock" size={21} color={p.muted}/>
 </View>
 {existing.map((a,index)=><DraggableAgencyRow key={a.id} agency={a} index={index} total={existing.length} p={p} locale={locale} onMove={(from,to)=>{const next=[...selected];next.splice(to,0,next.splice(from,1)[0]);onChange(next);}} onRemove={()=>onChange(selected.filter(id=>id!==a.id))}/>)}
 <Divider p={p}/>
 <Text style={{color:p.text,fontSize:20,fontWeight:'800',marginTop:29,marginBottom:15}}>{t(locale,'addSections')}</Text>
 <View style={{flexDirection:'row',flexWrap:'wrap'}}>
 {missing.map(a=><ChoiceChip key={a.id} label={'＋ '+agencyLabel(a,locale)} p={p} onPress={()=>onChange([...selected,a.id])}/>)}
 {missing.length===0?<Text style={{color:p.muted,fontSize:14}}>{t(locale,'allAdded')}</Text>:null}
 </View>
 </ScrollView>
 <View style={{borderTopWidth:1,borderTopColor:p.border,paddingHorizontal:20,paddingVertical:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
 <Pressable onPress={()=>onChange(AGENCIES.map(a=>a.id))} hitSlop={8}><Text style={{fontSize:14,color:p.text,fontWeight:'700'}}>{t(locale,'restore')}</Text></Pressable>
 <Pressable accessibilityRole="button" onPress={onClose} style={{height:48,minWidth:145,backgroundColor:p.text,borderRadius:25,alignItems:'center',justifyContent:'center'}}><Text style={{color:p.background,fontWeight:'800',fontSize:17}}>{t(locale,'done')}</Text></Pressable>
 </View>
 </View>
 </View>
 </Modal>;
}
