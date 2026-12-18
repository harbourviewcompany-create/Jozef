import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {event,replay} from '../.typed-build/packages/runtime/replay.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';

const move=i=>({id:String(4000-i),revision:i,type:'move',actor:'p1',dx:i%2?1:-1,dz:0});
test('bounded receipts survive numeric key order, reload, retries and rotation',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();
 for(let i=0;i<3000;i++){
  r.dispatch(move(i));
  if(i===128)assert.equal(Object.keys(r.snapshot().receipts).length,64);
 }
 const raw=r.save();
 const copy=new Runtime(restore(raw));copy.start();
 assert.ok(Object.keys(copy.snapshot().receipts).length<=128);
 assert.equal(copy.dispatch(move(2999)),3000);
 assert.throws(()=>copy.dispatch(move(0)),/revision/);
 assert.equal(copy.save(),raw);
 assert.throws(()=>restore(JSON.stringify({...copy.snapshot(),receiptFloor:1})));
});
test('replay validates chronology and revision and crosses the receipt boundary',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();
 for(let i=0;i<128;i++)r.dispatch(move(i));
 const base=r.save();
 r.advance(150);r.dispatch(move(128));r.advance(100);
 const events=[event(3,move(128)),event(5,null)];
 assert.equal(replay(base,events),r.save());
 assert.throws(()=>replay(base,events.reverse()));
 assert.throws(()=>replay(base,[event(0,move(127))]));
 assert.throws(()=>replay(base,[event(12001,null)]));
});
