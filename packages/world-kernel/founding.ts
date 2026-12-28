import {clearBody} from './collision.js';
import {plans} from './content.js';
import type {ActorId,Command,PhysicalWorld,Position} from './contracts.js';
import {nextRevision,resourceQuantity} from './domain.js';
import {voxel} from './index.js';
import {elevation} from './geography.js';

export function site(seed:number):Position{return {x:-6,y:elevation(seed,-6,0)+1,z:0};}
export function nearby(p:Position,q:Position){
 return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z)<=2;
}
// Pure preflight shared by the command reducer and player-facing guidance.
// Receipts and revisions are still checked by the reducer before admission.
export function foundingBlocker(world:PhysicalWorld,actor:ActorId,type:'found'|'light'):string|undefined{
 const target=site(world.seed),stock=world.players[actor];
 if(!nearby(world.entities[actor].position,target))return 'Move closer to the beacon';
 const cost=plans.get(type==='found'?'kiln':'light').cost;
 if(type==='found'){
  if(world.beacon||stock.dirt<cost.dirt)return 'Gather two earth for the kiln';
  if(!voxel(world,{...target,y:target.y-1}))return 'Build a block under the marker';
  if(voxel(world,target)||voxel(world,{...target,y:target.y+1}))return 'Mine the blocks covering the marker';
 }else if(world.beacon?.stage!=='kiln'||stock.stone<cost.stone)return 'Bring one stone to the kiln';
 return undefined;
}
export function founding(world:PhysicalWorld,c:Extract<Command,{type:'found'|'light'|'home'}>):PhysicalWorld{
 const fp=JSON.stringify([c.type,c.actor,c.revision]);
 if(Object.hasOwn(world.receipts,c.id)){
  if(world.receipts[c.id]!==fp)throw Error('Command ID conflict');
  return world;
 }
 if(c.revision!==world.revision)throw Error('Stale revision');
 const target=site(world.seed),player=world.entities[c.actor],stock=world.players[c.actor];
 const next={...world,revision:nextRevision(world.revision),receipts:{...world.receipts,[c.id]:fp}};
 if(c.type==='home'){
  if(world.beacon?.stage!=='lit')throw Error('Light the beacon first');
  for(const offset of [0,1,-1,2,-2]){
   const q={...target,x:target.x+offset};
   if(clearBody(world,c.actor,q)&&voxel(world,{...q,y:q.y-1})!==null){
    return {...next,entities:{...world.entities,[c.actor]:{...player,position:q}}};
   }
  }
  throw Error('Clear a landing beside the beacon');
 }
 const blocker=foundingBlocker(world,c.actor,c.type);if(blocker)throw Error(blocker);
 const cost=plans.get(c.type==='found'?'kiln':'light').cost;
 if(c.type==='found'){
  return {...next,beacon:{stage:'kiln',founder:c.actor},players:{...world.players,[c.actor]:{...stock,dirt:resourceQuantity(stock.dirt-cost.dirt)}}};
 }
 if(world.beacon?.stage!=='kiln')throw Error('Bring one stone to the kiln');
 return {...next,beacon:{stage:'lit',founder:world.beacon.founder,keeper:c.actor,at:world.clock},
  players:{...world.players,[c.actor]:{...stock,stone:resourceQuantity(stock.stone-cost.stone)}}};
}
