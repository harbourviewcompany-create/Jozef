import {clearFixed,visualPosition} from '../packages/world-kernel/locomotion.js';
import type {ActorId,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import type {Pose} from './motion.js';

// Interpolate only between observed authoritative ticks. Never extrapolate;
// corner crossings fall back to the latest confirmed collision-safe pose.
export function continuousPose(actor:ActorId){
 let prior:Position|undefined,target:Position|undefined,clock=-1,started=0;
 let displayed:Position|undefined,heading:number|undefined,distance=0,lastTime=-Infinity;
 return (w:PhysicalWorld,now:number,reduced:boolean,legacy:Pose):Pose=>{
  const s=w.locomotion?.[actor];
  if(!s){prior=target=displayed=undefined;clock=-1;heading=undefined;distance=0;lastTime=-Infinity;return legacy;}
  const interrupted=!Number.isFinite(now)||now<lastTime||now-lastTime>1000||clock>=0&&(w.clock<clock||w.clock>clock+1);
  if(interrupted){prior=target=displayed=undefined;distance=0;clock=-1;}
  lastTime=now;heading??=legacy.heading;
  if(clock!==w.clock||!target){
   prior=target&&w.clock===clock+1?target:s.position;target=s.position;clock=w.clock;started=now;
  }
  const t=reduced||!Number.isFinite(now)?1:Math.min(1,Math.max(0,(now-started)/50));
  const from=prior??s.position,to=target??s.position;
  const p={x:Math.round(from.x+(to.x-from.x)*t),y:Math.round(from.y+(to.y-from.y)*t),z:Math.round(from.z+(to.z-from.z)*t)};
  // A grounded v2 step traverses vertical then horizontal clearance; the
  // straight diagonal chord may intersect the ledge even though both endpoints
  // are legal. Use the same swept order during the confirmed transition.
  const stepped=s.version===2&&to.y>from.y&&to.y-from.y<=1024&&s.velocity.y===0;
  const q=stepped?{x:Math.round(from.x+(to.x-from.x)*Math.max(0,2*t-1)),y:Math.round(from.y+(to.y-from.y)*Math.min(1,2*t)),z:Math.round(from.z+(to.z-from.z)*Math.max(0,2*t-1))}:p;
  const confirmed=q.x===s.position.x&&q.y===s.position.y&&q.z===s.position.z;
  const visual=visualPosition(t===1||confirmed||clearFixed(w,actor,q)?q:s.position);
  const v=s.velocity,moving=!!(v.x||v.y||v.z)||t<1&&(from.x!==to.x||from.y!==to.y||from.z!==to.z);
  const horizontal=displayed?Math.hypot(visual.x-displayed.x,visual.z-displayed.z):0;
  if(horizontal>0&&displayed)heading=Math.atan2(visual.x-displayed.x,visual.z-displayed.z);
  else if(v.x||v.z)heading=Math.atan2(v.x,v.z);
  // Walk cycles track actual confirmed travel, not elapsed world ticks. A
  // vertical-only or airborne transition never cycles the ground gait.
  const airborne=v.y!==0,ascending=to.y!==from.y;
  const walking=moving&&!airborne&&!ascending&&horizontal<=1&&(v.x!==0||v.z!==0||horizontal>0);
  if(walking&&!reduced)distance=(distance+horizontal)%1.2;
  else if(!walking||reduced)distance=0;
  // Discontinuous corrections do not contribute a stride; no world edits.
  displayed=visual;
  return {...legacy,visual,moving,heading,swing:walking&&!reduced?Math.sin(distance/1.2*Math.PI*2):0,
   action:moving?(airborne||ascending?'climb':'walk'):'idle'};
 };
}
