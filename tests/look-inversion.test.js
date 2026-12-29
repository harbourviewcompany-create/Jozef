import test from 'node:test';
import assert from 'node:assert/strict';
import {lookAngles} from '../.typed-build/game/camera.js';
test('normal look follows horizontal and vertical swipe; axes invert independently',()=>{
 const normal={x:false,y:false};
 assert.deepEqual(lookAngles(0,0,25,50,100,200,normal),{yaw:1,pitch:.5});
 assert.deepEqual(lookAngles(0,0,25,50,100,200,{x:true,y:false}),{yaw:-1,pitch:.5});
 assert.deepEqual(lookAngles(0,0,25,50,100,200,{x:false,y:true}),{yaw:1,pitch:-.5});
 assert.deepEqual(lookAngles(0,0,25,50,100,200,{x:true,y:true}),{yaw:-1,pitch:-.5});
 assert.equal(lookAngles(0,0,0,1000,100,200,normal).pitch,1.45);
 assert.equal(lookAngles(0,0,0,-1000,100,200,normal).pitch,-1.25);
});
