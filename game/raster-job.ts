import type {TerrainReadModel,Position,ChunkDirectory,FlatEdits,Voxel} from '../packages/world-kernel/contracts.js';
export const MAX_RASTER_EDITS=4096;
export type RasterView=Readonly<{p:Position;yaw:number;pitch:number;width:number;height:number;columns:number;rows:number}>;
export type RasterJob=Readonly<{id:number;terrain:TerrainReadModel;view:RasterView}>;
export type RasterResult=Readonly<{id:number;pixels:Uint8ClampedArray<ArrayBuffer>;depths:Float32Array<ArrayBuffer>;opaque:number;computeMs:number}>;
export function validRasterView(v:RasterView){
 return !!v&&!!v.p&&[v.p.x,v.p.y,v.p.z,v.yaw,v.pitch,v.width,v.height].every(Number.isFinite)&&Math.max(Math.abs(v.p.x),Math.abs(v.p.y),Math.abs(v.p.z))<=100000&&v.width>0&&v.width<=960&&v.height>0&&v.height<=960&&[v.columns,v.rows].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=400);
}
// Geometry-only immutable snapshot. A twelve-unit ray and the adjacent
// grass query fit inside the guarded box. No receipt/entity directory or
// unbounded flat-edit traversal is cloned to the worker. Dense regions
// exceed admission and must use the exact synchronous path, never truncate.
export function captureRasterTerrain(world:TerrainReadModel,p:Position,maxEdits=MAX_RASTER_EDITS):TerrainReadModel|undefined{
 if(![p.x,p.y,p.z].every(Number.isFinite)||Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>100000||!Number.isSafeInteger(maxEdits)||maxEdits<0||maxEdits>MAX_RASTER_EDITS)throw Error('Invalid raster capture');
 const x=Math.floor(p.x+.5),y=Math.floor(p.y+1.62),z=Math.floor(p.z+.5);
 const lo=[Math.max(-100000,x-13),Math.max(-100000,y-13),Math.max(-100000,z-13)] as const;
 const hi=[Math.min(100000,x+13),Math.min(100000,y+14),Math.min(100000,z+13)] as const;
 const base=world.generator===undefined?{seed:world.seed}:{seed:world.seed,generator:world.generator};
 let count=0;
 if(world.version===2){
  const chunks:Record<string,NonNullable<ChunkDirectory[string]>>={};
  for(let x=Math.floor(lo[0]/16);x<=Math.floor(hi[0]/16);x++)for(let y=Math.floor(lo[1]/16);y<=Math.floor(hi[1]/16);y++)for(let z=Math.floor(lo[2]/16);z<=Math.floor(hi[2]/16);z++){
   const key=[x,y,z].join(','),chunk=world.chunks[key];
   if(chunk){count+=Object.keys(chunk).length;if(count>maxEdits)return;chunks[key]=chunk;}
  }
  return {...base,version:2,chunks};
 }
 const edits:Record<string,Voxel>={};
 for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){
  const key=[x,y,z].join(','),edit:FlatEdits[string]|undefined=world.edits[key];
  if(edit!==undefined){if(++count>maxEdits)return;edits[key]=edit;}
 }
 return {...base,version:1,edits};
}
export function validRasterResult(value:unknown,id:number,view:RasterView):value is RasterResult{
 if(typeof value!=='object'||value===null)return false;
 const r=value as Partial<RasterResult>,size=view.columns*view.rows;
 return r.id===id&&r.pixels instanceof Uint8ClampedArray&&r.pixels.length===size*4&&r.pixels.buffer instanceof ArrayBuffer&&r.pixels.byteOffset===0&&r.pixels.buffer.byteLength===size*4&&r.depths instanceof Float32Array&&r.depths.length===size&&r.depths.buffer instanceof ArrayBuffer&&r.depths.byteOffset===0&&r.depths.buffer.byteLength===size*4&&r.pixels.buffer!==r.depths.buffer&&typeof r.opaque==='number'&&Number.isSafeInteger(r.opaque)&&r.opaque>=0&&r.opaque<=view.rows&&typeof r.computeMs==='number'&&Number.isFinite(r.computeMs)&&r.computeMs>=0;
}
