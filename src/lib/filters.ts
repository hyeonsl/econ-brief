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
