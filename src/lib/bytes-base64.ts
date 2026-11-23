export function bytesToBase64(bytes:Uint8Array):string{
 const table='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 let out='';
 for(let i=0;i<bytes.length;i+=3){
  const a=bytes[i],b=i+1<bytes.length?bytes[i+1]:0,c=i+2<bytes.length?bytes[i+2]:0;
  out+=table[a>>>2]+table[((a&3)<<4)|(b>>>4)]+(i+1<bytes.length?table[((b&15)<<2)|(c>>>6)]:'=')+(i+2<bytes.length?table[c&63]:'=');
 }
 return out;
}
