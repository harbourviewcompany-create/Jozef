import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';

test('bounded catch-up preserves short stalls without exceeding frame work budget',()=>{
 const a=new Runtime(createPhysicalWorld(17)),b=new Runtime(createPhysicalWorld(17));
 a.start();b.start();
 assert.equal(a.advance(1000),5);
 for(let i=0;i<3;i++)assert.equal(a.advance(0),5);
 for(let i=0;i<20;i++)assert.equal(b.advance(50),1);
 assert.deepEqual(a.snapshot(),b.snapshot());
 assert.equal(a.advance(0),0);
});
test('long stalls cap debt and suspension clears it',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();
 assert.equal(r.advance(60000),5);
 for(let i=0;i<7;i++)assert.equal(r.advance(0),5);
 assert.equal(r.advance(0),0);
 assert.equal(r.advance(1000),5);
 r.suspend();assert.equal(r.advance(1000),0);
 r.start();assert.equal(r.advance(0),0);
});
test('invalid elapsed time and malformed command leave authoritative state unchanged',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();
 const before=r.save();
 assert.throws(()=>r.advance(NaN));
 assert.throws(()=>r.dispatch({type:'unknown'}));
 assert.equal(r.save(),before);
 const copy=r.snapshot();copy.entities.p1.position.x+=1;
 assert.equal(r.save(),before);
});

test('prepared commands survive reload and duplicate replay without double execution',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();
 const input={type:'move',id:'receipt-test',actor:'p1',dx:-1,dz:0,revision:r.revision};
 const prepared=r.dispatchPrepared(input);
 const restored=new Runtime(JSON.parse(prepared.raw));restored.start();
 assert.equal(restored.revision,prepared.revision);
 const before=restored.save();
 assert.equal(restored.dispatchPrepared(input).revision,prepared.revision);
 assert.equal(restored.save(),before);
 assert.throws(()=>restored.dispatchPrepared({...input,dx:1}),/conflict/i);
 assert.equal(restored.save(),before);
});
test('serialization failure rolls back prepared command and permits exact retry',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();
 const input={type:'move',id:'fault-test',actor:'p1',dx:-1,dz:0,revision:r.revision};
 const before=r.save(),save=r.save.bind(r);
 r.save=()=>{throw Error('injected serialization failure');};
 assert.throws(()=>r.dispatchPrepared(input),/injected/);
 r.save=save;
 assert.equal(r.save(),before);
 const prepared=r.dispatchPrepared(input);
 assert.equal(prepared.revision,input.revision+1);
 assert.equal(JSON.parse(prepared.raw).receipts[input.id]!==undefined,true);
});

import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {gait} from '../.typed-build/game/motion.js';
test('JW120 two-block terrain wall rejects movement atomically and leaves character idle',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position;
 let chunks=w.chunks;
 for(let dy=0;dy<3;dy++)chunks=writeEdit(chunks,{x:p.x-1,y:p.y+dy,z:p.z},'stone');
 const r=new Runtime({...w,chunks});r.start();
 const before=r.save(),pose=gait();pose.sample(p,0,false);
 assert.throws(()=>r.dispatchPrepared({type:'move',id:'wall-collision',actor:'p1',dx:-1,dz:0,revision:r.revision}),/Blocked movement/);
 assert.equal(r.save(),before);
 assert.deepEqual(r.snapshot().entities.p1.position,p);
 assert.equal(pose.sample(r.snapshot().entities.p1.position,50,false).moving,false);
});

import {camera} from '../.typed-build/packages/presentation/camera.js';
test('JW120 fractional camera ray targets the same solid face with continuous depth',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position;
 let chunks=w.chunks;
 for(let dy=0;dy<3;dy++)chunks=writeEdit(chunks,{x:p.x-2,y:p.y+dy,z:p.z},'stone');
 for(let dx=0;dx<=1;dx++)for(let dy=0;dy<2;dy++)chunks=writeEdit(chunks,{x:p.x-dx,y:p.y+dy,z:p.z},null);
 const world={...w,chunks};
 for(const offset of [0,.25,.5,.75,1]){
  const hit=camera(world,{...p,x:p.x-offset},0,0).cast(400,272);
  assert.deepEqual(hit?.position,{x:p.x-2,y:p.y+1,z:p.z});
  assert.ok(Math.abs(hit.depth-(1.5-offset))<1e-9);
 }
});
