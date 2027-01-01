import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {generatedElevation} from '../.typed-build/packages/world-kernel/geography.js';
import {nearestHarvestTree,canonicalTree,validateTreeHarvest,WOODLAND_LIMIT} from '../.typed-build/packages/world-kernel/woodland.js';
import {nearestCollectibleRock} from '../.typed-build/packages/world-kernel/quarry.js';
import {interactionOrigin} from '../.typed-build/packages/world-kernel/locomotion.js';
import {createNearbyResources} from '../.typed-build/game/nearby-resources.js';

function at(w,x,z){return {...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y:generatedElevation(w.seed,x,z,2)+1,z}}}};}
function oracle(w,actor){
 const p=interactionOrigin(w,actor);let best,min=Infinity;
 for(let x=Math.max(-6250,Math.floor((p.x-4)/16));x<=Math.min(6249,Math.floor((p.x+4)/16));x++)
 for(let z=Math.max(-6250,Math.floor((p.z-4)/16));z<=Math.min(6249,Math.floor((p.z+4)/16));z++)
 for(let slot=0;slot<5;slot++){
  const id=[x,z,slot].join(',');if(!canonicalTree(w.seed,id))continue;
  let r;try{r=validateTreeHarvest(w,actor,id).position;}catch{continue;}
  const d=Math.abs(p.x-r.x)+Math.abs(p.z-r.z)+Math.abs(p.y-(r.y+1));
  if(d<min||d===min&&id<best){min=d;best=id;}
 }
 return best;
}
test('JW520 exact tree search agrees with independent command admission across signed cell boundaries',()=>{
 let found=0;
 for(const seed of [17,23,721])for(const x of [-33,-16,-1,0,15,16,31])for(const z of [-17,-1,0,15,31]){
  const w=at(createPhysicalWorld(seed,2),x,z),id=oracle(w,'p1');
  assert.equal(nearestHarvestTree(w,'p1'),id);if(id)found++;
  if(id){const depleted={...w,woodland:{version:1,wood:{p1:1,p2:0},harvested:{[id]:'p1'}}};assert.equal(nearestHarvestTree(depleted,'p1'),oracle(depleted,'p1'));}
 }
 assert.ok(found>10);
});
test('JW520 display lookups reuse identical exact inputs, but never stale terrain, actor, ledger or fractional movement',()=>{
 let tree=0,rock=0;
 const cache=createNearbyResources((w,a)=>{tree++;return nearestHarvestTree(w,a);},(w,a)=>{rock++;return nearestCollectibleRock(w,a);});
 let w=at(createPhysicalWorld(17,2),18,19);
 function verify(next,actor='p1'){assert.equal(cache.tree(next,actor),nearestHarvestTree(next,actor));assert.equal(cache.rock(next,actor),nearestCollectibleRock(next,actor));}
 verify(w);for(let clock=1;clock<=120;clock++)verify({...w,clock});assert.deepEqual([tree,rock],[1,1]);
 verify({...w,quarried:{'1,1,0':'p1'}});assert.deepEqual([tree,rock],[1,2]);
 verify({...w,woodland:{version:1,wood:{p1:1,p2:0},harvested:{'1,1,0':'p1'}}});assert.deepEqual([tree,rock],[2,3]);
 verify({...w,chunks:{...w.chunks}});assert.deepEqual([tree,rock],[3,4]);
 verify(w,'p2');assert.deepEqual([tree,rock],[4,5]);
 // Positions are fixed point at the authority; no rounding or cell buckets.
 const p=w.entities.p1.position,locomotion={version:2,position:{x:p.x*1024,y:p.y*1024,z:p.z*1024},velocity:{x:0,y:0,z:0},inputX:0,inputZ:0,expires:0,jump:false};
 w={...w,locomotion:{p1:locomotion}};verify(w);
 const moved={...w,locomotion:{p1:{...locomotion,position:{...locomotion.position,x:locomotion.position.x+1}}}};
 verify(moved);assert.deepEqual([tree,rock],[6,7]);
 const before=[tree,rock];verify({...moved,clock:999});assert.deepEqual([tree,rock],before);
 const capped={...moved,woodland:{version:1,wood:{p1:WOODLAND_LIMIT,p2:0},harvested:Object.fromEntries(Array.from({length:WOODLAND_LIMIT},(_,i)=>['x'+i,'p1']))}};
 verify(capped);assert.equal(cache.tree(capped,'p1'),undefined);
});
