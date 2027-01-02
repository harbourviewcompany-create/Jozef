import {growSurvival,residentHerdCare} from './survival.js';
import {regrowWoodland} from './woodland.js';
import {stepLocomotion,withoutLocomotion} from './locomotion.js';
import {clearBody} from './collision.js';
import {centered,validSubcellAt,validWalkVector,units} from './subcell.js';
import {footprintClear,sweptWalk,fullCardinalWalk} from './legacy-walk.js';
import {tick,nextTick,nextRevision} from './domain.js';
import {createFoundingWorld,upgradeSpatial,voxel} from './index.js';
import {grow} from './settlement.js';
import {entity} from './entities.js';
import {schedule} from './schedule.js';
import type {ActorId,Entity,PhysicalWorld,Position,Command,TerrainGenerator} from './contracts.js';
const actors=['p1','p2'] as const;
export function createPhysicalWorld(seed=1,generator:TerrainGenerator=1):PhysicalWorld{const w=upgradeSpatial(createFoundingWorld(seed,generator));function spawn(id:ActorId,x:number):Entity{let y=32;while(voxel(w,{x,y:y-1,z:0})===null)y--;return entity(id,'player',{x,y,z:0});}return {...w,entities:{p1:spawn('p1',0),p2:spawn('p2',2)},clock:tick(0)};}
export function validatePhysical(w:PhysicalWorld):void{
 if(!Number.isSafeInteger(w.clock)||w.clock<0||!w.entities)throw Error('Invalid physical state');
 for(const id of actors){
  const e=w.entities[id];
  if(!e||e.id!==id||e.kind!=='player')throw Error('Invalid player entity');
  entity(id,e.kind,e.position);
  if(e.subcell!==undefined&&!validSubcellAt(e.position.x,e.position.z,e.subcell))throw Error('Invalid subcell');
 }
}
export function move(w:PhysicalWorld,c:Extract<Command,{type:'move'}>):PhysicalWorld{validatePhysical(w);if(!c||typeof c.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(c.id)||!actors.includes(c.actor)||!Number.isInteger(c.dx)||!Number.isInteger(c.dz)||Math.abs(c.dx)+Math.abs(c.dz)!==1)throw Error('Invalid movement');const fp=JSON.stringify(['move',c.actor,c.dx,c.dz,c.revision]);if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');return w;}if(c.revision!==w.revision||w.revision>=Number.MAX_SAFE_INTEGER)throw Error('Invalid revision');const e=w.entities[c.actor];if(e.subcell){const next=fullCardinalWalk(w,c.actor,c.dx,c.dz);return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp},entities:{...w.entities,[c.actor]:next}};}let p={x:e.position.x+c.dx,y:e.position.y,z:e.position.z+c.dz};const free=(q:Position)=>clearBody(w,c.actor,q);
 if(Math.abs(p.x)>100000||Math.abs(p.z)>100000)throw Error('World boundary');
 if(!free(p)){if(p.y>=99999||p.y<=-100000)throw Error("World boundary");const up={...p,y:p.y+1};if(voxel(w,p)===null||!clearBody(w,c.actor,{...e.position,y:e.position.y+2},1)||!free(up)||voxel(w,{...e.position,y:e.position.y-1})===null)throw Error('Blocked movement');p=up;}return {...withoutLocomotion(w,c.actor),revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp},entities:{...w.entities,[c.actor]:{...e,position:p}}};}
export function walk(w:PhysicalWorld,c:Extract<Command,{type:'walk'}>):PhysicalWorld{
 validatePhysical(w);
 if(!c||typeof c.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(c.id)||!actors.includes(c.actor)||!validWalkVector(c.dx,c.dz))throw Error('Invalid walk');
 const fp=JSON.stringify(['walk',c.actor,c.dx,c.dz,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision||w.revision>=Number.MAX_SAFE_INTEGER)throw Error('Invalid revision');
 if(w.locomotion?.[c.actor])throw Error('Walk format cannot replace active drive');
 const e=w.entities[c.actor],next=sweptWalk(w,c.actor,c.dx,c.dz),a=units(e),b=units(next);
 if(a.x===b.x&&a.z===b.z)throw Error('Blocked movement');
 return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp},entities:{...w.entities,[c.actor]:next}};
}
function gravity(w:PhysicalWorld):PhysicalWorld{
 let changed:Record<string,Entity>&Record<ActorId,Entity>|undefined;
 for(const id of actors){
  if(w.locomotion?.[id])continue;
  const e=w.entities[id],p={...e.position,y:e.position.y-1};
  const free=e.subcell?footprintClear(w,id,units(e),units(e),p.y,1,changed??w.entities):clearBody(w,id,p,1,changed??w.entities);
  if(!free)continue;
  changed??={...w.entities};
  changed[id]={...e,position:p};
 }
 return changed?{...w,entities:changed}:w;
}
const simulate=schedule<PhysicalWorld>([
 {id:'gravity',every:2,reduce:gravity},
 {id:'locomotion',every:1,reduce:stepLocomotion},
 {id:'farm',every:1,reduce:state=>grow(state,1)}
]);
export function stepPhysical(w:PhysicalWorld):PhysicalWorld{
 if(w.clock>=Number.MAX_SAFE_INTEGER)throw Error('Clock exhausted');
 const clock=nextTick(w.clock);
 const next=growSurvival(regrowWoodland(simulate({...w,clock},clock)));
 return next.settlement?.herdCare?.enabled?residentHerdCare(w,next):next;
}

// Keep the search inside the streamed neighborhood and prefer ledges on
// the Classic plane. Each candidate needs a full two-block landing.
export function climbTarget(w:PhysicalWorld,actor:ActorId):Position|undefined{
 const p=w.entities[actor].position;
 if(p.y<=-100000||voxel(w,{...p,y:p.y-1})===null)return;
 const clear=(q:Position)=>clearBody(w,actor,q,1);
 const walls=[{...p,x:p.x-1},{...p,x:p.x+1},{...p,z:p.z-1},{...p,z:p.z+1}]
  .filter(q=>Math.abs(q.x)<=100000&&Math.abs(q.z)<=100000&&voxel(w,q)!==null);
 for(let rise=1;rise<=12&&walls.length&&p.y+rise<100000;rise++){
  const y=p.y+rise;
  if(!clear({...p,y:y+1})||(w.entities[actor].subcell&&!footprintClear(w,actor,units(w.entities[actor]),units(w.entities[actor]),y+1,1)))return;
  for(let i=0;i<walls.length;){
   const wall=walls[i];
   if(!wall)return;
   const q={...wall,y};
   if(voxel(w,q)!==null){i++;continue;}
   if(rise>=2&&clear(q)&&clear({...q,y:y+1}))return q;
   walls.splice(i,1);
  }
 }
 return undefined;
}

export function climb(w:PhysicalWorld,c:Extract<Command,{type:'climb'}>):PhysicalWorld{
 const fp=JSON.stringify(['climb',c.actor,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){
  if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');
  return w;
 }
 if(c.revision!==w.revision)throw Error('Stale revision');
 const position=climbTarget(w,c.actor);
 if(!position)throw Error('No clear ledge within reach');
 return {...withoutLocomotion(w,c.actor),revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp},
  entities:{...w.entities,[c.actor]:centered(w.entities[c.actor],position)}};
}
