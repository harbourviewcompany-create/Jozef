// Projection-only, single-entry caches. The command handlers still perform
// independent, live reach/admission checks. No movement quantization: precise
// fractional positions determine range and deterministic nearest tie-breaking.
import {interactionOrigin} from '../packages/world-kernel/locomotion.js';
import {nearestHarvestTree} from '../packages/world-kernel/woodland.js';
import {nearestCollectibleRock} from '../packages/world-kernel/quarry.js';
import type {PhysicalWorld,ActorId} from '../packages/world-kernel/contracts.js';

type Lookup=(world:PhysicalWorld,actor:ActorId)=>string|undefined;
function memoNearby(compute:Lookup,ledger:(w:PhysicalWorld)=>unknown):Lookup{
 let previous:readonly unknown[]|undefined,result:string|undefined;
 return (w,actor)=>{
  const p=interactionOrigin(w,actor);
  const key=[w.seed,w.generator,w.version,w.version===2?w.chunks:w.edits,
   actor,p.x,p.y,p.z,ledger(w)];
  if(!previous||key.some((value,i)=>value!==previous![i])){
   result=compute(w,actor);previous=key;
  }
  return result;
 };
}
export function createNearbyResources(tree:Lookup=nearestHarvestTree,rock:Lookup=nearestCollectibleRock){
 return {tree:memoNearby(tree,w=>w.woodland?.harvested),rock:memoNearby(rock,w=>w.quarried)};
}
