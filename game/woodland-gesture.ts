import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';
import {decodeCommand} from '../packages/world-kernel/commands.js';
import {hasHatchet} from '../packages/world-kernel/woodland.js';

/** A presentation event derived only from a committed, exact harvest transition. */
export type ChopGesture=Readonly<{kind:'chop';hatchet:boolean}>;
export function woodlandGesture(before:PhysicalWorld,after:PhysicalWorld,actor:ActorId,action:unknown):ChopGesture|undefined{
 if(after.revision!==before.revision+1||before.seed!==after.seed||before.generator!==2||after.generator!==2||before.version!==after.version||!action||typeof action!=='object')return;
 try{
  const c=decodeCommand({...action,actor,id:'presentation',revision:before.revision});
  if(c.type!=='chop-hatchet'&&c.type!=='harvest-renewable')return;
  const hatchet=c.type==='chop-hatchet';
  if(before.woodland?.harvested[c.tree]||after.woodland?.version!==2||after.woodland.harvested[c.tree]!==actor)return;
  if(hatchet&&(!hasHatchet(before,actor)||!hasHatchet(after,actor)||
     after.woodland.hatchets![actor]!==((before.woodland?.version===2?before.woodland.hatchets?.[actor]:undefined)??0)+1))return;
  if(after.woodland.wood[actor]-(before.woodland?.wood[actor]??0)!==(hatchet?2:1))return;
  return {kind:'chop',hatchet};
 }catch{return;}
}
/** Eight bounded presentation phases, with an idle pose at both endpoints.
 * The leg gait and canonical position remain completely independent. */
export const CHOP_MS=440;
const angles=[0,.45,1.05,1.65,1.3,.35,-.75,-.35,0] as const;
export function chopPhase(elapsed:number):number{
 return Number.isFinite(elapsed)&&elapsed>=0&&elapsed<CHOP_MS?Math.min(7,Math.floor(elapsed/CHOP_MS*8)):0;
}
export function chopAngle(phase:number):number{return angles[phase]??0;}
