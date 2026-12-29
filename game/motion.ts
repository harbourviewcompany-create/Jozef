import type {Position} from '../packages/world-kernel/contracts.js';
import {samePosition,type MotionAnchor} from './motion-commit.js';
import {MOVE_INTERVAL} from './steering.js';

// Draw a step only after the displayed transform actually changes. This layer
// cannot edit the world or move a blocked player.
export function gait(){
 let last:Position|undefined,started=-Infinity,side=1,facing=1;
 let lastTime=-Infinity;
 let heading=-Math.PI/2,headingFrom=heading,headingTarget=heading;
 let from:Position|undefined,displayed:Position|undefined;
 let verticalStarted=-Infinity,verticalFrom:number|undefined;
 let action:'idle'|'walk'|'climb'='idle';
 let linearHorizontal=false;
 const progress=(at:number,start:number)=>Number.isFinite(start)&&Number.isFinite(at)?Math.min(1,Math.max(0,(at-start)/MOVE_INTERVAL)):1;
 const eased=(t:number)=>1-Math.pow(1-t,3);
 function horizontalAt(at:number,target:Position,origin:Position){
  const t=progress(at,started),b=linearHorizontal?t:eased(t);
  return {x:origin.x+(target.x-origin.x)*b,z:origin.z+(target.z-origin.z)*b};
 }
 function sample(position:Position,now:number,reduced:boolean,anchor?:MotionAnchor,steadyLevel=false){
  const priorTime=lastTime;
  // A suspended or restarted presentation clock must not animate stale movement.
  if(!Number.isFinite(now)||now<lastTime||now-lastTime>1000){
   last=undefined;from=undefined;displayed=undefined;linearHorizontal=false;started=-Infinity;verticalStarted=-Infinity;verticalFrom=undefined;action='idle';heading=headingTarget;headingFrom=headingTarget;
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
    // Reconstruct the previously admitted path at the new receipt, rather
    // than accumulating a frame of delay at every grid cell. Only use a
    // steady stride for exact, level, same-axis solo GPU transitions.
    let origin=displayed??last;
    const level=steadyLevel&&anchored&&!anchor.gravityAdjusted&&position.y===last.y;
    if(level&&from&&from.y===last.y&&origin.y===last.y){
     origin={...origin,...horizontalAt(anchor.at,last,from)};
    }
    linearHorizontal=!!level&&origin.y===position.y&&(origin.x===position.x||origin.z===position.z);
    from=origin;started=anchored?anchor.at:now;side*=-1;
    // A gravity-adjusted destination is canonical now, not at the receipt.
    // Reuse only the receipt's horizontal time; begin the vertical observation now.
    verticalFrom=from.y;verticalStarted=anchored&&!anchor.gravityAdjusted?anchor.at:now;
    headingFrom=heading;headingTarget=Math.atan2(dx,dz);
   }else if(!dx&&!dz&&Math.abs(position.y-last.y)===1){
    // Vertical physics must not restart an already admitted horizontal path
    // or its heading. Only the newly observed Y trajectory is redirected.
    action='climb';verticalFrom=(displayed??last).y;verticalStarted=now;
   }else if(dx||dz||position.y!==last.y){started=-Infinity;from=undefined;linearHorizontal=false;verticalStarted=-Infinity;verticalFrom=undefined;action='idle';}
  }
  last=position;
  if(reduced){started=-Infinity;from=undefined;linearHorizontal=false;verticalStarted=-Infinity;verticalFrom=undefined;action='idle';heading=headingTarget;headingFrom=headingTarget;}
  const t=progress(now,started);
  const verticalT=progress(now,verticalStarted);
  const blend=t<1&&from?(linearHorizontal?t:eased(t)):1;
  const verticalBlend=verticalT<1&&verticalFrom!==undefined?1-Math.pow(1-verticalT,3):1;
  const visual=blend<1||verticalBlend<1?{
   x:from&&blend<1?from.x+(position.x-from.x)*blend:position.x,
   y:verticalFrom!==undefined&&verticalBlend<1?verticalFrom+(position.y-verticalFrom)*verticalBlend:position.y,
   z:from&&blend<1?from.z+(position.z-from.z)*blend:position.z,
  }:position;
  displayed=visual;
  const turn=headingTarget-headingFrom;
  heading=t<1?headingFrom+Math.atan2(Math.sin(turn),Math.cos(turn))*eased(t):headingTarget;
  const cycle=t<1?t:verticalT;
  return {facing,heading,swing:cycle<1?side*Math.sin(Math.PI*cycle):0,moving:cycle<1,visual,action:cycle<1?action:'idle' as const};
 }
 return {sample};
}
export type Pose=ReturnType<ReturnType<typeof gait>['sample']>;

