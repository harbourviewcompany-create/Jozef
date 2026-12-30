import {clearFixed,visualPosition} from '../packages/world-kernel/locomotion.js';
import type {ActorId,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import type {Pose} from './motion.js';

// Interpolate only between observed authoritative ticks. Never extrapolate;
// corner crossings fall back to the latest confirmed collision-safe pose.
export function continuousPose(actor:ActorId){
 let prior:Position|undefined,target:Position|undefined,clock=-1,started=0;
 return (w:PhysicalWorld,now:number,reduced:boolean,legacy:Pose):Pose=>{
  const s=w.locomotion?.[actor];
  if(!s){prior=target=undefined;clock=-1;return legacy;}
  if(clock!==w.clock||!target){
   prior=target&&w.clock===clock+1?target:s.position;target=s.position;clock=w.clock;started=now;
  }
  const t=reduced?1:Math.min(1,Math.max(0,(now-started)/50));
  const from=prior??s.position,to=target??s.position;
  const p={x:Math.round(from.x+(to.x-from.x)*t),y:Math.round(from.y+(to.y-from.y)*t),z:Math.round(from.z+(to.z-from.z)*t)};
  // A grounded v2 step traverses vertical then horizontal clearance; the
  // straight diagonal chord may intersect the ledge even though both endpoints
  // are legal. Use the same swept order during the confirmed transition.
  const stepped=s.version===2&&to.y>from.y&&to.y-from.y<=1024&&s.velocity.y===0;
  const q=stepped?{x:Math.round(from.x+(to.x-from.x)*Math.max(0,2*t-1)),y:Math.round(from.y+(to.y-from.y)*Math.min(1,2*t)),z:Math.round(from.z+(to.z-from.z)*Math.max(0,2*t-1))}:p;
  const visual=visualPosition(t===1||clearFixed(w,actor,q)?q:s.position);
  const v=s.velocity,moving=!!(v.x||v.y||v.z)||t<1&&(from.x!==to.x||from.y!==to.y||from.z!==to.z);
  return {...legacy,visual,moving,heading:v.x||v.z?Math.atan2(v.x,v.z):legacy.heading,
   swing:moving&&!reduced?Math.sin((w.clock+t)*.85):0,action:moving?'walk':'idle'};
 };
}
