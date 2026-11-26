export type Appearance='light'|'system'|'dark';
export type TextSize='normal'|'large'|'extra';
export type AccentTone='orange'|'ocean'|'emerald'|'violet'|'teal'|'rose'|'crimson'|'amber';
// Muted pastel highlights. Labels remain distinct and readable; only surface tints change across themes.
export const ACCENT_OPTIONS:{id:AccentTone;label:string;dark:string;light:string}[]=[
 {id:'orange',label:'오렌지',dark:'#D1A08D',light:'#8D6453'},
 {id:'ocean',label:'오션 블루',dark:'#A0B8D0',light:'#516F90'},
 {id:'emerald',label:'에메랄드',dark:'#92BCAA',light:'#4D7664'},
 {id:'violet',label:'바이올렛',dark:'#B3A4CF',light:'#6C6089'},
 {id:'teal',label:'틸',dark:'#91B9B7',light:'#477674'},
 {id:'rose',label:'로즈',dark:'#C8A4B7',light:'#885B71'},
 {id:'crimson',label:'레드',dark:'#CDA2A4',light:'#8C5A5F'},
 {id:'amber',label:'골드',dark:'#D2B98B',light:'#826B44'}
];
export type Palette={
 dark:boolean;background:string;surface:string;panel:string;
 text:string;muted:string;border:string;accent:string;accentFaint:string;
 input:string;onAccent:string;overlay:string;
};
const baseDark:Omit<Palette,'accent'|'accentFaint'>={
 dark:true,background:'#16191C',surface:'#1E2225',panel:'#292D31',
 text:'#F0F2F3',muted:'#A7ADB1',border:'#394047',
 input:'#282D31',onAccent:'#182025',overlay:'rgba(0,0,0,0.62)'
};
const baseLight:Omit<Palette,'accent'|'accentFaint'>={
 dark:false,background:'#FAFAFA',surface:'#F5F6F6',panel:'#EAECED',
 text:'#24292D',muted:'#69747A',border:'#DDE2E4',
 input:'#F0F2F3',onAccent:'#FFFFFF',overlay:'rgba(20,25,30,0.36)'
};
// Intentionally very low saturation on backgrounds, panels and chips.
// Dark mode stays charcoal rather than a deep, highly saturated theme color.
const themeSurfaces:Record<AccentTone,{dark:Partial<Palette>;light:Partial<Palette>}>={
 orange:{dark:{background:'#1B1A19',surface:'#242321',panel:'#302E2B',border:'#42403C',input:'#2C2A28',accentFaint:'#3A302D'},light:{background:'#FCFBF9',surface:'#F8F6F4',panel:'#F0EBE6',border:'#E5DED8',input:'#F6F2EE',accentFaint:'#F1E5DE'}},
 ocean:{dark:{background:'#171B20',surface:'#20262B',panel:'#2B3339',border:'#3B454D',input:'#2A3138',accentFaint:'#303D49'},light:{background:'#FAFBFC',surface:'#F5F7FA',panel:'#EAF0F4',border:'#DAE3EB',input:'#F0F4F7',accentFaint:'#E2EAF2'}},
 emerald:{dark:{background:'#171D1B',surface:'#202824',panel:'#2B3530',border:'#3C4841',input:'#29332E',accentFaint:'#2F4037'},light:{background:'#FAFCFA',surface:'#F5F8F6',panel:'#EAF0EC',border:'#DCE7DF',input:'#F0F5F1',accentFaint:'#E1EDE4'}},
 violet:{dark:{background:'#1B1920',surface:'#25222B',panel:'#322E39',border:'#46404F',input:'#2F2B36',accentFaint:'#3A3448'},light:{background:'#FBFAFC',surface:'#F7F5FA',panel:'#EEEBF3',border:'#E2DDEA',input:'#F3F0F7',accentFaint:'#E9E2F1'}},
 teal:{dark:{background:'#171D1D',surface:'#212829',panel:'#2B3637',border:'#3E4949',input:'#2A3435',accentFaint:'#314142'},light:{background:'#FAFCFC',surface:'#F5F9F9',panel:'#E9F0F0',border:'#DBE6E6',input:'#EFF5F5',accentFaint:'#DFEBEB'}},
 rose:{dark:{background:'#1E1A1D',surface:'#282227',panel:'#352D33',border:'#484048',input:'#312B30',accentFaint:'#40323B'},light:{background:'#FCFBFC',surface:'#FAF6F8',panel:'#F2EAEE',border:'#E9DDE3',input:'#F7F1F4',accentFaint:'#F2E3E9'}},
 crimson:{dark:{background:'#1E1A1B',surface:'#282325',panel:'#352E30',border:'#484143',input:'#312B2D',accentFaint:'#403235'},light:{background:'#FCFBFB',surface:'#FAF6F6',panel:'#F1EAEA',border:'#E8DEDE',input:'#F7F1F1',accentFaint:'#F3E5E5'}},
 amber:{dark:{background:'#1D1C19',surface:'#272621',panel:'#34312B',border:'#46433C',input:'#302E28',accentFaint:'#403B2F'},light:{background:'#FCFCFA',surface:'#F9F8F4',panel:'#F2EFE6',border:'#E8E3D9',input:'#F6F4ED',accentFaint:'#F1EADD'}}
};
export function paletteFor(appearance:Appearance,systemDark:boolean,tone:AccentTone='ocean'):Palette{
 const dark=appearance==='dark'||(appearance==='system'&&systemDark);
 const selected=ACCENT_OPTIONS.find(item=>item.id===tone)||ACCENT_OPTIONS.find(item=>item.id==='ocean')!;
 const surfaces=themeSurfaces[selected.id][dark?'dark':'light'];
 return {...(dark?baseDark:baseLight),...surfaces,accent:dark?selected.dark:selected.light,accentFaint:surfaces.accentFaint||(dark?'#34373B':'#F0F2F2')};
}
export function articleFontSize(size:TextSize):number{return size==='extra'?22:size==='large'?19:17;}
export const textScaleFactor=(size:TextSize):number=>articleFontSize(size)/articleFontSize('normal');
