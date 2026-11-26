import React,{useCallback,useEffect,useRef} from 'react';
import {FlatList,View,useWindowDimensions,type NativeScrollEvent,type NativeSyntheticEvent} from 'react-native';

/**
 * Horizontal pager for section tabs (Home agencies, News regions, Feed/Saved).
 * The swipe is handled by the native paging scroll view instead of a JS PanResponder,
 * so it no longer competes with the vertical list, row presses or pull-to-refresh,
 * and the neighbouring page follows the finger while swiping.
 */
export function SwipePager<T extends string>({pages,selected,onSelect,renderPage,extraData}:{
 pages:readonly T[];selected:T;onSelect:(id:T)=>void;
 renderPage:(id:T,active:boolean)=>React.ReactNode;extraData?:unknown;
}){
 const {width}=useWindowDimensions();
 const list=useRef<FlatList<T>>(null);
 const index=Math.max(0,pages.indexOf(selected));
 const settled=useRef(index);
 const laidOutWidth=useRef(width);
 const pagesKey=pages.join('|');
 const mountedKey=useRef(pagesKey);
 useEffect(()=>{
  // A new set of tabs remounts the list at initialScrollIndex.
  if(mountedKey.current!==pagesKey){mountedKey.current=pagesKey;settled.current=index;laidOutWidth.current=width;return;}
  // Width changes (e.g. returning from the landscape PDF reader) must keep the same page.
  if(laidOutWidth.current!==width){
   laidOutWidth.current=width;settled.current=index;
   list.current?.scrollToOffset({offset:index*width,animated:false});
   return;
  }
  if(settled.current===index)return;
  settled.current=index;
  list.current?.scrollToOffset({offset:index*width,animated:true});
 },[index,width,pagesKey]);
 const onMomentumScrollEnd=useCallback((event:NativeSyntheticEvent<NativeScrollEvent>)=>{
  if(width<=0)return;
  const next=Math.max(0,Math.min(pages.length-1,Math.round(event.nativeEvent.contentOffset.x/width)));
  settled.current=next;
  if(pages[next]!==undefined&&pages[next]!==selected)onSelect(pages[next]);
 },[width,pages,selected,onSelect]);
 const getItemLayout=useCallback((_:ArrayLike<T>|null|undefined,i:number)=>({length:width,offset:width*i,index:i}),[width]);
 return <FlatList ref={list} data={pages as T[]} keyExtractor={id=>id} horizontal pagingEnabled
  // Pages are remounted only when the set of tabs itself changes (rare: editing sections).
  key={pagesKey} extraData={[extraData,selected,width]}
  renderItem={({item})=><View style={{width,flex:1}}>{renderPage(item,item===selected)}</View>}
  getItemLayout={getItemLayout} initialScrollIndex={index}
  initialNumToRender={1} maxToRenderPerBatch={1} windowSize={3}
  showsHorizontalScrollIndicator={false} bounces={false} overScrollMode="never"
  decelerationRate="fast" disableIntervalMomentum keyboardShouldPersistTaps="handled"
  onMomentumScrollEnd={onMomentumScrollEnd} style={{flex:1}}/>;
}
