import {highestSolidY} from '../packages/world-kernel/index.js';
import type {ChunkDirectory,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {CHUNK_SIZE} from '../packages/world-kernel/spatial.js';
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

// Exact, bounded rolling cache for the wide apron/vegetation column queries.
// Absolute-coordinate ring slots are reusable only within the previous
// window and identical terrain generation/elevation interval. Chunk edits invalidate only
// their intersecting columns. No stale edits.
export class FrontierGroundCache{
 private data:Uint8Array|undefined;
 private lease:ReturnType<RenderingResources['reserve']>|undefined;
 private prior:{directory:object;seed:number;generator:number|undefined;version:number;center:Position}|undefined;
 private active=false;private hits=0;private misses=0;private invalidated=0;
 constructor(private readonly owner:RenderingResources,private readonly query=highestSolidY){}
 private index(x:number,z:number){return ((x%SIDE+SIDE)%SIDE)*SIDE+(z%SIDE+SIDE)%SIDE;}
 trim(){if(this.active)return;this.data=undefined;this.prior=undefined;this.lease?.release();this.lease=undefined;}
 withGround<T>(world:PhysicalWorld,center:Position,consume:(ground:(x:number,z:number)=>number)=>T):T{
  if(this.active)throw Error('Reentrant frontier ground cache');
  if(!this.data){
   this.lease=this.owner.reserve(FRONTIER_GROUND_BYTES,'frontier rolling ground columns');
   try{this.data=new Uint8Array(FRONTIER_GROUND_BYTES);}catch(error){this.trim();throw error;}
  }
  const data=this.data,directory=world.version===2?world.chunks:world.edits,p=this.prior;
  const same=p&&(p.directory===directory||world.version===2)&&p.seed===world.seed&&p.generator===world.generator&&p.version===world.version&&p.center.y===center.y;
  const dx=same?center.x-p.center.x:SIDE,dz=same?center.z-p.center.z:SIDE;
  if(Math.abs(dx)>=SIDE||Math.abs(dz)>=SIDE)data.fill(0);
  else{
   // Clear only entering stripes; modulo slots outside the overlap otherwise
   // alias an evicted column. Corners can be cleared twice harmlessly.
   const x0=center.x-105,x1=center.x+105,z0=center.z-105,z1=center.z+105;
   if(dx>0)for(let x=x1-dx+1;x<=x1;x++)for(let z=z0;z<=z1;z++)data[this.index(x,z)]=0;
   if(dx<0)for(let x=x0;x<x0-dx;x++)for(let z=z0;z<=z1;z++)data[this.index(x,z)]=0;
   if(dz>0)for(let z=z1-dz+1;z<=z1;z++)for(let x=x0;x<=x1;x++)data[this.index(x,z)]=0;
   if(dz<0)for(let z=z0;z<z0-dz;z++)for(let x=x0;x<=x1;x++)data[this.index(x,z)]=0;
   if(p&&world.version===2&&p.directory!==directory){
    const old=p.directory as ChunkDirectory,next=world.chunks,size=CHUNK_SIZE;
    const ax=Math.max(x0,p.center.x-105),bx=Math.min(x1,p.center.x+105);
    const az=Math.max(z0,p.center.z-105),bz=Math.min(z1,p.center.z+105);
    const low=Math.floor((center.y-10)/size),high=Math.floor((center.y+14)/size);
    for(let cx=Math.floor(ax/size);cx<=Math.floor(bx/size);cx++)for(let cz=Math.floor(az/size);cz<=Math.floor(bz/size);cz++){
     let changed=false;
     for(let cy=low;cy<=high;cy++){const key=[cx,cy,cz].join(',');if(old[key]!==next[key]){changed=true;break;}}
     if(changed)for(let x=Math.max(ax,cx*size);x<=Math.min(bx,(cx+1)*size-1);x++)for(let z=Math.max(az,cz*size);z<=Math.min(bz,(cz+1)*size-1);z++){
      const key=this.index(x,z);if(data[key]){data[key]=0;this.invalidated++;}
     }
    }
   }
  }
  this.prior={directory,seed:world.seed,generator:world.generator,version:world.version,center:{...center}};
  this.active=true;let valid=true;
  try{
   return consume((x,z)=>{
    if(!valid)throw Error('Frontier ground released');
    const a=Math.round(x),b=Math.round(z);
    if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||Math.abs(a-center.x)>105||Math.abs(b-center.z)>105)throw Error('Frontier ground outside reconstruction region');
    const key=this.index(a,b),known=data[key]!;
    if(known){this.hits++;return center.y-11+known;}
    const top=this.query(world,a,b,center.y-10,center.y+14),code=top===undefined?1:top-center.y+12;
    data[key]=code;this.misses++;return center.y-11+code;
   });
  }finally{valid=false;this.active=false;}
 }
 report(){return {hits:this.hits,misses:this.misses,invalidatedColumns:this.invalidated,bytes:this.lease?.bytes??0};}
}
