import type {Position,TerrainReadModel,ChunkDirectory} from '../packages/world-kernel/contracts.js';
import type {TerrainRegion} from './frontier-terrain.js';
export type RegionBounds=Readonly<{min:Position;max:Position}>;
export const REGION_JOB_VERTICES=4096, REGION_JOB_EDITS=1024;
export const REGION_JOB_BYTES=REGION_JOB_VERTICES*36+17*4+18*18*27;
export type RegionJob=Readonly<{id:number;bounds:RegionBounds;terrain:TerrainReadModel}>;
export type RegionResult=Readonly<{id:number;region:TerrainRegion}|{id:number;capacity:true}>;
export const regionKey=({min,max}:RegionBounds)=>`${min.x},${min.y},${min.z}:${max.x},${max.y},${max.z}`;
export function validRegionBounds(b:RegionBounds):boolean{
 return !!b&&!!b.min&&!!b.max&&(['x','y','z'] as const).every(k=>Number.isSafeInteger(b.min[k])&&Number.isSafeInteger(b.max[k])&&b.min[k]>=-99999&&b.max[k]<=99999&&b.max[k]>=b.min[k]&&b.max[k]-b.min[k]<(k==='y'?25:16));
}
// Capture only relevant canonical chunks and their one-voxel halo. Never
// clone world entities, receipts, or the full terrain directory. Dense or
// legacy inputs remain eligible for the synchronous exact path.
export function captureRegionTerrain(world:TerrainReadModel,b:RegionBounds):TerrainReadModel|undefined{
 if(!validRegionBounds(b)||world.version!==2)return;
 const chunks:Record<string,NonNullable<ChunkDirectory[string]>>={};
 const {min,max}=b;let count=0;
 for(let x=Math.floor((min.x-1)/16);x<=Math.floor((max.x+1)/16);x++)
 for(let y=Math.floor((min.y-1)/16);y<=Math.floor((max.y+1)/16);y++)
 for(let z=Math.floor((min.z-1)/16);z<=Math.floor((max.z+1)/16);z++){
  const key=[x,y,z].join(','),chunk=world.chunks[key];if(!chunk)continue;
  count+=Object.keys(chunk).length;if(count>REGION_JOB_EDITS)return;
  chunks[key]=chunk;
 }
 return world.generator===undefined?{version:2,seed:world.seed,chunks}:{version:2,seed:world.seed,generator:world.generator,chunks};
}
export function regionBytes(r:TerrainRegion){return r.mesh.positions.byteLength+r.mesh.normals.byteLength+r.mesh.colors.byteLength+r.rows.byteLength;}
export function validRegionResult(value:unknown,id:number,bounds:RegionBounds):value is RegionResult{
 if(!value||typeof value!=='object')return false;
 const r=value as {id?:unknown;capacity?:unknown;region?:TerrainRegion};
 if(r.id!==id)return false;
 if(r.capacity===true)return r.region===undefined;
 const a=r.region,m=a?.mesh,rows=a?.rows;
 if(!m||!(m.positions instanceof Float32Array)||!(m.normals instanceof Float32Array)||!(m.colors instanceof Float32Array)||!(rows instanceof Uint32Array))return false;
 const n=m.positions.length;
 if(n%18||n>REGION_JOB_VERTICES*3||m.normals.length!==n||m.colors.length!==n||
  rows.length!==bounds.max.x-bounds.min.x+2||rows[0]!==0||rows[rows.length-1]!==n)return false;
 // Reject oversized aliased backing buffers rather than allowing uncharged
 // memory retention. Worker constructs each channel independently.
 const arrays=[m.positions,m.normals,m.colors,rows];
 if(arrays.some(v=>v.byteOffset!==0||v.buffer.byteLength!==v.byteLength)||new Set(arrays.map(v=>v.buffer)).size!==4)return false;
 for(let i=1;i<rows.length;i++){
  if(rows[i]!<rows[i-1]!||rows[i]!%18)return false;
  const x=bounds.min.x+i-1;
  for(let j=rows[i-1]!;j<rows[i]!;j+=3){const px=m.positions[j]!;if(px<x||px>x+1)return false;}
 }
 for(let i=0;i<n;i+=3){
  const {min,max}=bounds,x=m.positions[i]!,y=m.positions[i+1]!,z=m.positions[i+2]!;
  if(![x,y,z].every(Number.isFinite)||x<min.x||x>max.x+1||y<min.y||y>max.y+1||z<min.z||z>max.z+1)return false;
  const nx=m.normals[i]!,ny=m.normals[i+1]!,nz=m.normals[i+2]!;
  if(![nx,ny,nz].every(v=>v===-1||v===0||v===1)||Math.abs(nx)+Math.abs(ny)+Math.abs(nz)!==1)return false;
  for(let k=0;k<3;k++){const c=m.colors[i+k]!;if(!Number.isFinite(c)||c<0||c>1)return false;}
 }
 return true;
}
// Horizontal lookahead only. Vertical changes remain synchronous until
// the exact elevation-specific generation is available.
export function predictedRegionCenter(center:Position,dx:number,dz:number):Position|undefined{
 if(!Number.isFinite(dx)||!Number.isFinite(dz)||(!dx&&!dz))return;
 const x=Math.abs(dx)>=Math.abs(dz)?center.x+Math.sign(dx)*8:center.x;
 const z=Math.abs(dz)>Math.abs(dx)?center.z+Math.sign(dz)*8:center.z;
 if(Math.abs(x)>99970||Math.abs(z)>99970||Math.abs(center.y)>99970)return;
 return {x,y:center.y,z};
}
