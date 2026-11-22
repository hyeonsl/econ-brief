import React from 'react';
import {Image,Pressable,Text,View} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {AGENCIES,Article} from '../lib/sources';
import type {Palette,TextSize} from './palette';
import {articleFontSize} from './palette';

export function dateCaption(date:string){
 if(!date)return '발행일 미확인';
 const ms=Date.parse(date);if(!Number.isFinite(ms))return '발행일 미확인';
 const diff=Date.now()-ms;
 if(diff>=0&&diff<60*60*1000){const n=Math.max(1,Math.floor(diff/60000));return n+'분 전';}
 if(diff>=0&&diff<24*60*60*1000)return Math.floor(diff/3600000)+'시간 전';
 if(diff>=0&&diff<7*86400000)return Math.floor(diff/86400000)+'일 전';
 return new Date(ms).toLocaleDateString('ko-KR',{year:'numeric',month:'short',day:'numeric'});
}

export function ArticleRow({article,p,featured=false,bookmarked,hideImages,showExcerpt,textSize,onOpen,onBookmark,onMore}:{
 article:Article;p:Palette;featured?:boolean;bookmarked:boolean;hideImages:boolean;showExcerpt:boolean;textSize:TextSize;
 onOpen:()=>void;onBookmark:()=>void;onMore:()=>void;
}){
 const agency=AGENCIES.find(a=>a.id===article.agency);
 const channel=agency?.channels.find(c=>c.id===article.channel)?.name||article.channel;
 const img=!hideImages&&article.imageUrl?article.imageUrl:undefined;
 const titleSize=articleFontSize(textSize)+(featured?3:0);
 return <Pressable accessibilityRole="button" onPress={onOpen} style={{paddingTop:featured?23:19,paddingBottom:20,borderBottomWidth:1,borderBottomColor:p.border}}>
 <View style={{flexDirection:'row',gap:14,alignItems:'flex-start'}}>
 <View style={{flex:1}}>
 <Text style={{fontSize:titleSize,lineHeight:titleSize*1.39,fontWeight:'800',letterSpacing:-0.38,color:p.text}} numberOfLines={featured?4:3}>{article.title}</Text>
 {showExcerpt?<Text numberOfLines={featured?3:2} style={{fontSize:13.5,color:p.muted,lineHeight:21,marginTop:8}}>{article.description?.trim()||'공식 피드에 초록이 없습니다. 원문에서 확인하세요.'}</Text>:null}
 </View>
 {img?<Image source={{uri:img}} resizeMode="cover" style={{width:featured?128:112,height:featured?94:84,borderRadius:5,backgroundColor:p.panel}}/>:null}
 </View>
 <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:15}}>
 <Text numberOfLines={1} style={{fontSize:12,color:p.muted,flex:1}}>
 <Text style={{color:p.accent,fontWeight:'700'}}>{agency?.short||article.agency}</Text>{'  ·  '+channel+'  ·  '+dateCaption(article.date)}
 </Text>
 <Pressable onPress={e=>{e.stopPropagation();onBookmark();}} hitSlop={8} accessibilityRole="button" accessibilityLabel={bookmarked?'북마크 해제':'북마크 저장'} style={{paddingHorizontal:6,paddingVertical:5}}><Feather name="bookmark" color={bookmarked?p.accent:p.muted} size={18}/></Pressable>
 <Pressable onPress={e=>{e.stopPropagation();onMore();}} hitSlop={8} accessibilityRole="button" accessibilityLabel="자료 더보기" style={{paddingHorizontal:7,paddingVertical:5}}><Feather name="more-horizontal" color={p.muted} size={20}/></Pressable>
 </View>
 </Pressable>;
}
