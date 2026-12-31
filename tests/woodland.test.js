import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {encode,restore} from '../.typed-build/packages/runtime/snapshot.js';
import {event,replay} from '../.typed-build/packages/runtime/replay.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {canonicalTree,nearestHarvestTree,treeSlots,treeCellRandom} from '../.typed-build/packages/world-kernel/woodland.js';
import {generatedElevation} from '../.typed-build/packages/world-kernel/geography.js';
import {createFrontierDecor} from '../.typed-build/game/frontier-assets.js';
import {worldVegetationAt} from '../.typed-build/game/vegetation.js';
import {playerCommand} from '../.typed-build/server/actions.js';
function fixture(){
 const w=createPhysicalWorld(17,2);
 const t=treeSlots(treeCellRandom(w.seed,1,1),1,1).find(t=>canonicalTree(w.seed,t.id));
 const x=Math.floor(t.x),z=Math.floor(t.z),y=generatedElevation(w.seed,x,z,2)+1;
 const positioned={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}};
 const id=nearestHarvestTree(positioned,'p1');assert.equal(id,t.id);return {w:positioned,t,x,y,z,id};
}
test('JW441 durable harvest: exact identity, one wood, replay, duplicate receipt, actor isolation',()=>{
 const {w,id}=fixture(),r=new Runtime(w);r.start();
 const c={id:'chop1',actor:'p1',revision:0,type:'harvest',tree:id};
 const base=r.save(),result=r.dispatchPrepared(c);
 assert.equal(result.revision,1);
 const after=r.snapshot();assert.equal(after.woodland.wood.p1,1);assert.equal(after.woodland.wood.p2,0);
 assert.equal(after.woodland.harvested[id],'p1');assert.equal(r.dispatch(c),1);
 assert.throws(()=>r.dispatch({...c,tree:'1,1,4'}),/conflict/);
 assert.throws(()=>r.dispatch({...c,id:'chop2',revision:1}),/unavailable/);
 assert.equal(r.save(),result.raw);assert.equal(replay(base,[event(0,c)]),result.raw);
 assert.deepEqual(new Runtime(restore(result.raw)).snapshot(),after);
 const view=r.presentationSnapshot();r.advance(50);assert.equal(r.presentationSnapshot().woodland,view.woodland);
 assert.ok(Object.isFrozen(view.woodland.harvested));
});
test('JW441 reject inaccessible, unsupported, malformed and legacy/shared harvesting',()=>{
 const {w,id,x,y,z}=fixture();const input={id:'tree1',actor:'p1',revision:0,type:'harvest',tree:id};
 const far=new Runtime(createPhysicalWorld(17,2));far.start();assert.throws(()=>far.dispatch(input),/reach/);
 const legacy=new Runtime(createPhysicalWorld(17));legacy.start();assert.throws(()=>legacy.dispatch(input),/requires Rolling/);
 assert.throws(()=>playerCommand({type:'harvest',tree:id},'p1',1,0),/not admitted/);
 assert.throws(()=>far.dispatch({...input,tree:'01,1,0'}),/Invalid tree/);
 const cut=new Runtime(w);cut.start();cut.dispatch({type:'mine',position:{x,y:y-1,z},actor:'p1',id:'mine1',revision:0});
 assert.throws(()=>cut.dispatch({...input,revision:1}),/unavailable/);
});
test('JW441 geometry and all projected views observe the same harvested identity without changing terrain',()=>{
 const {w,id,x,z}=fixture();const r=new Runtime(w);r.start();
 const ground=(x,z)=>generatedElevation(w.seed,x,z,2)+1,center=w.entities.p1.position;
 const before=createFrontierDecor(w.seed,center,ground);
 assert.deepEqual(before,createFrontierDecor(w.seed,center,ground,undefined,undefined,()=>true));
 assert.ok(worldVegetationAt(w,x,z)?.kind!=='grass');
 r.dispatch({id:'chop1',actor:'p1',revision:0,type:'harvest',tree:id});const after=r.snapshot();
 const cleared=createFrontierDecor(w.seed,center,ground,undefined,undefined,id=>!Object.hasOwn(after.woodland.harvested,id));
 assert.ok(cleared.positions.length<before.positions.length);
 assert.ok(!['pine','birch'].includes(worldVegetationAt(after,x,z)?.kind));
 assert.deepEqual(after.chunks,w.chunks);
 const bad=structuredClone(after);bad.woodland.wood.p1=2;assert.throws(()=>encode(bad),/Invalid wood inventory/);
 const invalid=structuredClone(after);invalid.woodland.harvested={'0,0,99':'p1'};assert.throws(()=>encode(invalid),/Invalid harvested tree/);
});
