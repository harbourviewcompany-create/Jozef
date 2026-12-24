import {CHUNK_SIZE} from '../world-kernel/spatial.js';
import {voxel} from '../world-kernel/index.js';
import type {ActorId,PhysicalWorld,Material,Position} from '../world-kernel/contracts.js';

// One bounded geometry entry per perspective. Entity snapshots are never cached.
type ClassicGeometry={x:number;y:number;z:number;width:number;height:number;tiles:(Material|null)[][]};
type TerrainGeometry=(Position&{material:Material})[];
let classicCache:{key:string;value:ClassicGeometry}|undefined;
let terrainCache:{key:string;value:TerrainGeometry}|undefined;
// Region-local content keys include missing chunks and the surface-neighbor halo.
// Legacy flat saves retain the conservative fallback.
function terrainSignature(world:PhysicalWorld,min:Position,max:Position){
 if(world.version!==2)return JSON.stringify(world.edits);
 const chunks=[];
 for(let x=Math.floor(min.x/CHUNK_SIZE);x<=Math.floor(max.x/CHUNK_SIZE);x++)
 for(let y=Math.floor(min.y/CHUNK_SIZE);y<=Math.floor(max.y/CHUNK_SIZE);y++)
 for(let z=Math.floor(min.z/CHUNK_SIZE);z<=Math.floor(max.z/CHUNK_SIZE);z++){
  const k=[x,y,z].join(',');
  if(world.chunks[k])chunks.push([k,world.chunks[k]]);
 }
 return JSON.stringify(chunks);
}
export function classicView(world:PhysicalWorld,actor:ActorId,width=25,height=17){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>4096)throw Error('Invalid viewport');
 const p=world.entities[actor].position,x=p.x-Math.floor(width/2),y=p.y+Math.floor(height/2);
 const key=[world.seed,world.generator??1,world.version,terrainSignature(world,{x,y:y-height+1,z:p.z},{x:x+width-1,y,z:p.z}),x,y,p.z,width,height].join('/');
 if(classicCache?.key!==key){
  classicCache={key,value:{x,y,z:p.z,width,height,tiles:Array.from({length:height},(_,r)=>Array.from({length:width},(_,c)=>voxel(world,{x:x+c,y:y-r,z:p.z})))}};
 }
 const value=classicCache.value;
 return {...value,tiles:value.tiles.map(row=>row.slice()),entities:Object.values(world.entities).filter(e=>e.position.z===p.z).map(e=>structuredClone(e))};
}
export function terrainView(world:PhysicalWorld,actor:ActorId,radius=8){
 if(!Number.isInteger(radius)||radius<1||radius>16)throw Error('Invalid radius');
 const p=world.entities[actor].position,key=[world.seed,world.generator??1,world.version,terrainSignature(world,{x:p.x-radius,y:p.y-4,z:p.z-radius},{x:p.x+radius,y:p.y+5,z:p.z+radius}),p.x,p.y,p.z,radius].join('/');
 if(terrainCache?.key!==key){
  const blocks:TerrainGeometry=[];
  for(let x=p.x-radius;x<=p.x+radius;x++)for(let z=p.z-radius;z<=p.z+radius;z++)for(let y=p.y-4;y<=p.y+4;y++){
   const material=voxel(world,{x,y,z});if(material!==null&&voxel(world,{x,y:y+1,z})===null)blocks.push({x,y,z,material});
  }
  terrainCache={key,value:blocks};
 }
 return {blocks:terrainCache.value.map(b=>({...b})),entities:structuredClone(Object.values(world.entities))};
}
