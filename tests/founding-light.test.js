import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {event,replay} from '../.typed-build/packages/runtime/replay.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';

test('First Light consumes real materials, protects the beacon and unlocks return for both players',()=>{
 const runtime=new Runtime(createPhysicalWorld(17)),base=runtime.save(),events=[];
 runtime.start();
 const act=(type,data={},actor='p1')=>{
  const revision=runtime.snapshot().revision;
  const command={type,id:'action'+revision,actor,revision,...data};
  runtime.dispatch(command);
  events.push(event(0,command));
  assert.equal(runtime.dispatch(command),revision+1);
 };
 assert.throws(()=>act('home'));
 assert.throws(()=>act('light'));
 for(const y of [0,-1,-3])act('mine',{position:{x:1,y,z:0}});
 for(let i=0;i<4;i++)act('move',{dx:-1,dz:0});
 act('found');act('light');
 assert.deepEqual(runtime.snapshot().players.p1,{dirt:0,stone:0});
 assert.throws(()=>act('mine',{position:{x:-6,y:0,z:0}}));
 act('home',{},'p2');
 assert.equal(runtime.snapshot().entities.p2.position.x,-6);
 assert.equal(replay(base,events),runtime.save());
 const world=restore(runtime.save());
 assert.equal(world.beacon.stage,'lit');
 world.beacon.at=100;
 assert.throws(()=>restore(JSON.stringify(world)));
});
