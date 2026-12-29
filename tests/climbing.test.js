import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {event,replay} from '../.typed-build/packages/runtime/replay.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {climbTarget,createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';

function shaft(){
 const runtime=new Runtime(createPhysicalWorld(17)),base=runtime.save(),events=[];
 runtime.start();
 for(let i=0;i<4;i++){
  const c={id:'dig'+i,type:'mine',actor:'p1',revision:i,position:{x:0,y:-1-i,z:0}};
  events.push(event(runtime.tick,c));
  runtime.dispatch(c);
  runtime.advance(100);
 }
 return {runtime,base,events};
}
const climb={id:'climb',type:'climb',actor:'p1',revision:4};
test('climbing preserves the mined shaft, resources and exact journal replay',()=>{
 const {runtime,base,events}=shaft();
 const before=runtime.snapshot();
 for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
  assert.throws(()=>runtime.dispatch({id:'attempt',actor:'p1',revision:4,type:'move',dx,dz}),/Blocked/);
 }
 const resumed=new Runtime(restore(runtime.save()));resumed.start();
 events.push(event(resumed.tick,climb));
 assert.equal(resumed.dispatch(climb),5);
 assert.equal(resumed.dispatch(climb),5);
 const w=resumed.snapshot(),p=w.entities.p1.position;
 assert.ok(p.y>=0);
 assert.deepEqual(w.players,before.players);
 assert.deepEqual(w.chunks,before.chunks);
 assert.notEqual(voxel(w,{...p,y:p.y-1}),null);
 assert.equal(replay(base,events),resumed.save());
});
test('a roof or another player in the shaft prevents climbing without mutation',()=>{
 for(const roof of [true,false]){
  const w=shaft().runtime.snapshot(),q={x:0,y:-2,z:0};
  if(roof)w.chunks=writeEdit(w.chunks,q,'stone');
  else w.entities.p2.position=q;
  const r=new Runtime(w);r.start();
  const before=r.save();
  assert.equal(climbTarget(w,'p1'),undefined);
  assert.throws(()=>r.dispatch(climb),/No clear ledge/);
  assert.equal(r.save(),before);
 }
});

test('Founding Valley HUD reuses climb geometry only across clock-only snapshots',async()=>{
 const {createClimbHint}=await import('../.typed-build/game/hud.js');
 let calls=0;const hint=createClimbHint((w,actor)=>{calls++;return climbTarget(w,actor);});
 const w=shaft().runtime.snapshot(),original=hint(w,'p1');
 assert.ok(original);
 for(let i=1;i<=120;i++)assert.deepEqual(hint({...w,clock:w.clock+i},'p1'),original);
 assert.equal(calls,1);
 const q={x:0,y:-2,z:0};
 const peer={...w,entities:{...w.entities,p2:{...w.entities.p2,position:q}}};
 assert.equal(hint(peer,'p1'),undefined);
 const roof={...w,chunks:writeEdit(w.chunks,q,'stone')};
 assert.equal(hint(roof,'p1'),undefined);
 hint(roof,'p2');assert.equal(calls,4);
});
