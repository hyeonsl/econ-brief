import React,{useCallback} from 'react';
import {FlatList,RefreshControl,View,type ListRenderItemInfo} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {Text} from './scaled-text';
import {ArticleRow} from './article-row';
import type {Article} from '../lib/sources';
import type {Locale} from '../lib/i18n';
import type {Palette,TextSize} from './palette';

export type RowHandlers={onOpen:(a:Article)=>void;onBookmark:(id:string)=>void;onOriginal:(a:Article)=>void;onShare:(a:Article)=>void};
const keyOf=(a:Article)=>a.id;

/**
 * One vertical publication list. Memoized so that a page only re-renders when its own
 * data, bookmarks or display options change (not on every AI status or header update).
 */
export const ArticleList=React.memo(function ArticleList({data,p,saved,highlightTop=false,topInset=0,refreshing,onRefresh,onScrollY,
 emptyTitle,emptyHelp,showExcerpt,showThumbnail,textSize,locale,handlers}:{
 data:Article[];p:Palette;saved:ReadonlySet<string>;highlightTop?:boolean;topInset?:number;
 refreshing:boolean;onRefresh:()=>void;onScrollY?:(y:number)=>void;
 emptyTitle:string;emptyHelp:string;showExcerpt:boolean;showThumbnail:boolean;textSize:TextSize;locale:Locale;handlers:RowHandlers;
}){
 const renderItem=useCallback(({item,index}:ListRenderItemInfo<Article>)=><ArticleRow article={item} p={p} featured={highlightTop&&index<2}
  bookmarked={saved.has(item.id)} compactTop={topInset>0&&index===0} showExcerpt={showExcerpt} showThumbnail={showThumbnail} textSize={textSize} locale={locale}
  onOpen={handlers.onOpen} onBookmark={handlers.onBookmark} onOriginal={handlers.onOriginal} onShare={handlers.onShare}/>,
 [p,highlightTop,saved,topInset,showExcerpt,showThumbnail,textSize,locale,handlers]);
 return <FlatList data={data} keyExtractor={keyOf} renderItem={renderItem} extraData={saved} style={{flex:1}}
  showsVerticalScrollIndicator={false} nestedScrollEnabled
  onScroll={onScrollY?e=>onScrollY(e.nativeEvent.contentOffset.y):undefined} scrollEventThrottle={16}
  initialNumToRender={7} maxToRenderPerBatch={8} updateCellsBatchingPeriod={40} windowSize={9} removeClippedSubviews
  contentContainerStyle={{paddingHorizontal:20,paddingBottom:34,paddingTop:topInset}}
  refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.accent} colors={[p.accent]} progressViewOffset={topInset}/>}
  ListEmptyComponent={<View style={{paddingTop:80,alignItems:'center',paddingHorizontal:20}}>
   <Feather name="file-text" size={29} color={p.muted}/>
   <Text style={{fontSize:17,fontWeight:'700',color:p.text,marginTop:17}}>{emptyTitle}</Text>
   <Text style={{fontSize:13,textAlign:'center',lineHeight:21,color:p.muted,marginTop:9}}>{emptyHelp}</Text>
  </View>}/>;
});
