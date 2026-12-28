import type {Position} from '../packages/world-kernel/contracts.js';

export type MotionAnchor = Readonly<{from:Position;to:Position;at:number}>;
export const samePosition=(a:Position,b:Position)=>a.x===b.x&&a.y===b.y&&a.z===b.z;

// Presentation-only authority. One exact durable publication may be used once.
// Never retain a command, world snapshot, speculative transform or input across
// a perspective/mode/lifecycle boundary. A skipped publication is not replayed.
export function committedMotion(){
 let epoch=0;
 let next:{revision:number;anchor:MotionAnchor}|undefined;
 return {
  admission:()=>epoch,
  invalidate(){epoch++;next=undefined;},
  publish(admission:number|undefined,revision:number,from:Position|undefined,to:Position|undefined,at:number){
   next=undefined;
   if(admission!==epoch||!from||!to||!Number.isFinite(at)||!Number.isSafeInteger(revision)||revision<0||
    Math.abs(to.x-from.x)+Math.abs(to.z-from.z)!==1||Math.abs(to.y-from.y)>1)return;
   next={revision,anchor:{from:{...from},to:{...to},at}};
  },
  take(revision:number,position:Position):MotionAnchor|undefined{
   const entry=next;next=undefined;
   if(entry?.revision===revision&&samePosition(entry.anchor.to,position))return entry.anchor;
   return undefined;
  },
 };
}
