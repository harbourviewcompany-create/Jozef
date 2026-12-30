import {clearBody} from './collision.js';
import {voxel} from './index.js';
import {atUnits,footprint,units,validWalkVector,WALK_UNIT} from './subcell.js';
import type {ActorId,Entity,EntityDirectory,PhysicalWorld,Subcell} from './contracts.js';

// At most 16 swept substeps per command; each rectangle spans at most 2x2
// cells. Check the whole rectangle, not merely sampled endpoints, to
// eliminate corner tunneling between diagonal samples.
const SWEEP_STEP=16;
function columns(a:Subcell,b:Subcell,visit:(x:number,z:number)=>boolean){
 const box=footprint(a,b);
 if(box.minX< -100000||box.minZ< -100000||box.maxX>100000||box.maxZ>100000)return false;
 for(let x=box.minX;x<=box.maxX;x++)for(let z=box.minZ;z<=box.maxZ;z++)if(!visit(x,z))return false;
 return true;
}
export function footprintClear(w:PhysicalWorld,actor:ActorId,a:Subcell,b:Subcell,y:number,height=2,entities:EntityDirectory=w.entities){
 return columns(a,b,(x,z)=>clearBody(w,actor,{x,y,z},height,entities));
}
function solidAt(w:PhysicalWorld,a:Subcell,b:Subcell,y:number){
 if(y< -100000||y>100000)return false;
 let solid=false;
 const checked=columns(a,b,(x,z)=>{solid ||= voxel(w,{x,y,z})!==null;return true;});
 return checked&&solid;
}
function sweep(w:PhysicalWorld,actor:ActorId,e:Entity,dx:number,dz:number){
 const from=units(e),count=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/SWEEP_STEP);
 let prev=from,y=e.position.y,stepped=false;
 for(let i=1;i<=count;i++){
  const next={x:from.x+Math.trunc(dx*i/count),z:from.z+Math.trunc(dz*i/count)};
  if(!footprintClear(w,actor,prev,next,y)){
   // One grounded step-up per command, only in response to solid terrain.
   // Both current head clearance and the whole elevated sweep are required.
   if(stepped||!solidAt(w,prev,prev,y-1)||!solidAt(w,prev,next,y)||
      !footprintClear(w,actor,prev,prev,y+2,1)||!footprintClear(w,actor,prev,next,y+1))break;
   y++;stepped=true;
  }
  prev=next;
 }
 return atUnits(e,prev.x,y,prev.z);
}
export function sweptWalk(w:PhysicalWorld,actor:ActorId,dx:number,dz:number,slide=true):Entity{
 if(!validWalkVector(dx,dz))throw Error('Invalid walk displacement');
 const e=w.entities[actor],start=units(e),direct=sweep(w,actor,e,dx,dz),end=units(direct);
 if(end.x===start.x+dx&&end.z===start.z+dz)return direct;
 if(!slide||!dx||!dz)return direct;
 // Wall sliding remains a straight swept segment. Prefer the candidate with
 // the largest progress in the requested direction; deterministic tie order.
 const a=sweep(w,actor,e,dx,0),b=sweep(w,actor,e,0,dz);
 const score=(q:Entity)=>{const p=units(q);return dx*(p.x-start.x)+dz*(p.z-start.z);};
 let best=direct;
 for(const candidate of [a,b])if(score(candidate)>score(best))best=candidate;
 return best;
}
export function fullCardinalWalk(w:PhysicalWorld,actor:ActorId,dx:number,dz:number):Entity{
 const e=w.entities[actor],start=units(e),next=sweptWalk(w,actor,dx*WALK_UNIT,dz*WALK_UNIT,false),end=units(next);
 if(end.x!==start.x+dx*WALK_UNIT||end.z!==start.z+dz*WALK_UNIT)throw Error('Blocked movement');
 return next;
}
