import {revision,resourceQuantity,nextRevision} from './domain.js';
import {partition,readEdit,writeEdit} from './spatial.js';
import {generatedVoxel} from './geography.js';
import type {World,PhysicalWorld,Position,Voxel,Material,Command} from './contracts.js';
type State=World|PhysicalWorld;
type TerrainCommand=Extract<Command,{type:'mine'|'build'}>;
const valid=(p:Position)=>p&&[p.x,p.y,p.z].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=100000);
const key=(p:Position)=>[p.x,p.y,p.z].join(',');
export function createWorld(seed=1):World{if(!Number.isSafeInteger(seed))throw Error('Invalid seed');return {version:1,seed,revision:revision(0),edits:{},players:{p1:{stone:resourceQuantity(0),dirt:resourceQuantity(0)},p2:{stone:resourceQuantity(0),dirt:resourceQuantity(0)}},receipts:{}};}
export function createFoundingWorld(seed=1):World{return {...createWorld(seed),generator:1};}
export function upgradeSpatial(world:State):State{if(world.version===2)return world;if(world.version!==1)throw Error('Unsupported world version');const {edits,...rest}=world;return {...rest,version:2,chunks:partition(edits)};}
export function voxel(world:State,p:Position):Voxel{if(!valid(p))throw Error('Invalid position');if(world.generator!==undefined&&world.generator!==1)throw Error('Unsupported generator');if(world.version===2){const e=readEdit(world.chunks,p);if(e.present)return e.value;}else{const v=world.edits[key(p)];if(v!==undefined)return v;}return world.generator===1?generatedVoxel(world.seed,p.x,p.y,p.z):p.y<0?'stone':p.y===0?'dirt':null;}
export function apply(world:State,c:TerrainCommand):State{
 if(!c||typeof c.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(c.id)||!Object.hasOwn(world.players,c.actor)||!valid(c.position)||!['mine','build'].includes(c.type))throw Error('Invalid command');
 const fingerprint=JSON.stringify([c.actor,c.type,c.position.x,c.position.y,c.position.z,'material' in c?c.material??null:null,c.revision]);
 if(Object.hasOwn(world.receipts,c.id)){if(world.receipts[c.id]!==fingerprint)throw Error('Command ID conflict');return world;}
 if(c.revision!==world.revision)throw Error('Stale revision');
 if('entities' in world){const p=world.entities[c.actor].position,q=c.position;if(Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z)>4)throw Error('Out of reach');if(c.type==='build'&&Object.values(world.entities).some(e=>e.position.x===q.x&&e.position.z===q.z&&(q.y===e.position.y||q.y===e.position.y+1)))throw Error('Occupied position');}
 const current=voxel(world,c.position),material:Material|null=c.type==='mine'?current:c.material;
 if((material!=='dirt'&&material!=='stone')||(c.type==='build'&&(current!==null||world.players[c.actor][material]<1)))throw Error('Invalid action');
 if(world.revision>=Number.MAX_SAFE_INTEGER||(c.type==='mine'&&world.players[c.actor][material]>=Number.MAX_SAFE_INTEGER))throw Error('Capacity exceeded');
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
