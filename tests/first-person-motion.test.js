import test from 'node:test';
import assert from 'node:assert/strict';
import {firstPersonPosition} from '../.typed-build/game/first-person-motion.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
const flat={...createPhysicalWorld(17),version:1,generator:undefined,edits:{}};
const canonical={x:0,y:2,z:0};
test('first-person camera follows turns, climbs and falls without snapping to committed position',()=>{
 for(const visual of [{x:-.7,y:1.4,z:0},{x:.6,y:2.5,z:0},{x:-.3,y:2,z:.6},{x:0,y:2.8,z:0}]){
  assert.deepEqual(firstPersonPosition(flat,canonical,visual,false),visual);
  assert.equal(firstPersonPosition(flat,canonical,visual,true),canonical);
 }
});
test('solid crossed eye path, invalid input and excessive displacement fall back to canonical',()=>{
 const visual={x:-1,y:2,z:0};
 const blocked={...flat,edits:{'-1,3,0':'stone'}};
 assert.equal(firstPersonPosition(blocked,canonical,visual,false),canonical);
 assert.equal(firstPersonPosition(flat,canonical,{x:-3,y:2,z:0},false),canonical);
 assert.equal(firstPersonPosition(flat,canonical,{x:NaN,y:2,z:0},false),canonical);
});
