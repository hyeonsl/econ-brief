// Multi-select behavior shared by agency publication types and personalized keywords.
// Empty selection or all available chips selected means "show all".
export function toggleFilter(current:string[],id:string):string[]{
 return current.includes(id)?current.filter(x=>x!==id):[...current,id];
}
export function selectedSubset(current:string[],available:string[]):string[]{
 const options=new Set(available);
 return [...new Set(current.filter(x=>options.has(x)))];
}
export function isAllSelected(current:string[],available:string[]):boolean{
 const valid=selectedSubset(current,available);
 return valid.length===0||valid.length===new Set(available).size;
}
export function activeFilter(current:string[],available:string[]):string[]{
 return isAllSelected(current,available)?[]:selectedSubset(current,available);
}

type Dated={id:string;date:string};
/**
 * Feed > Saved shows every bookmark in one place: research publications and news articles,
 * including items from sources the user has since unsubscribed. Newest first, no duplicates.
 */
export function savedArticles<T extends Dated>(groups:readonly (readonly T[])[],savedIds:ReadonlySet<string>|readonly string[]):T[]{
 const wanted=savedIds instanceof Set?savedIds:new Set(savedIds as readonly string[]);
 const out=new Map<string,T>();
 for(const group of groups)for(const item of group)if(wanted.has(item.id)&&!out.has(item.id))out.set(item.id,item);
 const time=(d:string)=>{const ms=Date.parse(d);return Number.isFinite(ms)?ms:0;};
 return [...out.values()].sort((a,b)=>time(b.date)-time(a.date));
}
