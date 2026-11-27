import React from 'react';
import {Modal,Pressable,StyleSheet,View} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {Text} from './scaled-text';
import type {Palette} from './palette';
import {t,type Locale} from '../lib/i18n';

export const ARTICLE_MENU_WIDTH=208;
export const ARTICLE_MENU_HEIGHT=155;
export function articleMenuPosition(x:number,y:number,width:number,height:number,screenWidth:number,screenHeight:number){
 const left=Math.max(8,Math.min(screenWidth-ARTICLE_MENU_WIDTH-8,x+width-ARTICLE_MENU_WIDTH));
 const below=y+height+6;
 const top=below+ARTICLE_MENU_HEIGHT>screenHeight-20?Math.max(8,y-ARTICLE_MENU_HEIGHT-6):below;
 return {left,top};
}

export function ArticleActionsMenu({visible,p,locale,bookmarked,left,top,onClose,onBookmark,onOriginal,onShare}:{
 visible:boolean;p:Palette;locale:Locale;bookmarked:boolean;left:number;top:number;
 onClose:()=>void;onBookmark:()=>void;onOriginal:()=>void;onShare:()=>void;
}){
 const action=(icon:React.ComponentProps<typeof Feather>['name'],label:string,handler:()=>void)=><Pressable
  key={label} accessibilityRole="button" accessibilityLabel={label}
  onPress={()=>{onClose();handler();}}
  style={{minHeight:48,flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:15}}>
  <Feather name={icon} size={17} color={p.text}/>
  <Text style={{fontSize:14,fontWeight:'600',color:p.text}}>{label}</Text>
 </Pressable>;
 return <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
  <View style={{flex:1}}>
   <Pressable accessibilityRole="button" accessibilityLabel={t(locale,'close')} onPress={onClose} style={StyleSheet.absoluteFill}/>
   <View accessibilityLabel={t(locale,'itemMenu')}
    style={{position:'absolute',left,top,width:ARTICLE_MENU_WIDTH,backgroundColor:p.background,borderRadius:11,
     borderWidth:1,borderColor:p.border,paddingVertical:4,elevation:10,
     shadowColor:'#000',shadowOpacity:0.18,shadowRadius:12,shadowOffset:{width:0,height:5}}}>
    {action(bookmarked?'bookmark':'bookmark',t(locale,bookmarked?'cancelSave':'bookmark'),onBookmark)}
    {action('external-link',t(locale,'officialOpen'),onOriginal)}
    {action('share-2',t(locale,'sharePublication'),onShare)}
   </View>
  </View>
 </Modal>;
}
