import test from 'node:test';
import assert from 'node:assert/strict';
import {steer} from '../.typed-build/game/steering.js';

const up=[0,-20],down=[0,20],left=[-20,0],right=[20,0];
const step=(stick,yaw,held)=>steer(stick[0],stick[1],yaw,held);

test('3D steps follow the camera at each quarter turn',()=>{
 // [yaw, forward, right] matching the renderer camera basis.
 for(const [yaw,f,r] of [[0,[-1,0],[0,-1]],[Math.PI/2,[0,-1],[1,0]],[Math.PI,[1,0],[0,1]],[-Math.PI/2,[0,1],[-1,0]]]){
  assert.deepEqual(step(up,yaw),f);
  assert.deepEqual(step(right,yaw),r);
  assert.deepEqual(step(down,yaw),f.map(v=>-v||0));
  assert.deepEqual(step(left,yaw),r.map(v=>-v||0));
 }
});

test('every result is one cardinal step at any camera angle',()=>{
 for(let yaw=-7;yaw<=7;yaw+=.13)for(let a=0;a<6.3;a+=.21){
  const [dx,dz]=steer(Math.cos(a)*20,Math.sin(a)*20,yaw);
  assert.equal(Math.abs(dx)+Math.abs(dz),1);
 }
});

test('a held direction does not flicker near 45 degrees',()=>{
 const held=step(up,Math.PI/4-.05);
 assert.deepEqual(step(up,Math.PI/4+.05,held),held);
 assert.notDeepEqual(step(up,Math.PI/4+.05),held);
 assert.notDeepEqual(step(up,Math.PI/4+.3,held),held);
});

test('flat views keep screen directions, and a centred stick does nothing',()=>{
 assert.deepEqual(step(left),[-1,0]);
 assert.deepEqual(step(up),[0,-1]);
 assert.deepEqual(steer(0,0,1,[1,0]),[0,0]);
});
