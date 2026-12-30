import {withoutLocomotion} from './locomotion.js';
import {centered} from './subcell.js';
import {clearBody} from './collision.js';
import {plans} from './content.js';
import type {Command,PhysicalWorld,Position} from './contracts.js';
import {nextRevision,resourceQuantity} from './domain.js';
import {voxel} from './index.js';
import {elevation} from './geography.js';

export function site(seed:number):Position{return {x:-6,y:elevation(seed,-6,0)+1,z:0};}
export function nearby(p:Position,q:Position){
 return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z)<=2;
}
export function kilnObstruction(world:PhysicalWorld):'foundation'|'clearance'|undefined{
 const target=site(world.seed);
 if(!voxel(world,{...target,y:target.y-1}))return 'foundation';
 if(voxel(world,target)||voxel(world,{...target,y:target.y+1}))return 'clearance';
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
    return {...withoutLocomotion(next,c.actor),entities:{...world.entities,[c.actor]:centered(player,q)}};
   }
  }
  throw Error('Clear a landing beside the beacon');
 }
 if(!nearby(player.position,target))throw Error('Move closer to the beacon');
 const cost=plans.get(c.type==='found'?'kiln':'light').cost;
 if(c.type==='found'){
  if(world.beacon||stock.dirt<cost.dirt)throw Error('Gather two earth for the kiln');
  const blocked=kilnObstruction(world);
  if(blocked==='foundation')throw Error('Build a block under the marker');
  if(blocked==='clearance')throw Error('Mine the blocks covering the marker');
  return {...next,beacon:{stage:'kiln',founder:c.actor},players:{...world.players,[c.actor]:{...stock,dirt:resourceQuantity(stock.dirt-cost.dirt)}}};
 }
 if(world.beacon?.stage!=='kiln'||stock.stone<cost.stone)throw Error('Bring one stone to the kiln');
 return {...next,beacon:{stage:'lit',founder:world.beacon.founder,keeper:c.actor,at:world.clock},
  players:{...world.players,[c.actor]:{...stock,stone:resourceQuantity(stock.stone-cost.stone)}}};
}
