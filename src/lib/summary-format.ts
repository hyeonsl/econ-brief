// Keep the predefined formats stable for existing saved preferences.
export const CUSTOM_SUMMARY_FORMAT='custom' as const;
export const PRESET_SUMMARY_FORMATS=[
 {key:'sum3',value:'핵심 3문장'},
 {key:'sum5',value:'핵심 5문장'},
 {key:'sumStructure',value:'연구질문·방법·결론'}
] as const;
export const MAX_CUSTOM_SUMMARY_LENGTH=1500;

export function resolveSummaryFormat(style:string,customFormat:string):string{
 if(style!==CUSTOM_SUMMARY_FORMAT)return style;
 const value=customFormat.trim();
 if(!value)throw new Error('Please enter a custom summary format before generating.');
 return value.slice(0,MAX_CUSTOM_SUMMARY_LENGTH);
}
// Different custom formats must not share the same locally cached AI summary.
export function summaryFormatCacheId(style:string,customFormat:string):string{
 const format=resolveSummaryFormat(style,customFormat);
 if(style!==CUSTOM_SUMMARY_FORMAT)return format;
 let hash=2166136261;
 for(let i=0;i<format.length;i++){
  hash=Math.imul(hash^format.charCodeAt(i),16777619);
 }
 return 'custom:'+format.length+':'+(hash>>>0).toString(16);
}
