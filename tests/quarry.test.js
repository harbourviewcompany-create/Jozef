import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {encode,restore} from '../.typed-build/packages/runtime/snapshot.js';
import {event,replay} from '../.typed-build/packages/runtime/replay.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {canonicalRock,rockRoot,validateStoneCollection,nearestCollectibleRock} from '../.typed-build/packages/world-kernel/quarry.js';
import {generatedElevation} from '../.typed-build/packages/world-kernel/geography.js';
import {createFrontierDecor} from '../.typed-build/game/frontier-assets.js';
import {pickRock} from '../.typed-build/game/rock-picking.js';
import {aimedTerrain,resolveAim} from '../.typed-build/game/aimed-terrain.js';
import {playerCommand} from '../.typed-build/server/actions.js';
function fixture(){
 const w=createPhysicalWorld(17,2),rock=canonicalRock(w.seed,'1,1,0'),root=rockRoot(w,rock);
 return {w:{...w,entities:{...w.entities,p1:{...w.entities.p1,position:{...root,y:root.y+1}}}},rock,root};
}
test('JW442-C canonical stone is personal, depletes exactly once, replays and persists',()=>{
 const {w,rock}=fixture(),r=new Runtime(w);r.start();
 const base=r.save(),c={id:'stone1',actor:'p1',revision:0,type:'collect-stone',rock:rock.id};
 const result=r.dispatchPrepared(c),after=r.snapshot();
 assert.equal(after.players.p1.stone,1);assert.equal(after.players.p2.stone,0);
 assert.equal(after.quarried[rock.id],'p1');assert.deepEqual(after.chunks,w.chunks);
 assert.equal(r.dispatch(c),1);assert.throws(()=>r.dispatch({...c,rock:'1,1,1'}),/conflict/);
 assert.throws(()=>r.dispatch({...c,id:'stone2',revision:1}),/already collected/);
 assert.equal(replay(base,[event(0,c)]),result.raw);
 assert.deepEqual(restore(result.raw),after);
 const view=r.presentationSnapshot();r.advance(50);assert.equal(r.presentationSnapshot().quarried,view.quarried);assert.ok(Object.isFrozen(view.quarried));
 const bad=structuredClone(after);bad.quarried={'1,1,2':'p1'};assert.throws(()=>encode(bad),/Invalid quarried stone/);
});
test('JW442-C inaccessible, stale, unsupported, malformed and shared commands reject',()=>{
 const {w,rock,root}=fixture(),c={id:'stone1',actor:'p1',revision:0,type:'collect-stone',rock:rock.id};
 const r=new Runtime(w);r.start();assert.throws(()=>r.dispatch({...c,revision:1}),/Stale/);assert.throws(()=>r.dispatch({...c,rock:'01,1,0'}),/Invalid rock/);
 r.dispatch({id:'mine',actor:'p1',revision:0,type:'mine',position:root});
 assert.throws(()=>r.dispatch({...c,revision:1}),/unavailable/);
 const far=new Runtime(createPhysicalWorld(17,2));far.start();assert.throws(()=>far.dispatch(c),/reach/);
 const old=new Runtime(createPhysicalWorld(17));old.start();assert.throws(()=>old.dispatch(c),/requires Rolling/);
 assert.throws(()=>playerCommand({type:c.type,rock:c.rock},'p1',1,0),/not admitted/);
});
test('JW442-C exact rendered boulder triangles are targetable, terrain depth occludes, depletion removes geometry',()=>{
 const {w,rock,root}=fixture(),ground=(x,z)=>generatedElevation(w.seed,x,z,2)+1;
 const meshes=[],center=w.entities.p1.position;
 const before=createFrontierDecor(w.seed,center,ground);
 const interactive=createFrontierDecor(w.seed,center,ground,undefined,undefined,undefined,()=>true,m=>meshes.push(m));
 assert.deepEqual(interactive,before);assert.ok(meshes.length<=50);
 const mesh=meshes.find(m=>m.id===rock.id);assert.equal(mesh.vertices.length,108);assert.deepEqual(mesh.position,root);
 const origin={x:rock.x,y:root.y+4,z:rock.z},ray={x:0,y:-1,z:0};
 const hit=pickRock(meshes,origin,ray,10);assert.equal(hit.rock,rock.id);
 assert.equal(pickRock(meshes,origin,ray,hit.depth-.01),undefined);
 assert.equal(pickRock(meshes,{...origin,x:rock.x+2},ray,10)?.rock===rock.id,false);
 const lens={yaw:0,pitch:0,width:390,height:844};
 const selected=aimedTerrain(w,'p1','mine',lens,hit).selection;
 assert.equal(selected.label,'Collect stone');assert.equal(selected.rock,rock.id);
 assert.deepEqual(resolveAim(w,'p1','mine',lens,hit,selected),root);
 assert.equal(resolveAim(w,'p1','mine',lens,{position:root,adjacent:root},selected),undefined);
 for(const tool of ['dirt','stone']){
  const pickup=aimedTerrain(w,'p1',tool,lens,hit).selection;
  assert.equal(pickup.rock,rock.id);
  assert.deepEqual(resolveAim(w,'p1',tool,lens,hit,pickup),root);
  assert.equal(resolveAim(w,'p1','mine',lens,hit,pickup),undefined);
 }
 const r=new Runtime(w);r.start();r.dispatch({id:'stone1',actor:'p1',revision:0,type:'collect-stone',rock:rock.id});
 const after=r.snapshot(),remaining=[];
 const cleared=createFrontierDecor(w.seed,center,ground,undefined,undefined,undefined,id=>!Object.hasOwn(after.quarried,id),m=>remaining.push(m));
 assert.equal(before.positions.length-cleared.positions.length,108);
 assert.equal(remaining.some(m=>m.id===rock.id),false);
 assert.throws(()=>validateStoneCollection(after,'p1',rock.id),/already collected/);
});

test('JW442-E nearby stone finds the same canonical rock, rejects exhaustion, unsupported roots and remote actors',()=>{
 const {w,rock,root}=fixture();
 assert.equal(nearestCollectibleRock(w,'p1'),rock.id);
 assert.equal(nearestCollectibleRock(w,'p2'),undefined);
 assert.equal(nearestCollectibleRock(createPhysicalWorld(17),'p1'),undefined);
 const r=new Runtime(w);r.start();
 r.dispatch({id:'deplete',actor:'p1',revision:0,type:'collect-stone',rock:rock.id});
 assert.notEqual(nearestCollectibleRock(r.snapshot(),'p1'),rock.id);
 const cut=new Runtime(w);cut.start();cut.dispatch({id:'cut',actor:'p1',revision:0,type:'mine',position:root});
 assert.notEqual(nearestCollectibleRock(cut.snapshot(),'p1'),rock.id);
});
