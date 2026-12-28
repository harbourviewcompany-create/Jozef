import type {Position} from '../packages/world-kernel/contracts.js';
import {samePosition,type MotionAnchor} from './motion-commit.js';

// Draw a step only after the displayed transform actually changes. This layer
// cannot edit the world or move a blocked player.
export function gait(){
 let last:Position|undefined,started=-Infinity,side=1,facing=1;
 let lastTime=-Infinity;
 let heading=-Math.PI/2,headingFrom=heading,headingTarget=heading;
 let from:Position|undefined,displayed:Position|undefined;
 let action:'idle'|'walk'|'climb'='idle';
 function sample(position:Position,now:number,reduced:boolean,anchor?:MotionAnchor){
  const priorTime=lastTime;
  // A suspended or restarted presentation clock must not animate stale movement.
  if(!Number.isFinite(now)||now<lastTime||now-lastTime>1000){
   last=undefined;from=undefined;displayed=undefined;started=-Infinity;action='idle';heading=headingTarget;headingFrom=headingTarget;
  }
  lastTime=now;
  if(last){
   const dx=position.x-last.x,dz=position.z-last.z;
   if(dx!==0)facing=Math.sign(dx);
   if(Math.abs(dx)+Math.abs(dz)===1&&Math.abs(position.y-last.y)<=1){
    action=position.y>last.y?'climb':'walk';
    // The first rendered frame may already be later than the durable receipt.
    // Start from that receipt only when it is between these samples and
    // exactly describes this adjacent transition. Otherwise retain the
    // original sample-time animation, including coalesced/recovery steps.
    const anchored=anchor&&Number.isFinite(anchor.at)&&anchor.at>=priorTime&&anchor.at<=now&&samePosition(anchor.from,last)&&samePosition(anchor.to,position);
    from=displayed??last;started=anchored?anchor.at:now;side*=-1;
    headingFrom=heading;headingTarget=Math.atan2(dx,dz);
   }else if(!dx&&!dz&&Math.abs(position.y-last.y)===1){
    action='climb';from=displayed??last;started=now;
   }else if(dx||dz||position.y!==last.y){started=-Infinity;from=undefined;action='idle';}
  }
  last=position;
  if(reduced){started=-Infinity;from=undefined;action='idle';heading=headingTarget;headingFrom=headingTarget;}
  const t=Number.isFinite(started)&&Number.isFinite(now)?Math.max(0,(now-started)/190):1;
  const blend=t<1&&from?1-Math.pow(1-t,3):1;
  const visual=from&&blend<1?{x:from.x+(position.x-from.x)*blend,y:from.y+(position.y-from.y)*blend,z:from.z+(position.z-from.z)*blend}:position;
  displayed=visual;
  const turn=headingTarget-headingFrom;
  heading=t<1?headingFrom+Math.atan2(Math.sin(turn),Math.cos(turn))*blend:headingTarget;
  return {facing,heading,swing:t<1?side*Math.sin(Math.PI*t):0,moving:t<1,visual,action:t<1?action:'idle' as const};
 }
 return {sample};
}
export type Pose=ReturnType<ReturnType<typeof gait>['sample']>;

