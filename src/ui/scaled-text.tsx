import React,{createContext,useContext} from 'react';
import {StyleSheet,Text as NativeText,TextInput as NativeTextInput,type TextProps,type TextInputProps} from 'react-native';
import {textScaleFactor,type TextSize} from './palette';

// The saved preference scales every native text control while preserving nested text inheritance.
const ScaleContext=createContext(1);
const NestedTextContext=createContext(false);
export function TextScaleProvider({size,children}:{size:TextSize;children:React.ReactNode}){
 return <ScaleContext.Provider value={textScaleFactor(size)}>{children}</ScaleContext.Provider>;
}
function scaledStyle(style:TextProps['style']|TextInputProps['style'],scale:number,nested=false){
 if(scale===1)return style;
 const flat=StyleSheet.flatten(style);
 const changes:{fontSize?:number;lineHeight?:number}={};
 if(typeof flat?.fontSize==='number')changes.fontSize=flat.fontSize*scale;
 else if(!nested)changes.fontSize=14*scale;
 if(typeof flat?.lineHeight==='number')changes.lineHeight=flat.lineHeight*scale;
 return Object.keys(changes).length?[style,changes]:style;
}
export const Text=React.forwardRef<React.ElementRef<typeof NativeText>,TextProps>((props,ref)=>{
 const scale=useContext(ScaleContext),nested=useContext(NestedTextContext);
 const text=<NativeText {...props} ref={ref} style={scaledStyle(props.style,scale,nested)}/>;
 // Only the outermost Text needs to publish the nested flag; skipping redundant providers keeps list rows lighter.
 return nested?text:<NestedTextContext.Provider value={true}>{text}</NestedTextContext.Provider>;
});
Text.displayName='ScaledText';
export const TextInput=React.forwardRef<React.ElementRef<typeof NativeTextInput>,TextInputProps>((props,ref)=>{
 const scale=useContext(ScaleContext);
 return <NativeTextInput {...props} ref={ref} style={scaledStyle(props.style,scale)}/>;
});
TextInput.displayName='ScaledTextInput';
