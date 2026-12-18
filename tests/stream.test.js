import test from 'node:test';
import assert from 'node:assert/strict';
import {stream} from '../.typed-build/server/stream.js';
import {receiver} from '../.typed-build/packages/runtime/stream.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
test('view bounds, delta, eviction, reconstruction and restart',()=>{
 const w=createPhysicalWorld(17),send=stream(),client=receiver();
 const capture=()=>send(JSON.stringify(w),'p1',client.cursor());
 const apply=frame=>JSON.parse(client.receive({frame}).raw);
 for(let x=0;x<1000;x++)w.chunks[x+',0,0']={0:'stone'};
 const full=capture();
 assert.equal(Object.keys(apply(full).chunks).length,2);
 w.clock++;
 const idle=capture();
 assert.deepEqual(idle.fields,{clock:1});
 assert.ok(JSON.stringify(idle).length<JSON.stringify(full).length);
 assert.equal(apply(idle).clock,1);
 w.entities.p1.position.x=64;
 const moved=capture();
 assert.deepEqual(Object.keys(apply(moved).chunks),['3,0,0','4,0,0','5,0,0']);
 assert.throws(()=>apply(idle),/out of date/);
 const reset=stream()(JSON.stringify(w),'p1',client.cursor());
 assert.equal(reset.base,null);
 assert.equal(apply(reset).entities.p1.position.x,64);
});

test('receipt deltas reconstruct exactly through compaction',async()=>{
 const {Runtime}=await import('../.typed-build/packages/runtime/index.js');
 const runtime=new Runtime(createPhysicalWorld(17)),send=stream(),view=receiver();
 runtime.start();
 for(let i=0;i<200;i++){
  runtime.dispatch({type:'move',id:'move'+i,actor:'p1',revision:i,dx:i%2?1:-1,dz:0});
  const frame=send(runtime.save(),'p1',view.cursor());
  assert.equal(Object.values(frame.receipts).filter(Boolean).length,1);
  assert.deepEqual(JSON.parse(view.receive({frame}).raw),runtime.snapshot());
 }
});
