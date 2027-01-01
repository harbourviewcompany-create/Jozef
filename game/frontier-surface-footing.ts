// JW433: a conservative visual grounding correction, never a physics input.
// Only a proved, upward canonical support face may change the drawn foot Y.
import type {ActorId,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {voxel} from '../packages/world-kernel/index.js';
import {clearFixed,UNIT,visualPosition} from '../packages/world-kernel/locomotion.js';
import {walkPosition} from '../packages/world-kernel/subcell.js';
import type {SurfaceHit} from './valley-surface-nets.js';

export type GroundRay=(origin:Position,direction:Position,limit:number)=>SurfaceHit|undefined;
const MAX_OFFSET=.5, DOWN={x:0,y:-1,z:0};
export function surfaceFooting(world:PhysicalWorld,actor:ActorId,pose:Position,pick:GroundRay):Position{
 const entity=world.entities[actor];if(!entity||entity.kind!=='player')return pose;
 const state=world.locomotion?.[actor],anchor=state?visualPosition(state.position):walkPosition(entity);
 // Never change jumping, falling, a vertical interpolation, or a stale pose.
 if((state&&state.velocity.y!==0)||pose.y!==anchor.y||!Number.isInteger(anchor.y)||
    ![pose.x,pose.y,pose.z].every(Number.isFinite)||Math.hypot(pose.x-anchor.x,pose.z-anchor.z)>.5)return pose;
 const x=pose.x+.5,z=pose.z+.5,solid={x:Math.floor(x),y:anchor.y-1,z:Math.floor(z)};
 if(voxel(world,solid)===null||voxel(world,{...solid,y:anchor.y})!==null)return pose;
 const ax=Math.floor(anchor.x+.5),az=Math.floor(anchor.z+.5);
 if(voxel(world,{x:ax,y:anchor.y-1,z:az})===null)return pose;
 const hit=pick({x,y:anchor.y+MAX_OFFSET,z},DOWN,MAX_OFFSET*2);
 if(!hit||hit.outward.x!==0||hit.outward.y!==1||hit.outward.z!==0||
    hit.solid.x!==solid.x||hit.solid.y!==solid.y||hit.solid.z!==solid.z)return pose;
 const y=hit.point.y,delta=y-anchor.y;
 if(!Number.isFinite(y)||Math.abs(delta)>MAX_OFFSET||delta===0||
    hit.point.x!==x||hit.point.z!==z)return pose;
 // Do not visibly push the head into a canonical obstruction. Lowering is
 // a projection of the existing support face, not a locomotion displacement.
 if(delta>0&&!clearFixed(world,actor,{x:Math.round(x*UNIT),y:Math.ceil(y*UNIT),z:Math.round(z*UNIT)}))return pose;
 return {...pose,y};
}
