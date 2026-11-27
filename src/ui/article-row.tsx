import React,{useRef,useState} from 'react';
import {Pressable,View,useWindowDimensions} from 'react-native';
import {Image} from 'expo-image';
import {Text} from './scaled-text';
import {Feather,Ionicons} from '@expo/vector-icons';
import {AGENCIES,Article,formatAbstractForReading} from '../lib/sources';
import {isNewsArticle,newsSourceShort} from '../lib/news';
import {channelLabel,t,type Locale} from '../lib/i18n';
import type {Palette,TextSize} from './palette';
import {articleFontSize} from './palette';
import {ArticleActionsMenu,articleMenuPosition} from './article-actions-menu';

export function dateCaption(date:string,locale:Locale='ko'){
 if(!date)return t(locale,'noDate');
 const ms=Date.parse(date);if(!Number.isFinite(ms))return t(locale,'noDate');
 const diff=Date.now()-ms;
 if(diff>=0&&diff<60*60*1000){const count=Math.max(1,Math.floor(diff/60000));return locale==='en'&&count===1?'1 min ago':t(locale,'mins',{count});}
 if(diff>=0&&diff<24*60*60*1000){const count=Math.floor(diff/3600000);return locale==='en'&&count===1?'1 hour ago':t(locale,'hours',{count});}
 if(diff>=0&&diff<7*86400000){const count=Math.floor(diff/86400000);return locale==='en'&&count===1?'1 day ago':t(locale,'days',{count});}
 return new Date(ms).toLocaleDateString(locale==='en'?'en-US':'ko-KR',{year:'numeric',month:'short',day:'numeric'});
}

// Memoized row: handlers receive the article, so the list can pass the same stable callbacks to every row.
export const ArticleRow=React.memo(function ArticleRow({article,p,featured=false,bookmarked,showExcerpt,showThumbnail=true,compactTop=false,textSize,locale,onOpen,onBookmark,onOriginal,onShare}:{
 article:Article;p:Palette;featured?:boolean;bookmarked:boolean;showExcerpt:boolean;showThumbnail?:boolean;compactTop?:boolean;textSize:TextSize;locale:Locale;
 onOpen:(article:Article)=>void;onBookmark:(id:string)=>void;onOriginal:(article:Article)=>void;onShare:(article:Article)=>void;
}){
 const agency=AGENCIES.find(a=>a.id===article.agency);
 const screen=useWindowDimensions();
 const moreRef=useRef<React.ComponentRef<typeof Pressable>|null>(null);
 const [menuPosition,setMenuPosition]=useState({left:0,top:0});
 const [menuVisible,setMenuVisible]=useState(false);
 const openMore=()=>{moreRef.current?.measureInWindow((x,y,width,height)=>{
  setMenuPosition(articleMenuPosition(x,y,width,height,screen.width,screen.height));
  setMenuVisible(true);
 });};
 const channel=isNewsArticle(article)?t(locale,article.channel==='finance'?'newsFinance':'newsEconomy'):channelLabel(agency?.channels.find(c=>c.id===article.channel),locale)||article.channel;
 const img=showThumbnail?article.imageUrl:undefined;
 const titleSize=articleFontSize('normal')+(featured?3:0);
 return <Pressable accessibilityRole="button" onPress={()=>onOpen(article)} style={{paddingTop:compactTop?8:featured?23:19,paddingBottom:20,borderBottomWidth:1,borderBottomColor:p.border}}>
 <View style={{flexDirection:'row',gap:14,alignItems:'flex-start'}}>
 <View style={{flex:1}}>
 <Text style={{fontSize:titleSize,lineHeight:titleSize*1.39,fontWeight:'800',letterSpacing:-0.38,color:p.text}} numberOfLines={featured?4:3}>{article.title}</Text>
 {showExcerpt?<Text numberOfLines={featured?4:3} style={{fontSize:13.5,color:p.muted,lineHeight:21,marginTop:8}}>{article.description?.trim()?formatAbstractForReading(article.description):t(locale,isNewsArticle(article)?'newsNoExcerpt':'noFeedExcerpt')}</Text>:null}
 </View>
 {img?<Image source={{uri:img}} contentFit="cover" cachePolicy="memory-disk" recyclingKey={article.id} transition={120} style={{width:featured?128:112,height:featured?94:84,borderRadius:5,backgroundColor:p.panel}}/>:null}
 </View>
 <View style={{flexDirection:'row',alignItems:'center',gap:6,marginTop:15}}>
 <Text numberOfLines={1} style={{fontSize:12,color:p.muted,flex:1}}>
 <Text style={{color:p.accent,fontWeight:'700'}}>{agency?.short||(isNewsArticle(article)?newsSourceShort(article):article.agency)}</Text>{'  ·  '+channel+'  ·  '+dateCaption(article.date,locale)}
 </Text>
 <Pressable onPress={e=>{e.stopPropagation();onBookmark(article.id);}} hitSlop={8} accessibilityRole="button" accessibilityLabel={t(locale,bookmarked?'cancelSave':'bookmark')} style={{paddingHorizontal:6,paddingVertical:5}}><Ionicons name={bookmarked?'bookmark':'bookmark-outline'} color={bookmarked?p.accent:p.muted} size={18}/></Pressable>
 <Pressable ref={moreRef} onPress={e=>{e.stopPropagation();openMore();}} hitSlop={8} accessibilityRole="button" accessibilityLabel={t(locale,'itemMenu')} style={{paddingHorizontal:7,paddingVertical:5}}><Feather name="more-horizontal" color={p.muted} size={20}/></Pressable>
 </View>
 <ArticleActionsMenu visible={menuVisible} p={p} locale={locale} bookmarked={bookmarked}
  left={menuPosition.left} top={menuPosition.top} onClose={()=>setMenuVisible(false)}
  onBookmark={()=>onBookmark(article.id)} onOriginal={()=>onOriginal(article)} onShare={()=>onShare(article)}/>
 </Pressable>;
});
