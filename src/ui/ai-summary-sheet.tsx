import React,{useMemo,useRef} from 'react';
import {ActivityIndicator,Animated,Modal,PanResponder,Pressable,ScrollView,View,useWindowDimensions} from 'react-native';
import {Text} from './scaled-text';
import {Feather} from '@expo/vector-icons';
import {AiSparklesIcon} from './app-icons';
import type {Palette} from './palette';
import {t,type Locale} from '../lib/i18n';

export function AiSummarySheet({visible,p,locale,title,summary,status,busy,onClose,onGenerate,onCancel}:{
 visible:boolean;p:Palette;locale:Locale;title:string;summary:string;status:string;busy:boolean;
 onClose:()=>void;onGenerate:()=>void;onCancel:()=>void;
}){
 const screen=useWindowDimensions();
 const offset=useRef(new Animated.Value(0)).current;
 const close=useRef(onClose);
 close.current=onClose;
 const pan=useMemo(()=>PanResponder.create({
  onStartShouldSetPanResponder:()=>true,
  onMoveShouldSetPanResponder:(_e,g)=>Math.abs(g.dy)>4,
  onPanResponderMove:(_e,g)=>offset.setValue(Math.max(0,g.dy)),
  onPanResponderRelease:(_e,g)=>{
   if(g.dy>105||g.vy>1.1)close.current();
   Animated.spring(offset,{toValue:0,useNativeDriver:true,bounciness:0}).start();
  },
  onPanResponderTerminate:()=>Animated.spring(offset,{toValue:0,useNativeDriver:true}).start(),
 }),[offset]);
 const height=Math.min(screen.height*0.84,760);
 return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
  <View style={{flex:1,justifyContent:'flex-end',backgroundColor:p.overlay}}>
   <Pressable accessibilityRole="button" accessibilityLabel={t(locale,'close')} style={{flex:1}} onPress={onClose}/>
   <Animated.View style={{height,backgroundColor:p.background,borderTopLeftRadius:22,borderTopRightRadius:22,overflow:'hidden',transform:[{translateY:offset}]}}>
    <View {...pan.panHandlers} accessibilityLabel={t(locale,'aiSheetDrag')} style={{minHeight:44,alignItems:'center',justifyContent:'center'}}>
     <View style={{width:42,height:5,borderRadius:3,backgroundColor:p.muted,opacity:0.65}}/>
    </View>
    <View style={{paddingHorizontal:18,paddingBottom:12,flexDirection:'row',alignItems:'center',gap:10,borderBottomWidth:1,borderBottomColor:p.border}}>
     <AiSparklesIcon size={22} color={p.accent}/>
     <View style={{flex:1}}>
      <Text style={{fontSize:18,fontWeight:'800',color:p.text}}>{t(locale,'aiSummarySheet')}</Text>
      <Text numberOfLines={1} style={{color:p.muted,fontSize:12,marginTop:4}}>{title}</Text>
     </View>
     <Pressable accessibilityRole="button" accessibilityLabel={t(locale,'close')} onPress={onClose} hitSlop={12} style={{padding:9}}>
      <Feather name="x" size={23} color={p.text}/>
     </Pressable>
    </View>
    <ScrollView style={{flex:1}} contentContainerStyle={{paddingHorizontal:20,paddingTop:17,paddingBottom:30}} keyboardShouldPersistTaps="handled">
     {status?<View style={{flexDirection:'row',alignItems:'center',gap:10,marginBottom:14}}>
      {busy?<ActivityIndicator size="small" color={p.accent}/>:null}
      <Text style={{color:p.accent,fontSize:13,fontWeight:'700',flex:1}}>{status}</Text>
     </View>:null}
     {summary?<Text selectable style={{color:p.text,fontSize:15,lineHeight:25}}>{summary}</Text>
      :<Text style={{color:p.muted,fontSize:14,lineHeight:23}}>
       {busy?t(locale,'aiGenerating'):t(locale,'aiSummaryNoResult')}
      </Text>}
     <Text style={{color:p.muted,fontSize:12,lineHeight:18,marginTop:22}}>{t(locale,'aiProviderCosts')}</Text>
    </ScrollView>
    <View style={{flexDirection:'row',gap:10,paddingHorizontal:20,paddingTop:12,paddingBottom:16,borderTopWidth:1,borderTopColor:p.border}}>
     <Pressable accessibilityRole="button" onPress={onClose}
      style={{borderRadius:11,borderWidth:1,borderColor:p.border,alignItems:'center',justifyContent:'center',paddingHorizontal:18,height:48}}>
      <Text style={{fontSize:14,color:p.text,fontWeight:'700'}}>{t(locale,'close')}</Text>
     </Pressable>
     <Pressable accessibilityRole="button" onPress={busy?onCancel:onGenerate}
      style={{flex:1,height:48,borderRadius:11,backgroundColor:p.accent,alignItems:'center',justifyContent:'center'}}>
      <Text style={{fontSize:15,fontWeight:'800',color:p.onAccent}}>{t(locale,busy?'aiCancel':summary?'aiAgain':'aiGenerate')}</Text>
     </Pressable>
    </View>
   </Animated.View>
  </View>
 </Modal>;
}
