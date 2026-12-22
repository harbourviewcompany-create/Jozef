import test from 'node:test';import assert from 'node:assert/strict';import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';import {Runtime} from '../.typed-build/packages/runtime/index.js';
test('physical runtime persists clock and rejects invalid movement',()=>{const r=new Runtime(createPhysicalWorld(17));r.start();r.advance(100);assert.equal(r.snapshot().clock,2);assert.throws(()=>r.dispatch({type:'move',id:'bad',actor:'p1',dx:2,dz:0,revision:0}),/movement/);const restored=new Runtime(JSON.parse(r.save()));assert.equal(restored.tick,2);assert.deepEqual(restored.snapshot(),r.snapshot());});

test('body clearance uses entity height and excludes only the moving actor',async()=>{
 const {clearBody}=await import('../.typed-build/packages/world-kernel/collision.js');
 const {entity}=await import('../.typed-build/packages/world-kernel/entities.js');
 const w=createPhysicalWorld(17),p={x:0,y:5,z:0};
 assert.equal(clearBody(w,'p1',p),true);
 const entities={...w.entities,cart:entity('cart','vehicle',{...p,y:6})};
 assert.equal(clearBody(w,'p1',p,2,entities),false);
 assert.equal(clearBody(w,'p1',p,1,entities),true);
 assert.equal(clearBody(w,'p1',{...p,y:100000}),false);
 assert.equal(clearBody(w,'p1',w.entities.p2.position),false);
});
