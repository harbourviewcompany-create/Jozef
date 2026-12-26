import {RenderingDependencies} from './dependencies.js';
import {voxel,terrainDependencies} from '../world-kernel/index.js';
import type {ActorId,PhysicalWorld,Material,Position} from '../world-kernel/contracts.js';

// One bounded geometry entry per perspective. Entity snapshots are never cached.
type ClassicGeometry={x:number;y:number;z:number;width:number;height:number;tiles:(Material|null)[][]};
type TerrainGeometry=(Position&{material:Material})[];
const graph=new RenderingDependencies<'classic-region'|'valley-region'|'classic-geometry'|'valley-geometry'>({'classic-region':[],'valley-region':[],'classic-geometry':['classic-region'],'valley-geometry':['valley-region']});
let classicCache:ClassicGeometry|undefined;
let terrainCache:TerrainGeometry|undefined;
export function classicView(world:PhysicalWorld,actor:ActorId,width=25,height=17){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>4096)throw Error('Invalid viewport');
 const p=world.entities[actor].position,x=p.x-Math.floor(width/2),y=p.y+Math.floor(height/2);
 const dependencies=terrainDependencies(world,{x,y:y-height+1,z:p.z},{x:x+width-1,y,z:p.z});
 const key=[world.seed,world.generator??0,world.version,x,y,p.z,width,height];
 graph.observe('classic-region',[...key,...dependencies]);
 graph.execute(['classic-geometry'],id=>{if(id==='classic-geometry')classicCache={x,y,z:p.z,width,height,tiles:Array.from({length:height},(_,r)=>Array.from({length:width},(_,c)=>voxel(world,{x:x+c,y:y-r,z:p.z})))};});
 const value=classicCache;if(!value)throw Error('Missing classic geometry');
 return {...value,tiles:value.tiles.map(row=>row.slice()),entities:Object.values(world.entities).filter(e=>e.position.z===p.z).map(e=>structuredClone(e))};
}
export function terrainView(world:PhysicalWorld,actor:ActorId,radius=8){
 if(!Number.isInteger(radius)||radius<1||radius>16)throw Error('Invalid radius');
 const p=world.entities[actor].position,dependencies=terrainDependencies(world,{x:p.x-radius,y:p.y-4,z:p.z-radius},{x:p.x+radius,y:p.y+5,z:p.z+radius});
 const key=[world.seed,world.generator??0,world.version,p.x,p.y,p.z,radius];
 graph.observe('valley-region',[...key,...dependencies]);
 graph.execute(['valley-geometry'],id=>{if(id!=='valley-geometry')return;
  const blocks:TerrainGeometry=[];
  for(let x=p.x-radius;x<=p.x+radius;x++)for(let z=p.z-radius;z<=p.z+radius;z++)for(let y=p.y-4;y<=p.y+4;y++){
   const material=voxel(world,{x,y,z});if(material!==null&&voxel(world,{x,y:y+1,z})===null)blocks.push({x,y,z,material});
  }
  terrainCache=blocks;
 });
 if(!terrainCache)throw Error('Missing valley geometry');
 return {blocks:terrainCache.map(b=>({...b})),entities:structuredClone(Object.values(world.entities))};
}

// Revision is read only after the corresponding projection has been built.
export function projectionRevision(view:'classic'|'valley'){return graph.revision(view==='classic'?'classic-geometry':'valley-geometry');}
