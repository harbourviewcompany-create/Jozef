import {survivalAction,setHerdCare} from '../world-kernel/survival.js';
import {collectStone} from '../world-kernel/quarry.js';
import {harvestTree,renewableWoodland,craftHatchet} from '../world-kernel/woodland.js';
import {drive} from '../world-kernel/locomotion.js';
import {volley} from '../world-kernel/valley.js';
import {trade} from '../world-kernel/trade.js';
import {settle,harvestBarley} from '../world-kernel/settlement.js';
import {founding} from '../world-kernel/founding.js';
import {assertTerrainProtection} from './terrain-preflight.js';
import {tick,nextTick,milliseconds,revision} from '../world-kernel/domain.js';
import type {Tick,Revision} from '../world-kernel/domain.js';
import {walkPosition} from '../world-kernel/subcell.js';
import {climb,move,walk,stepPhysical} from '../world-kernel/physical.js';
import {apply} from '../world-kernel/index.js';
import {restore,encode} from './snapshot.js';
import {PresentationSnapshots} from './presentation.js';
import type {World,PhysicalWorld,ActorId,Position} from '../world-kernel/contracts.js';
import {decodeCommand} from '../world-kernel/commands.js';
type State=World|PhysicalWorld;
type Phase='ready'|'running'|'suspended'|'closed';
// Receipt fingerprints end with the issuing revision. Numeric IDs do not
// preserve insertion order in JS objects, so never evict by key order.
function compact(world:State):State{
 if(world.revision-(world.receiptFloor??0)<=128)return world;
 const floor=revision(world.revision-64);
 const seen=new Set<number>();
 const retained=Object.entries(world.receipts).filter(([,value])=>{
  const fields:unknown=JSON.parse(value);
  if(!Array.isArray(fields))throw Error('Invalid receipt');
  const issued=revision(fields.at(-1));
  if(issued<(world.receiptFloor??0)||issued>=world.revision||seen.has(issued))throw Error('Invalid receipt chronology');
  seen.add(issued);
  return issued>=floor;
 });
 return {...world,receiptFloor:floor,receipts:Object.fromEntries(retained)};
}
export class Runtime{
 #presentation=new PresentationSnapshots();
 #world:State;#phase:Phase='ready';#acc=0;#tick=tick(0);
 constructor(world:State){this.#world=compact(restore(encode(world)));this.#tick=tick('clock' in this.#world?this.#world.clock:0);}
 // Observe only the authoritative locomotion state, without cloning the world.
 actorSettled(actor:ActorId):boolean{
  if(!('entities' in this.#world))return true;
  const s=this.#world.locomotion?.[actor];
  return !s||(!s.inputX&&!s.inputZ&&!s.jump&&!s.velocity.x&&!s.velocity.y&&!s.velocity.z);
 }
 // Narrow autonomous-event count for bounded checkpoint scheduling.
 residentHerdFeeds():number{return 'entities' in this.#world?this.#world.settlement?.herdCare?.fed??0:0;}
 get revision():Revision{return this.#world.revision;}
 get phase():Phase{return this.#phase;}get tick():Tick{return this.#tick;}
 snapshot():State{return structuredClone(this.#world);}
 // Frozen detached terrain is reused across presentation ticks; ordinary
 // snapshots still return independent copies for persistence and consumers.
 presentationSnapshot():State{return this.#presentation.copy(this.#world);}
 // Narrow detached read for presentation metadata captured synchronously
 // before dispatch. Unlike a checkpoint, this includes intervening physics.
 // It cannot grant authority or expose a mutable canonical position.
 actorPosition(actor:ActorId):Position|undefined{
  return 'entities' in this.#world?{...walkPosition(this.#world.entities[actor])}:undefined;
 }
 start():void{if(this.#phase==='closed')throw Error('Closed runtime');this.#phase='running';}
 suspend():void{if(this.#phase==='running'){this.#phase='suspended';this.#acc=0;}}
 close():void{this.#phase='closed';this.#acc=0;}
 // Prepare the durable representation before publishing the candidate state.
 dispatchPrepared(input:unknown):{revision:Revision;raw:string}{
  const previous=this.#world;
  try{const revision=this.dispatch(input);return {revision,raw:this.save()};}
  catch(error){this.#world=previous;throw error;}
 }
 dispatch(input:unknown):Revision{if(this.#phase!=='running')throw Error('Runtime not running');const command=decodeCommand(input);let next:State;
  if(command.type==='set-herd-care'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=setHerdCare(this.#world,command);
  }else if(command.type==='plant-roots'||command.type==='harvest-roots'||command.type==='breed-goats'||command.type==='forage'||command.type==='eat-food'||command.type==='cook-food'||command.type==='tame-goat'||command.type==='feed-goat'||command.type==='tame-chicken'||command.type==='feed-chicken'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=survivalAction(this.#world,command);
  }else if(command.type==='harvest-barley'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=harvestBarley(this.#world,command);
  }else if(command.type==='collect-stone'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=collectStone(this.#world,command);
  }else if(command.type==='harvest'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=harvestTree(this.#world,command);
  }else if(command.type==='craft-hatchet'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=craftHatchet(this.#world,command);
  }else if(command.type==='harvest-renewable'||command.type==='renew-woodland'||command.type==='chop-hatchet'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=renewableWoodland(this.#world,command);
  }else if(command.type==='drive'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=drive(this.#world,command);
  }else if(command.type==='move'||command.type==='walk'||command.type==='climb'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=command.type==='climb'?climb(this.#world,command):command.type==='walk'?walk(this.#world,command):move(this.#world,command);
  }else if(command.type==='mill'||command.type==='pitch'||command.type==='kick'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=volley(this.#world,command);
  }else if(command.type==='trade'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=trade(this.#world,command);
  }else if(command.type==='settle'){
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=settle(this.#world,command);
  }else if(command.type==='mine'||command.type==='build'){
   if(!Object.hasOwn(this.#world.receipts,command.id))assertTerrainProtection(this.#world,command.position);
   next=apply(this.#world,command);
  }else{
   if(!('entities' in this.#world))throw Error('Physical world required');
   next=founding(this.#world,command);
  }
  this.#world=compact(next);
  return revision(this.#world.revision);}
 advance(ms:number):number{if(!Number.isFinite(ms)||ms<0)throw Error('Invalid elapsed time');if(this.#phase!=='running')return 0;this.#acc=Math.min(this.#acc+milliseconds(ms),2000);let n=0;while(this.#acc>=50&&n<5){this.#acc-=50;if('clock' in this.#world)this.#world=stepPhysical(this.#world);this.#tick=nextTick(this.#tick);n++;}return n;}
 save():string{return encode(this.#world);}
}
