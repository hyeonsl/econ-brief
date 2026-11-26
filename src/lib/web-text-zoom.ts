// Text size for official webpages shown in the in-app WebView (percent of the page's own size).
// Android applies it natively through WebView.textZoom, which enlarges text without breaking layout.
export const WEB_TEXT_ZOOM_DEFAULT=100;
export const WEB_TEXT_ZOOM_MIN=70;
export const WEB_TEXT_ZOOM_MAX=200;
export const WEB_TEXT_ZOOM_STEP=10;
export const WEB_TEXT_ZOOM_PRESETS=[90,100,120,150,180] as const;

export function clampWebTextZoom(value:unknown):number{
 const n=typeof value==='number'?value:Number(value);
 if(!Number.isFinite(n))return WEB_TEXT_ZOOM_DEFAULT;
 const rounded=Math.round(n/WEB_TEXT_ZOOM_STEP)*WEB_TEXT_ZOOM_STEP;
 return Math.min(WEB_TEXT_ZOOM_MAX,Math.max(WEB_TEXT_ZOOM_MIN,rounded));
}
export function stepWebTextZoom(current:number,direction:1|-1):number{
 return clampWebTextZoom(clampWebTextZoom(current)+direction*WEB_TEXT_ZOOM_STEP);
}
/** Fallback for platforms without native textZoom (iOS): scale text through CSS. */
export function webTextZoomScript(zoom:number):string{
 const z=clampWebTextZoom(zoom);
 return "(function(){var s=document.documentElement&&document.documentElement.style;if(s){s.webkitTextSizeAdjust='"+z+"%';s.textSizeAdjust='"+z+"%';}})();true;";
}
