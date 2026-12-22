import {tick,nextTick,nextRevision} from './domain.js';
import {createFoundingWorld,upgradeSpatial,voxel} from './index.js';
import {grow} from './settlement.js';
import {entity} from './entities.js';
import {schedule} from './schedule.js';
import type {ActorId,Entity,PhysicalWorld,Position,Command} from './contracts.js';
const actors=['p1','p2'] as const;
export function createPhysicalWorld(seed=1):PhysicalWorld{const w=upgradeSpatial(createFoundingWorld(seed));function spawn(id:ActorId,x:number):Entity{let y=32;while(voxel(w,{x,y:y-1,z:0})===null)y--;return entity(id,'player',{x,y,z:0});}return {...w,entities:{p1:spawn('p1',0),p2:spawn('p2',2)},clock:tick(0)};}
export function validatePhysical(w:PhysicalWorld):void{
 if(!Number.isSafeInteger(w.clock)||w.clock<0||!w.entities)throw Error('Invalid physical state');
 for(const id of actors){
  const e=w.entities[id];
  if(!e||e.id!==id||e.kind!=='player')throw Error('Invalid player entity');
  entity(id,e.kind,e.position);
 }
}
export function move(w:PhysicalWorld,c:Extract<Command,{type:'move'}>):PhysicalWorld{validatePhysical(w);if(!c||typeof c.id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(c.id)||!actors.includes(c.actor)||!Number.isInteger(c.dx)||!Number.isInteger(c.dz)||Math.abs(c.dx)+Math.abs(c.dz)!==1)throw Error('Invalid movement');const fp=JSON.stringify(['move',c.actor,c.dx,c.dz,c.revision]);if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');return w;}if(c.revision!==w.revision||w.revision>=Number.MAX_SAFE_INTEGER)throw Error('Invalid revision');const e=w.entities[c.actor];let p={x:e.position.x+c.dx,y:e.position.y,z:e.position.z+c.dz};const free=(q:Position)=>voxel(w,q)===null&&voxel(w,{...q,y:q.y+1})===null&&!actors.some(id=>{const o=w.entities[id];return o.id!==e.id&&o.position.x===q.x&&o.position.z===q.z&&Math.abs(o.position.y-q.y)<2;});if(!free(p)){const up={...p,y:p.y+1};if(voxel(w,p)===null||voxel(w,{...e.position,y:e.position.y+2})!==null||!free(up)||voxel(w,{...e.position,y:e.position.y-1})===null)throw Error('Blocked movement');p=up;}return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp},entities:{...w.entities,[c.actor]:{...e,position:p}}};}
function gravity(w:PhysicalWorld):PhysicalWorld{const entities={...w.entities};for(const id of actors){const e=entities[id],p={...e.position,y:e.position.y-1};if(p.y>=-100000&&voxel(w,p)===null&&!actors.some(key=>{const o=entities[key];return o.id!==id&&o.position.x===p.x&&o.position.z===p.z&&Math.abs(o.position.y-p.y)<2;}))entities[id]={...e,position:p};}return {...w,entities};}
const simulate=schedule<PhysicalWorld>([
 {id:'gravity',every:2,reduce:gravity},
 {id:'farm',every:1,reduce:state=>grow(state,1)}
]);
export function stepPhysical(w:PhysicalWorld):PhysicalWorld{
 if(w.clock>=Number.MAX_SAFE_INTEGER)throw Error('Clock exhausted');
 const clock=nextTick(w.clock);
 return simulate({...w,clock},clock);
}

// Keep the search inside the streamed neighborhood and prefer ledges on
// the Classic plane. Each candidate needs a full two-block landing.
export function climbTarget(w:PhysicalWorld,actor:ActorId):Position|undefined{
 const p=w.entities[actor].position;
 if(p.y<=-100000||voxel(w,{...p,y:p.y-1})===null)return;
 const other=w.entities[actor==='p1'?'p2':'p1'].position;
 const clear=(q:Position)=>voxel(w,q)===null&&
  !(q.x===other.x&&q.z===other.z&&(q.y===other.y||q.y===other.y+1));
 const walls=[{...p,x:p.x-1},{...p,x:p.x+1},{...p,z:p.z-1},{...p,z:p.z+1}]
  .filter(q=>Math.abs(q.x)<=100000&&Math.abs(q.z)<=100000&&voxel(w,q)!==null);
 for(let rise=1;rise<=12&&walls.length&&p.y+rise<100000;rise++){
  const y=p.y+rise;
  if(!clear({...p,y:y+1}))return;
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
 return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp},
  entities:{...w.entities,[c.actor]:{...w.entities[c.actor],position}}};
}
