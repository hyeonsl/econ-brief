import React from 'react';
import {Ionicons} from '@expo/vector-icons';
/** Unified outlined sparkle for AI summaries throughout EconBrief. */
export function AiSparklesIcon({size=22,color}:{size?:number;color:string}){
 return <Ionicons name="sparkles-outline" size={size} color={color}/>;
}
