import {RenderingDependencies} from './dependencies.js';
import {voxel,terrainDependencies} from '../world-kernel/index.js';
import type {ActorId,PhysicalWorld,Material,Position} from '../world-kernel/contracts.js';

type ClassicGeometry=Readonly<{x:number;y:number;z:number;width:number;height:number;tiles:readonly (readonly (Material|null)[])[]}>;
type TerrainBlock=Readonly<Position&{material:Material}>;
type RegionWatch={directory:object;key:readonly unknown[]};
// One bounded immutable geometry entry per perspective, owned by the actual
// renderer. Entity snapshots are never retained. Public compatibility wrappers
// below still return defensive mutable copies to external callers.
export function createProjectionCache(){
 const graph=new RenderingDependencies<'classic-region'|'valley-region'|'classic-geometry'|'valley-geometry'>({'classic-region':[],'valley-region':[],'classic-geometry':['classic-region'],'valley-geometry':['valley-region']});
 let classicCache:ClassicGeometry|undefined,terrainCache:readonly TerrainBlock[]|undefined,orderedCache:readonly TerrainBlock[]|undefined;
 let classicWatch:RegionWatch|undefined,valleyWatch:RegionWatch|undefined,disposed=false;
 function assertLive(){if(disposed)throw Error('Projection cache disposed');}
 function observe(node:'classic-region'|'valley-region',watch:RegionWatch|undefined,world:PhysicalWorld,key:readonly unknown[],min:Position,max:Position):RegionWatch{
  const directory=world.version===2?world.chunks:world.edits;
  if(watch?.directory===directory&&key.length===watch.key.length&&key.every((v,i)=>Object.is(v,watch.key[i])))return watch;
  graph.observe(node,[...key,...terrainDependencies(world,min,max)]);return {directory,key};
 }
 function classic(world:PhysicalWorld,actor:ActorId,width=25,height=17){
  assertLive();if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>4096)throw Error('Invalid viewport');
  const p=world.entities[actor].position,x=p.x-Math.floor(width/2),y=p.y+Math.floor(height/2);
  const key=[world.seed,world.generator??0,world.version,x,y,p.z,width,height];
  classicWatch=observe('classic-region',classicWatch,world,key,{x,y:y-height+1,z:p.z},{x:x+width-1,y,z:p.z});
  graph.execute(['classic-geometry'],id=>{if(id==='classic-geometry')classicCache=Object.freeze({x,y,z:p.z,width,height,tiles:Object.freeze(Array.from({length:height},(_,r)=>Object.freeze(Array.from({length:width},(_,c)=>voxel(world,{x:x+c,y:y-r,z:p.z})))))});});
  const value=classicCache;if(!value)throw Error('Missing classic geometry');
  return {geometry:value,entities:Object.values(world.entities).filter(e=>e.position.z===p.z)};
 }
 function terrain(world:PhysicalWorld,actor:ActorId,radius=8){
  assertLive();if(!Number.isInteger(radius)||radius<1||radius>16)throw Error('Invalid radius');
  const p=world.entities[actor].position,key=[world.seed,world.generator??0,world.version,p.x,p.y,p.z,radius];
  valleyWatch=observe('valley-region',valleyWatch,world,key,{x:p.x-radius,y:p.y-4,z:p.z-radius},{x:p.x+radius,y:p.y+5,z:p.z+radius});
  graph.execute(['valley-geometry'],id=>{if(id!=='valley-geometry')return;
   const blocks:TerrainBlock[]=[];
   for(let x=p.x-radius;x<=p.x+radius;x++)for(let z=p.z-radius;z<=p.z+radius;z++)for(let y=p.y-4;y<=p.y+4;y++){
    const material=voxel(world,{x,y,z});if(material!==null&&voxel(world,{x,y:y+1,z})===null)blocks.push(Object.freeze({x,y,z,material}));
   }
   terrainCache=Object.freeze(blocks);orderedCache=Object.freeze([...blocks].sort((a,b)=>a.x+a.z-b.x-b.z||a.y-b.y));
  });
  if(!terrainCache||!orderedCache)throw Error('Missing valley geometry');
  return {blocks:terrainCache,orderedBlocks:orderedCache,entities:Object.values(world.entities)};
 }
 return {classic,terrain,revision:(view:'classic'|'valley')=>{assertLive();return graph.revision(view==='classic'?'classic-geometry':'valley-geometry');},dispose(){if(disposed)return;disposed=true;graph.dispose();classicCache=undefined;terrainCache=undefined;orderedCache=undefined;classicWatch=undefined;valleyWatch=undefined;}};
}
// Retain the historical public API for callers/tests. The actual game uses an
// independent disposable cache instead of retaining a global projection.
const compatibility=createProjectionCache();
export function classicView(world:PhysicalWorld,actor:ActorId,width=25,height=17){const {geometry,entities}=compatibility.classic(world,actor,width,height);return {...geometry,tiles:geometry.tiles.map(row=>[...row]),entities:entities.map(e=>structuredClone(e))};}
export function terrainView(world:PhysicalWorld,actor:ActorId,radius=8){const {blocks,entities}=compatibility.terrain(world,actor,radius);return {blocks:blocks.map(b=>({...b})),entities:structuredClone(entities)};}
export function projectionRevision(view:'classic'|'valley'){return compatibility.revision(view);}
