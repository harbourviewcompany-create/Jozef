import {voxel} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
export type TerrainMesh={positions:Float32Array;normals:Float32Array;colors:Float32Array};
export const MAX_TERRAIN_VERTICES=180_000;
// Exposed canonical voxel faces only; no second terrain generator or collision map.
export function frontierTerrain(world:PhysicalWorld,center:Position,radius=20):TerrainMesh{
 if(!Number.isInteger(radius)||radius<1||radius>24)throw Error('Invalid frontier radius');
 const positions:number[]=[],normals:number[]=[],colors:number[]=[];
 const faces=[
  {n:[0,1,0],v:[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]},
  {n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
  {n:[1,0,0],v:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]},
  {n:[-1,0,0],v:[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]},
  {n:[0,0,1],v:[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]},
  {n:[0,0,-1],v:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]},
 ] as const;
 for(let x=center.x-radius;x<=center.x+radius;x++)for(let z=center.z-radius;z<=center.z+radius;z++)for(let y=center.y-10;y<=center.y+14;y++){
  const material=voxel(world,{x,y,z});if(!material)continue;
  for(const face of faces){
   const [nx,ny,nz]=face.n;
   if(voxel(world,{x:x+nx,y:y+ny,z:z+nz})!==null)continue;
   if(positions.length/3+6>MAX_TERRAIN_VERTICES)throw Error('Frontier terrain geometry budget exceeded');
   const grass=material==='dirt'&&ny===1;
   const tone=.94+(((x*73+z*31+y*17)&15)/15)*.12;
   const color=grass?[.40,.49,.20]:material==='stone'?[.38,.43,.43]:[.40,.28,.18];
   for(const index of [0,1,2,0,2,3]){
    const v=face.v[index];if(!v)throw Error('Invalid terrain face');
    positions.push(x+v[0],y+v[1],z+v[2]);normals.push(nx,ny,nz);colors.push(...color.map(c=>c*tone));
   }
  }
 }
 return {positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Float32Array(colors)};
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
