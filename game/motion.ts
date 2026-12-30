import type {Position} from '../packages/world-kernel/contracts.js';
import {samePosition,type MotionAnchor} from './motion-commit.js';
import {MOVE_INTERVAL,repeatInterval} from './steering.js';

// Draw a step only after the displayed transform actually changes. This layer
// cannot edit the world or move a blocked player.
export function gait(){
 let last:Position|undefined,started=-Infinity,side=1,facing=1;
 let lastTime=-Infinity;
 let heading=-Math.PI/2,headingFrom=heading,headingTarget=heading;
 let from:Position|undefined,displayed:Position|undefined;
 let linearGround=false,segmentDuration=MOVE_INTERVAL;
 let verticalStarted=-Infinity,verticalFrom:number|undefined;
 let action:'idle'|'walk'|'climb'='idle';
 function sample(position:Position,now:number,reduced:boolean,anchor?:MotionAnchor,fractional=false){
  const priorTime=lastTime;
  // A suspended or restarted presentation clock must not animate stale movement.
  if(!Number.isFinite(now)||now<lastTime||now-lastTime>1000){
   last=undefined;from=undefined;displayed=undefined;started=-Infinity;verticalStarted=-Infinity;verticalFrom=undefined;action='idle';heading=headingTarget;headingFrom=headingTarget;
  }
  lastTime=now;
  if(last){
   const dx=position.x-last.x,dz=position.z-last.z;
   if(dx!==0)facing=Math.sign(dx);
   const distance=Math.hypot(dx,dz);
   if((Math.abs(dx)+Math.abs(dz)===1||(fractional||anchor?.fractional)&&distance>0&&distance<=1)&&Math.abs(position.y-last.y)<=1){
    action=position.y>last.y?'climb':'walk';
    // The first rendered frame may already be later than the durable receipt.
    // Start from that receipt only when it is between these samples and
    // exactly describes this adjacent transition. Otherwise retain the
    // original sample-time animation, including coalesced/recovery steps.
    const anchored=anchor&&Number.isFinite(anchor.at)&&anchor.at>=priorTime&&anchor.at<=now&&samePosition(anchor.from,last)&&samePosition(anchor.to,position);
    const nextStart=anchored?anchor.at:now;
    const flat=position.y===last.y;
    // Consecutive flat steps have a constant displacement per unit time.
    // If the prior render preceded the receipt, evaluate the old segment at
    // that receipt rather than inheriting an increasingly late frame sample.
    const continuing=flat&&linearGround&&anchored&&from&&
     dx*(last.x-from.x)+dz*(last.z-from.z)>=0;
    const previousBlend=Math.max(0,Math.min(1,(nextStart-started)/segmentDuration));
    const origin=displayed??last;
    from=continuing&&from?{x:from.x+(last.x-from.x)*previousBlend,y:origin.y,z:from.z+(last.z-from.z)*previousBlend}:origin;
    linearGround=flat;started=nextStart;side*=-1;
    const duration=anchored?(anchor.walk?.duration??anchor.duration):undefined;
    segmentDuration=duration!==undefined&&Number.isFinite(duration)&&duration>=MOVE_INTERVAL&&duration<=repeatInterval(0)?duration:MOVE_INTERVAL;
    const intent=anchored?anchor.walk:undefined;
    // A gravity-adjusted destination is canonical now, not at the receipt.
    // Reuse only the receipt's horizontal time; begin the vertical observation now.
    verticalFrom=from.y;verticalStarted=anchored&&!anchor.gravityAdjusted?anchor.at:now;
    headingFrom=heading;
    // Animate facing toward the admitted analog direction, not each quantized
    // cardinal substep. Only an actual adjacent receipt can convey this hint.
    headingTarget=intent&&Number.isFinite(intent.heading)&&(Math.sin(intent.heading)*dx+Math.cos(intent.heading)*dz)>0?intent.heading:Math.atan2(dx,dz);
   }else if(!dx&&!dz&&Math.abs(position.y-last.y)===1){
    // Vertical physics must not restart an already admitted horizontal path
    // or its heading. Only the newly observed Y trajectory is redirected.
    action='climb';verticalFrom=(displayed??last).y;verticalStarted=now;
   }else if(dx||dz||position.y!==last.y){started=-Infinity;from=undefined;verticalStarted=-Infinity;verticalFrom=undefined;action='idle';}
  }
  last=position;
  if(reduced){started=-Infinity;from=undefined;verticalStarted=-Infinity;verticalFrom=undefined;action='idle';heading=headingTarget;headingFrom=headingTarget;}
  const t=Number.isFinite(started)&&Number.isFinite(now)?Math.max(0,(now-started)/segmentDuration):1;
  const verticalT=Number.isFinite(verticalStarted)&&Number.isFinite(now)?Math.max(0,(now-verticalStarted)/MOVE_INTERVAL):1;
  const turnBlend=t<1?1-Math.pow(1-t,3):1;
  const blend=t<1&&from?(linearGround?t:turnBlend):1;
  const verticalBlend=verticalT<1&&verticalFrom!==undefined?1-Math.pow(1-verticalT,3):1;
  const visual=blend<1||verticalBlend<1?{
   x:from&&blend<1?from.x+(position.x-from.x)*blend:position.x,
   y:verticalFrom!==undefined&&verticalBlend<1?verticalFrom+(position.y-verticalFrom)*verticalBlend:position.y,
   z:from&&blend<1?from.z+(position.z-from.z)*blend:position.z,
  }:position;
  displayed=visual;
  const turn=headingTarget-headingFrom;
  heading=t<1?headingFrom+Math.atan2(Math.sin(turn),Math.cos(turn))*turnBlend:headingTarget;
  const cycle=t<1?t:verticalT;
  return {facing,heading,swing:cycle<1?side*Math.sin(Math.PI*cycle):0,moving:cycle<1,visual,action:cycle<1?action:'idle' as const};
 }
 return {sample};
}
export type Pose=ReturnType<ReturnType<typeof gait>['sample']>;

