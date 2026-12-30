import {overlapsLegacyBody} from './locomotion.js';
import {occupiesColumn} from './subcell.js';
import {voxel} from './index.js';
import type {ActorId,EntityDirectory,EntityKind,PhysicalWorld,Position} from './contracts.js';

// Heights are in cells. Workshop and citizen art sits in the walkable backdrop.
const bodies:Readonly<Record<EntityKind,{height:number;solid:boolean}>>={
 player:{height:2,solid:true},citizen:{height:2,solid:false},building:{height:2,solid:false},
 vehicle:{height:2,solid:true},animal:{height:1,solid:false}
};

export function clearBody(w:PhysicalWorld,actor:ActorId,p:Position,height=bodies.player.height,entities:EntityDirectory=w.entities){
 if(!Number.isInteger(height)||height<1||height>16||Math.abs(p.x)>100000||Math.abs(p.z)>100000||
    p.y< -100000||p.y+height-1>100000)return false;
 for(let offset=0;offset<height;offset++)if(voxel(w,offset?{...p,y:p.y+offset}:p)!==null)return false;
 if(overlapsLegacyBody(w,actor,p,height,entities))return false;
 for(const id in entities){
  const e=entities[id];
  if(!e||id===actor||!bodies[e.kind].solid)continue;
  if((id==='p1'||id==='p2')&&w.locomotion?.[id])continue;
  const q=e.position;
  if(occupiesColumn(e,p.x,p.z)&&p.y<q.y+bodies[e.kind].height&&p.y+height>q.y)return false;
 }
 return true;
}
