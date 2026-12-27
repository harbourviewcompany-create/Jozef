import {highestSolidY} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {RenderingResources} from './render-resources.js';

const SIDE=211;
export const FRONTIER_GROUND_BYTES=SIDE*SIDE;
// Synchronous reconstruction-scoped scratch. The consumer cannot retain a
// usable sampler or its backing once the lease ends, even on interruption.
export function withFrontierGround<T>(owner:RenderingResources,world:PhysicalWorld,center:Position,consume:(ground:(x:number,z:number)=>number)=>T):T{
 const lease=owner.reserve(FRONTIER_GROUND_BYTES,'frontier decor column staging');
 let heights:Uint8Array|undefined;
 try{
  heights=new Uint8Array(SIDE*SIDE);
  const ground=(x:number,z:number)=>{
   if(!heights)throw Error('Frontier ground released');
   const a=Math.round(x),b=Math.round(z),dx=a-center.x,dz=b-center.z;
   if(!Number.isSafeInteger(dx)||!Number.isSafeInteger(dz)||Math.abs(dx)>105||Math.abs(dz)>105)throw Error('Frontier ground outside reconstruction region');
   const key=(dx+105)*SIDE+dz+105,known=heights[key]!;
   if(known)return center.y-11+known;
   const top=highestSolidY(world,a,b,center.y-10,center.y+14),code=top===undefined?1:top-center.y+12;
   heights[key]=code;return center.y-11+code;
  };
  return consume(ground);
 }finally{heights=undefined;lease.release();}
}
