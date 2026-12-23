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
