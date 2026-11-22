export type Appearance = 'light' | 'system' | 'dark';
export type TextSize = 'normal' | 'large' | 'extra';
export type Palette = {
  dark: boolean; background: string; surface: string; panel: string;
  text: string; muted: string; border: string; accent: string; accentFaint: string;
  input: string; onAccent: string; overlay: string;
};
export const darkPalette: Palette = {
  dark: true, background:'#080808', surface:'#111111', panel:'#1B1B1B',
  text:'#F8F8F8', muted:'#999999', border:'#292929', accent:'#FF7323',
  accentFaint:'#342018', input:'#222222', onAccent:'#FFFFFF', overlay:'rgba(0,0,0,0.68)',
};
export const lightPalette: Palette = {
  dark: false, background:'#FFFFFF', surface:'#F7F7F7', panel:'#EEEEEE',
  text:'#171717', muted:'#6A6A6A', border:'#E5E5E5', accent:'#DC5915',
  accentFaint:'#FFF0E8', input:'#F3F3F3', onAccent:'#FFFFFF', overlay:'rgba(0,0,0,0.42)',
};
export function paletteFor(appearance:Appearance, systemDark:boolean):Palette{
  return appearance==='dark'||(appearance==='system'&&systemDark)?darkPalette:lightPalette;
}
export function articleFontSize(size:TextSize):number{return size==='extra'?22:size==='large'?19:17;}
