import {voxel} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';

// Presentation only: the committed body has already passed canonical collision.
// Check the actual eye's swept segment, including clearance, not the feet's
// cardinal grid path. A one-block climb/descent or a turn can then interpolate
// without exposing the inside of a solid voxel. No extrapolation or prediction.
export function firstPersonPosition(w:PhysicalWorld,canonical:Position,visual:Position,reduced:boolean):Position{
 if(reduced)return canonical;
 const dx=visual.x-canonical.x,dy=visual.y-canonical.y,dz=visual.z-canonical.z;
 if(![dx,dy,dz].every(Number.isFinite)||Math.abs(dx)+Math.abs(dz)>2||Math.abs(dy)>1||(!dx&&!dy&&!dz))return canonical;
 const ox=canonical.x+.5,oy=canonical.y+1.62,oz=canonical.z+.5,margin=.08;
 const min=(o:number,d:number)=>Math.floor(Math.min(o,o+d)-margin);
 const max=(o:number,d:number)=>Math.floor(Math.max(o,o+d)+margin);
 const minX=min(ox,dx),maxX=max(ox,dx),minY=min(oy,dy),maxY=max(oy,dy),minZ=min(oz,dz),maxZ=max(oz,dz);
 if(Math.max(Math.abs(minX),Math.abs(maxX),Math.abs(minY),Math.abs(maxY),Math.abs(minZ),Math.abs(maxZ))>100000)return canonical;
 for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++)for(let z=minZ;z<=maxZ;z++){
  if(voxel(w,{x,y,z})===null)continue;
  let lo=0,hi=1;
  for(const [o,d,v] of [[ox,dx,x],[oy,dy,y],[oz,dz,z]] as const){
   const a=v-margin,b=v+1+margin;
   if(d===0){if(o<a||o>b){lo=1;hi=0;break;}continue;}
   const t0=(a-o)/d,t1=(b-o)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
   if(lo>hi)break;
  }
  if(lo<=hi)return canonical;
 }
 return visual;
}
