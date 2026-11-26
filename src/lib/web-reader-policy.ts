/** EconBrief's conservative, local ad filter. This is not a paywall circumvention tool. */
export const AD_RESOURCE_HOSTS=[
 'doubleclick.net','googlesyndication.com','googleadservices.com','adservice.google.com',
 'amazon-adsystem.com','adnxs.com','adsrvr.org','criteo.com','criteo.net','taboola.com',
 'outbrain.com','pubmatic.com','rubiconproject.com','openx.net','adform.net',
 'smartadserver.com','casalemedia.com','yieldmo.com','3lift.com','sharethrough.com'
] as const;
export const AD_CSS_SELECTORS=[
 'ins.adsbygoogle','[data-ad-client]','[data-ad-slot]',
 '[id^="google_ads"]','[id^="div-gpt-ad"]','[class*="advertisement"]','[id*="advertisement"]',
 '[aria-label="Advertisement"]','[aria-label="Sponsored advertisement"]',
 '[data-testid="ad-container"]','[data-advertisement]','[data-ad-unit]',
 '.ad-slot','.ad-container','.ad-banner','.ads-banner','.sponsored-ad',
 'iframe[src*="doubleclick.net"]','iframe[src*="googlesyndication.com"]',
 'iframe[src*="amazon-adsystem.com"]'
] as const;
export type WebReaderOptions={
 blockAds:boolean;
 pinchZoom:boolean;
 imageZoom:boolean;
 chartZoom:boolean;
};
export function validSiteHostname(url:string):string{
 try{
  const u=new URL(url);
  return u.protocol==='https:'&&!u.username&&!u.password?u.hostname.toLowerCase():'';
 }catch{return '';}
}
export function adResourceHost(url:string):boolean{
 try{
  const host=new URL(url,'https://placeholder.invalid').hostname.toLowerCase();
  return AD_RESOURCE_HOSTS.some(domain=>host===domain||host.endsWith('.'+domain));
 }catch{return false;}
}
export function webReaderOptions(settings:{
 webAdBlockEnabled:boolean;webAdBlockExceptions:string[];
 webPinchZoomEnabled:boolean;webImageZoomEnabled:boolean;webChartZoomEnabled:boolean;
},url:string):WebReaderOptions{
 const host=validSiteHostname(url);
 return {
  blockAds:settings.webAdBlockEnabled&&!!host&&!settings.webAdBlockExceptions.includes(host),
  pinchZoom:settings.webPinchZoomEnabled,
  imageZoom:settings.webImageZoomEnabled,
  chartZoom:settings.webChartZoomEnabled
 };
}
