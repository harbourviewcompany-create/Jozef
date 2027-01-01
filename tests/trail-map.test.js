import test from 'node:test';
import assert from 'node:assert/strict';
import {survey,bearing} from '../.typed-build/game/trail-map.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {screenToGround} from '../.typed-build/game/steering.js';

test('survey follows canonical depletion and restoration',()=>{
 const w=createPhysicalWorld(17,2),pins=survey(w,'p1');
 const rock=pins.find(p=>p.kind==='Stone'),tree=pins.find(p=>p.kind==='Tree');
 assert.ok(rock&&tree);
 const after=survey({...w,quarried:{[rock.id]:'p1'},woodland:{harvested:{[tree.id]:'p1'}}},'p1');
 assert.deepEqual(after,pins.filter(p=>!(p.kind==='Stone'&&p.id===rock.id||p.kind==='Tree'&&p.id===tree.id)));
 assert.deepEqual(survey(w,'p1'),pins);
 assert.deepEqual(survey({...w,generator:1},'p1'),[]);
});
test('compass matches joystick across camera rotations',()=>{
 for(const yaw of [0,.35,Math.PI/2,Math.PI,-2.1]){
  for(const [x,y,arrow] of [[0,-5,'↑'],[5,0,'→'],[-5,0,'←'],[0,5,'↓']]){
   assert.equal(bearing({x:0,z:0},{...screenToGround(x,y,yaw),kind:'Stone'},yaw),arrow+' Stone · 5 blocks');
  }
 }
});

import {createTrailTracker} from '../.typed-build/game/trail-map.js';
import {generatedElevation} from '../.typed-build/packages/world-kernel/geography.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {canonicalRock,rockRoot} from '../.typed-build/packages/world-kernel/quarry.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';

test('gathering route advances after a durable stone command, not on an unrelated tick',()=>{
 const world=createPhysicalWorld(17,2),rock=canonicalRock(world.seed,'1,1,0'),root=rockRoot(world,rock);
 const fixture={...world,entities:{...world.entities,p1:{...world.entities.p1,position:{...root,y:root.y+1}}}};
 const pin=survey(fixture,'p1').find(p=>p.kind==='Stone');
 assert.equal(pin.id,rock.id);
 const track=createTrailTracker();
 assert.equal(track(fixture,'p1',pin),pin);
 assert.equal(track({...fixture,clock:fixture.clock+1},'p1',pin),pin);
 const r=new Runtime(fixture);r.start();
 r.dispatch({type:'collect-stone',actor:'p1',id:'route-stone',rock:rock.id,revision:0});
 const saved=restore(r.save());
 assert.equal(saved.players.p1.stone,1);
 assert.equal(saved.quarried[rock.id],'p1');
 const next=survey(saved,'p1').find(p=>p.kind==='Stone');
 assert.ok(next&&next.id!==pin.id);
 assert.deepEqual(track(saved,'p1',pin),next);
 assert.equal(track(saved,'p1',next),next);
});

test('tracked resource root edits invalidate only the live target; exhausted routes stop',()=>{
 const w=createPhysicalWorld(17,2),track=createTrailTracker();
 for(const kind of ['Tree','Stone']){
  const pins=survey(w,'p1').filter(p=>p.kind===kind),pin=pins[0];
  assert.ok(pins.length>1);
  const root={x:pin.x,y:generatedElevation(w.seed,pin.x,pin.z,2),z:pin.z};
  assert.equal(track(w,'p1',pin),pin);
  for(const changes of [[root,null],[{...root,y:root.y+1},'stone']]){
   const edited={...w,chunks:writeEdit(w.chunks,...changes)};
   const next=survey(edited,'p1').find(p=>p.kind===kind);
   assert.ok(next&&next.id!==pin.id);
   assert.deepEqual(track(edited,'p1',pin),next);
   assert.equal(track(w,'p1',pin),pin);
  }
  const depleted=Object.fromEntries(pins.map(p=>[p.id,'p1']));
  const exhausted=kind==='Tree'?{...w,woodland:{harvested:depleted}}:{...w,quarried:depleted};
  assert.equal(track(exhausted,'p1',pin),undefined);
 }
 const shelter={kind:'Shelter',id:'plan',x:0,z:0};
 assert.deepEqual(track(w,'p1',shelter,{x:7,z:3}),{kind:'Shelter',id:'plan',x:7,z:3});
 assert.equal(track(w,'p1',shelter),undefined);
 assert.equal(track({...w,generator:1},'p1',shelter),undefined);
});
