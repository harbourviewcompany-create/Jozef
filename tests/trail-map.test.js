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
