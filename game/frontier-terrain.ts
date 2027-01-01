import {writeVoxelColumn,VOXEL_AIR,VOXEL_DIRT} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,Position,TerrainReadModel} from '../packages/world-kernel/contracts.js';
export type TerrainMesh={positions:Float32Array;normals:Float32Array;colors:Float32Array};
export const MAX_TERRAIN_VERTICES=180_000;
// Exposed canonical voxel faces only; no second terrain generator or collision map.
export type TerrainRegion={mesh:TerrainMesh;rows:Uint32Array};
export function frontierTerrain(world:PhysicalWorld,center:Position,radius=20):TerrainMesh{
 if(!Number.isInteger(radius)||radius<1||radius>24)throw Error('Invalid frontier radius');
 return frontierTerrainRegion(world,{x:center.x-radius,y:center.y-10,z:center.z-radius},{x:center.x+radius,y:center.y+14,z:center.z+radius}).mesh;
}
// Inclusive region; keep the original x/z/y/face ordering. Row offsets let the
// regional cache interleave z tiles in exactly the same x-major triangle order.
export function frontierTerrainRegion(world:TerrainReadModel,min:Position,max:Position,admit?:(bytes:number)=>void,sampling?:Uint8Array,vertexLimit=MAX_TERRAIN_VERTICES):TerrainRegion{
 const sx=max.x-min.x+1,sy=max.y-min.y+1,sz=max.z-min.z+1;
 if(![min.x,min.y,min.z,max.x,max.y,max.z].every(Number.isSafeInteger)||sx<1||sx>49||sz<1||sz>49||sy<1||sy>25)throw Error('Invalid frontier terrain region');
 if(!Number.isSafeInteger(vertexLimit)||vertexLimit<0||vertexLimit>MAX_TERRAIN_VERTICES)throw Error('Invalid terrain vertex limit');
 const positions:number[]=[],normals:number[]=[],colors:number[]=[],rows:number[]=[0];
 // Build-local canonical voxel halo; no duplicate simulation authority.
 const sideZ=sz+2,vertical=sy+2,originX=min.x-1,originY=min.y-1,originZ=min.z-1;
 const required=(sx+2)*sideZ*vertical;
 const sampled=sampling??new Uint8Array(required);
 if(sampled.length<required)throw Error('Frontier halo capacity exceeded');
 // Precompute each halo column exactly once. The face loop then uses
 // constant-stride byte neighbors rather than calling a sampler six times.
 for(let x=originX;x<=max.x+1;x++)for(let z=originZ;z<=max.z+1;z++)
  writeVoxelColumn(world,x,z,originY,max.y+1,sampled,((x-originX)*sideZ+z-originZ)*vertical);
 const xStride=sideZ*vertical;
 const faceOrder=[0,1,2,0,2,3] as const;
 const faces=[
  {n:[0,1,0],v:[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]},
  {n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
  {n:[1,0,0],v:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]},
  {n:[-1,0,0],v:[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]},
  {n:[0,0,1],v:[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]},
  {n:[0,0,-1],v:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]},
 ] as const;
 const solid=(at:number)=>sampled[at]===VOXEL_AIR?0:1,strides=[xStride,1,vertical] as const;
 for(let x=min.x;x<=max.x;x++){
 for(let z=min.z;z<=max.z;z++)for(let y=min.y;y<=max.y;y++){
  const index0=((x-originX)*sideZ+z-originZ)*vertical+y-originY;
  const material=sampled[index0];if(material===VOXEL_AIR)continue;
  for(const face of faces){
   const [nx,ny,nz]=face.n;
   if(sampled[index0+nx*xStride+nz*vertical+ny]!==VOXEL_AIR)continue;
   if(positions.length/3+6>vertexLimit)throw Error('Frontier terrain geometry budget exceeded');
   const grass=material===VOXEL_DIRT&&ny===1;
   const tone=.94+(((x*73+z*31+y*17)&15)/15)*.12;
   const color=grass?[.40,.49,.20]:material!==VOXEL_DIRT?[.38,.43,.43]:[.40,.28,.18];
   const r=color[0]!*tone,g=color[1]!*tone,b=color[2]!*tone;
   for(const index of faceOrder){
    const v=face.v[index];if(!v)throw Error('Invalid terrain face');
    // Corner darkening: count the blocks crowding this vertex just outside the face.
    const front=index0+nx*xStride+nz*vertical+ny;
    const [u,w]=[0,1,2].filter(axis=>!face.n[axis]).map(axis=>(v[axis]?1:-1)*strides[axis]!) as [number,number];
    const a=solid(front+u),c=solid(front+w),ao=1-.13*(a&&c?3:a+c+solid(front+u+w));
    positions.push(x+v[0],y+v[1],z+v[2]);normals.push(nx,ny,nz);colors.push(r*ao,g*ao,b*ao);
   }
  }
 }
 rows.push(positions.length);
 }
 admit?.((positions.length+normals.length+colors.length+rows.length)*4);
 return {mesh:{positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Float32Array(colors)},rows:new Uint32Array(rows)};
}

// Bounded coarse far terrain apron. The near interaction zone remains exact voxels.
// Heights come from the same read-only canonical voxel query as local rendering.
export function frontierApron(center:Position,ground:(x:number,z:number)=>number):TerrainMesh{
 const positions:number[]=[],normals:number[]=[],colors:number[]=[];
 const step=4,radius=104;
 for(let x=center.x-radius;x<center.x+radius;x+=step)for(let z=center.z-radius;z<center.z+radius;z+=step){
  if(Math.abs(x-center.x)<20&&Math.abs(z-center.z)<20)continue;
  const corners=[[x,ground(x,z),z],[x+step,ground(x+step,z),z],[x+step,ground(x+step,z+step),z+step],[x,ground(x,z+step),z+step]];
  for(const index of [0,2,1,0,3,2]){
   const q=corners[index];if(!q)throw Error('Missing apron vertex');
   positions.push(...q);normals.push(0,1,0);
   const moss=.94+Math.sin(x*.1+z*.08)*.06;colors.push(.36*moss,.44*moss,.21*moss);
  }
 }
 return {positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Float32Array(colors)};
}
export function mergeTerrainMeshes(a:TerrainMesh,b:TerrainMesh):TerrainMesh{
 const merge=(x:Float32Array,y:Float32Array)=>{const all=new Float32Array(x.length+y.length);all.set(x);all.set(y,x.length);return all;};
 return {positions:merge(a.positions,b.positions),normals:merge(a.normals,b.normals),colors:merge(a.colors,b.colors)};
}
