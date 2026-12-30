import {MOVE_INTERVAL,repeatInterval} from './steering.js';
import type {Position} from '../packages/world-kernel/contracts.js';
import type {WalkPresentation} from './adventure-profile.js';

export type MotionAnchor = Readonly<{from:Position;to:Position;at:number;gravityAdjusted?:true;duration?:number;walk?:WalkPresentation;fractional?:true}>;
export const samePosition=(a:Position,b:Position)=>a.x===b.x&&a.y===b.y&&a.z===b.z;

// Presentation-only authority. One exact durable publication may be used once.
// Never retain a command, world snapshot, speculative transform or input across
// a perspective/mode/lifecycle boundary. A skipped publication is not replayed.
export function committedMotion(){
 let epoch=0;
 let next:{revision:number;anchor:MotionAnchor;clock:number|undefined}|undefined;
 return {
  admission:()=>epoch,
  invalidate(){epoch++;next=undefined;},
  publish(admission:number|undefined,revision:number,from:Position|undefined,to:Position|undefined,at:number,clock?:number,pacing?:number|WalkPresentation,fractional=false){
   next=undefined;
   const duration=typeof pacing==='number'?pacing:pacing?.duration;
   const walk=typeof pacing==='object'?pacing:undefined;
   if(admission!==epoch||!from||!to||!Number.isFinite(at)||!Number.isSafeInteger(revision)||revision<0||
    !(fractional?Math.hypot(to.x-from.x,to.z-from.z)>0&&Math.hypot(to.x-from.x,to.z-from.z)<=1:Math.abs(to.x-from.x)+Math.abs(to.z-from.z)===1)||Math.abs(to.y-from.y)>1)return;
   next={revision,anchor:{from:{...from},to:{...to},at,...(duration!==undefined&&Number.isFinite(duration)&&duration>=MOVE_INTERVAL&&duration<=repeatInterval(0)?{duration}:{}),...(walk?{walk:{...walk}}:{}),...(fractional?{fractional:true as const}:{})},clock};
  },
  take(revision:number,position:Position,clock?:number):MotionAnchor|undefined{
   const entry=next;next=undefined;
   if(entry?.revision!==revision)return undefined;
   const anchor=entry.anchor;
   if(samePosition(anchor.to,position))return anchor;
   // The same canonical revision can descend only through scheduled gravity.
   // Require a later observed gravity tick and an identical horizontal target;
   // do not accept coalesced moves, uphill drift or an unobserved destination.
   if(clock!==undefined&&entry.clock!==undefined&&Number.isSafeInteger(clock)&&Number.isSafeInteger(entry.clock)&&entry.clock>=0&&
    Math.floor(clock/2)>Math.floor(entry.clock/2)&&
    position.x===anchor.to.x&&position.z===anchor.to.z&&position.y===anchor.to.y-1&&Math.abs(position.y-anchor.from.y)<=1)
    return {...anchor,to:{...position},gravityAdjusted:true};
   return undefined;
  },
 };
}
