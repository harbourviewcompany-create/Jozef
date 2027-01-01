import {occupiesBlock,interactionOrigin} from './locomotion.js';
import {occupiesColumn} from './subcell.js';
import {revision,resourceQuantity,nextRevision} from './domain.js';
import {partition,readEdit,writeEdit,address,CHUNK_SIZE} from './spatial.js';
import {generatedVoxel,generatedElevation,materialAtElevation} from './geography.js';
import type {World,PhysicalWorld,TerrainReadModel,Position,Voxel,Material,Command,TerrainGenerator} from './contracts.js';
type State=World|PhysicalWorld;
type TerrainCommand=Extract<Command,{type:'mine'|'build'}>;
export type TerrainIntent=Pick<Extract<TerrainCommand,{type:'mine'}>,'actor'|'position'|'type'>|Pick<Extract<TerrainCommand,{type:'build'}>,'actor'|'position'|'type'|'material'>;
const valid=(p:Position)=>p&&[p.x,p.y,p.z].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=100000);
const key=(p:Position)=>[p.x,p.y,p.z].join(',');
export function createWorld(seed=1):World{if(!Number.isSafeInteger(seed))throw Error('Invalid seed');return {version:1,seed,revision:revision(0),edits:{},players:{p1:{stone:resourceQuantity(0),dirt:resourceQuantity(0)},p2:{stone:resourceQuantity(0),dirt:resourceQuantity(0)}},receipts:{}};}
export function createFoundingWorld(seed=1,generator:TerrainGenerator=1):World{if(generator!==1&&generator!==2)throw Error('Unsupported generator');return {...createWorld(seed),generator};}
export function upgradeSpatial(world:State):State{if(world.version===2)return world;if(world.version!==1)throw Error('Unsupported world version');const {edits,...rest}=world;return {...rest,version:2,chunks:partition(edits)};}
const legacyVoxel=(y:number):Voxel=>y<0?'stone':y===0?'dirt':null;
export function voxel(world:TerrainReadModel,p:Position):Voxel{if(!valid(p))throw Error('Invalid position');if(world.generator!==undefined&&world.generator!==1&&world.generator!==2)throw Error('Unsupported generator');if(world.version===2){const e=readEdit(world.chunks,p);if(e.present)return e.value;}else{const v=world.edits[key(p)];if(v!==undefined)return v;}return world.generator!==undefined?generatedVoxel(world.seed,p.x,p.y,p.z,world.generator):legacyVoxel(p.y);}
// Original soil is the stable root of decorative vegetation. A terrain edit
// can clear or bury that root, but cannot teleport the original plant up/down
// a column. No new inventory item, mutable renderer state or save format.
export function supportsRootedVegetation(world:TerrainReadModel,x:number,z:number,surfaceTop:number):boolean{
 if(!valid({x,y:surfaceTop,z})||surfaceTop>=100000)return false;
 const root=world.generator!==undefined?generatedElevation(world.seed,x,z,world.generator):0;
 if(surfaceTop!==root)return false;
 if(world.generator!==undefined&&world.generator!==1&&world.generator!==2)throw Error('Unsupported generator');
 // The original root is always dirt and the cell above it is always air.
 // Read overrides only; avoid recomputing procedural elevation for both voxels.
 const edit=(y:number):Voxel|undefined=>{
  if(world.version===2){const a=address({x,y,z});return world.chunks[a.chunk]?.[a.index];}
  return world.edits[key({x,y,z})];
 };
 const soil=edit(root);
 if(soil!==undefined&&soil!=='dirt')return false;
 const above=edit(root+1);
 return above===undefined||above===null;
}
// A caller-owned bounded column query. Codes deliberately match the renderer's
// halo representation: 0 is uninitialized, 1 air, 2 dirt, 3 stone.
// Preserve explicit null edits and the legacy flat generator; compute the
// procedural elevation once per column and address each vertical chunk once.
export const MAX_VOXEL_COLUMN=64;
export const VOXEL_AIR=1,VOXEL_DIRT=2,VOXEL_STONE=3;
export function writeVoxelColumn(world:TerrainReadModel,x:number,z:number,minY:number,maxY:number,out:Uint8Array,offset=0):void{
 const count=maxY-minY+1;
 if(!valid({x,y:minY,z})||!valid({x,y:maxY,z})||count<1||count>MAX_VOXEL_COLUMN||
    !Number.isSafeInteger(offset)||offset<0||offset>out.length-count)throw Error('Invalid voxel column');
 if(world.generator!==undefined&&world.generator!==1&&world.generator!==2)throw Error('Unsupported generator');
 let h:number|undefined;const generated=world.generator!==undefined;
 if(world.version===2){
  for(let y=minY;y<=maxY;){
   const a=address({x,y,z}),chunk=world.chunks[a.chunk];
   const end=Math.min(maxY,(Math.floor(y/CHUNK_SIZE)+1)*CHUNK_SIZE-1);
   let index=a.index;
   for(;y<=end;y++,index+=CHUNK_SIZE){
    const edit=chunk?.[index],v=edit!==undefined?edit:generated?materialAtElevation(h??=generatedElevation(world.seed,x,z,world.generator),y):legacyVoxel(y);
    out[offset++]=v===null?VOXEL_AIR:v==='dirt'?VOXEL_DIRT:VOXEL_STONE;
   }
  }
 }else{
  for(let y=minY;y<=maxY;y++){
   const edit=world.edits[key({x,y,z})],v=edit!==undefined?edit:generated?materialAtElevation(h??=generatedElevation(world.seed,x,z,world.generator),y):legacyVoxel(y);
   out[offset++]=v===null?VOXEL_AIR:v==='dirt'?VOXEL_DIRT:VOXEL_STONE;
  }
 }
}
// Exact topmost solid in the same bounded interval. Empty immutable chunks
// have no overrides; skip their entire above-ground span in one operation.
export function highestSolidY(world:State,x:number,z:number,minY:number,maxY:number):number|undefined{
 if(!valid({x,y:minY,z})||!valid({x,y:maxY,z})||maxY<minY||maxY-minY+1>MAX_VOXEL_COLUMN)throw Error('Invalid voxel column');
 if(world.generator!==undefined&&world.generator!==1&&world.generator!==2)throw Error('Unsupported generator');
 let h:number|undefined;const generated=world.generator!==undefined;
 if(world.version===2){
  for(let y=maxY;y>=minY;){
   const a=address({x,y,z}),chunk=world.chunks[a.chunk],start=Math.max(minY,Math.floor(y/CHUNK_SIZE)*CHUNK_SIZE);
   if(!chunk){
    const top=Math.min(y,generated?(h??=generatedElevation(world.seed,x,z,world.generator)):0);
    if(top>=start)return top;
    y=start-1;continue;
   }
   let index=a.index;
   for(;y>=start;y--,index-=CHUNK_SIZE){
    const edit=chunk[index];
    if(edit!==undefined){if(edit!==null)return y;}
    else if(y<=(generated?(h??=generatedElevation(world.seed,x,z,world.generator)):0))return y;
   }
  }
 }else{
  for(let y=maxY;y>=minY;y--){
   const edit=world.edits[key({x,y,z})];
   if(edit!==undefined){if(edit!==null)return y;}
   else if(y<=(generated?(h??=generatedElevation(world.seed,x,z,world.generator)):0))return y;
  }
 }
 return;
}
// Pure authoritative checks for a new terrain intent. Receipts and revision
// validation remain in apply; a successful preflight is never an admission.
export function validateTerrainIntent(world:State,c:TerrainIntent):Material{
 if(!Object.hasOwn(world.players,c.actor)||!valid(c.position)||!['mine','build'].includes(c.type))throw Error('Invalid command');
 if('entities' in world){const p=interactionOrigin(world,c.actor),q=c.position;if(Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z)>4)throw Error('Out of reach');if(c.type==='build'&&(['p1','p2'] as const).some(id=>occupiesBlock(world,id,q)))throw Error('Occupied position');if(c.type==='build'&&Object.values(world.entities).some(e=>occupiesColumn(e,q.x,q.z)&&(q.y===e.position.y||q.y===e.position.y+1)))throw Error('Occupied position');}
 const current=voxel(world,c.position),material:Material|null=c.type==='mine'?current:c.material;
 if((material!=='dirt'&&material!=='stone')||(c.type==='build'&&(current!==null||world.players[c.actor][material]<1)))throw Error('Invalid action');
 if(world.revision>=Number.MAX_SAFE_INTEGER||(c.type==='mine'&&world.players[c.actor][material]>=Number.MAX_SAFE_INTEGER))throw Error('Capacity exceeded');
 return material;
}
export function apply(world:State,c:TerrainCommand):State{
 if(!c||typeof c.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(c.id)||!Object.hasOwn(world.players,c.actor)||!valid(c.position)||!['mine','build'].includes(c.type))throw Error('Invalid command');
 const fingerprint=JSON.stringify([c.actor,c.type,c.position.x,c.position.y,c.position.z,'material' in c?c.material??null:null,c.revision]);
 if(Object.hasOwn(world.receipts,c.id)){if(world.receipts[c.id]!==fingerprint)throw Error('Command ID conflict');return world;}
 if(c.revision!==world.revision)throw Error('Stale revision');
 const material=validateTerrainIntent(world,c);
 const inventory={...world.players[c.actor],[material]:resourceQuantity(world.players[c.actor][material]+(c.type==='mine'?1:-1))};
 const next={...world,players:{...world.players,[c.actor]:inventory},receipts:{...world.receipts,[c.id]:fingerprint},revision:nextRevision(world.revision)};
 const value=c.type==='mine'?null:material;
 return next.version===2?{...next,chunks:writeEdit(next.chunks,c.position,value)}:{...next,edits:{...next.edits,[key(c.position)]:value}};
}
export function slice(world:State,z:number,x:number,y:number,width:number,height:number):Voxel[][]{if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>4096)throw Error('Invalid slice');return Array.from({length:height},(_,r)=>Array.from({length:width},(_,c)=>voxel(world,{x:x+c,y:y-r,z})));}

// Public regional dependency contract; immutable chunk references are revision tokens.
export function terrainDependencies(world:State,min:Position,max:Position):readonly (object|undefined)[]{
 if(!valid(min)||!valid(max)||min.x>max.x||min.y>max.y||min.z>max.z)throw Error('Invalid terrain region');
 if(world.version===1)return [world.edits];
 const out:(object|undefined)[]=[];
 for(let x=Math.floor(min.x/16);x<=Math.floor(max.x/16);x++)for(let y=Math.floor(min.y/16);y<=Math.floor(max.y/16);y++)for(let z=Math.floor(min.z/16);z<=Math.floor(max.z/16);z++)out.push(world.chunks[[x,y,z].join(',')]);
 return out;
}
