export type Appearance = 'light' | 'system' | 'dark';
export type TextSize = 'normal' | 'large' | 'extra';
export type AccentTone='orange'|'ocean'|'emerald'|'violet'|'teal'|'rose'|'crimson'|'amber';
export const ACCENT_OPTIONS:{id:AccentTone;label:string;dark:string;light:string}[]=[
 {id:'orange',label:'오렌지',dark:'#FF7323',light:'#DC5915'},
 {id:'ocean',label:'오션 블루',dark:'#65A7FF',light:'#145CC8'},
 {id:'emerald',label:'에메랄드',dark:'#52D49B',light:'#137F56'},
 {id:'violet',label:'바이올렛',dark:'#B69AFF',light:'#7045C6'},
 {id:'teal',label:'틸',dark:'#59D4D1',light:'#087E7D'},
 {id:'rose',label:'로즈',dark:'#FF94B5',light:'#C7356A'},
 {id:'crimson',label:'레드',dark:'#FF8383',light:'#CC343C'},
 {id:'amber',label:'골드',dark:'#F6BE54',light:'#9B6500'}
];
export type Palette={
 dark:boolean; background:string; surface:string; panel:string;
 text:string; muted:string; border:string; accent:string; accentFaint:string;
 input:string; onAccent:string; overlay:string;
};
const baseDark:Omit<Palette,'accent'|'accentFaint'>={
 dark:true, background:'#080808', surface:'#111111', panel:'#1B1B1B',
 text:'#F8F8F8', muted:'#999999', border:'#292929',
 input:'#222222', onAccent:'#FFFFFF', overlay:'rgba(0,0,0,0.68)'
};
const baseLight:Omit<Palette,'accent'|'accentFaint'>={
 dark:false, background:'#FFFFFF', surface:'#F7F7F7', panel:'#EEEEEE',
 text:'#171717', muted:'#6A6A6A', border:'#E5E5E5',
 input:'#F3F3F3', onAccent:'#FFFFFF', overlay:'rgba(0,0,0,0.42)'
};
const themeSurfaces:Record<AccentTone,{dark:Partial<Palette>;light:Partial<Palette>}>={
 orange:{dark:{},light:{}},
 ocean:{dark:{background:'#081421',surface:'#112333',panel:'#1A3043',border:'#254054',input:'#112637',accentFaint:'#153553'},light:{background:'#F6FAFF',surface:'#EBF3FE',panel:'#DCEAF9',border:'#CFDEEF',input:'#E9F2FC',accentFaint:'#DCEBFF'}},
 emerald:{dark:{background:'#071711',surface:'#10251C',panel:'#1A3427',border:'#294636',input:'#132D21',accentFaint:'#173927'},light:{background:'#F5FCF8',surface:'#EAF7EF',panel:'#D7EEE0',border:'#CDE3D5',input:'#E8F4ED',accentFaint:'#DDF3E5'}},
 violet:{dark:{background:'#130D20',surface:'#1F1730',panel:'#2B203F',border:'#3A2B50',input:'#271C39',accentFaint:'#322146'},light:{background:'#FAF8FF',surface:'#F2EDFC',panel:'#E8DEF8',border:'#DFD3F1',input:'#F1EAFB',accentFaint:'#EEE4FE'}},
 teal:{dark:{background:'#07191A',surface:'#10292B',panel:'#19393B',border:'#2A484A',input:'#143133',accentFaint:'#173D3D'},light:{background:'#F4FCFC',surface:'#E8F6F6',panel:'#D9EEEE',border:'#CCE2E2',input:'#E7F4F4',accentFaint:'#DCF4F1'}},
 rose:{dark:{background:'#1B0F18',surface:'#2A1924',panel:'#392332',border:'#4C3042',input:'#321E2B',accentFaint:'#442135'},light:{background:'#FFF8FB',surface:'#FCECF2',panel:'#F6DDE7',border:'#ECCED9',input:'#FCEAF0',accentFaint:'#FDE2ED'}},
 crimson:{dark:{background:'#1D0C0E',surface:'#2A1719',panel:'#3A2426',border:'#4C3032',input:'#341F22',accentFaint:'#482426'},light:{background:'#FFFAF9',surface:'#FCEEEE',panel:'#F7DEDE',border:'#EDCECE',input:'#F9E9E9',accentFaint:'#FCE2E2'}},
 amber:{dark:{background:'#1B1409',surface:'#2B2213',panel:'#3A301C',border:'#514229',input:'#332818',accentFaint:'#443318'},light:{background:'#FFFCF5',surface:'#FBF4E7',panel:'#F4E8CF',border:'#E9DAB9',input:'#F9F0DC',accentFaint:'#FAEDCE'}}
};
export function paletteFor(appearance:Appearance,systemDark:boolean,tone:AccentTone='orange'):Palette{
 const dark=appearance==='dark'||(appearance==='system'&&systemDark);
 const selected=ACCENT_OPTIONS.find(x=>x.id===tone)||ACCENT_OPTIONS[0];
 const surfaces=themeSurfaces[selected.id][dark?'dark':'light'];
 return {...(dark?baseDark:baseLight),...surfaces,accent:dark?selected.dark:selected.light,accentFaint:surfaces.accentFaint|| (dark?'#272125':'#F7F2EE')};
}
export function articleFontSize(size:TextSize):number{return size==='extra'?22:size==='large'?19:17;}
