import test from 'node:test';
import assert from 'node:assert/strict';
import {rasterPacing} from '../.typed-build/game/raster-pacing.js';
test('sustained expensive walking lowers existing tier promptly, not after three seconds',()=>{
 const p=rasterPacing();p.reset(0);
 p.observe(39);p.observe(41);assert.equal(p.next(220,2,3,true),undefined);
 p.observe(38);assert.equal(p.next(220,2,3,true),1);
 p.reset(220);p.observe(55);p.observe(55);p.observe(55);
 assert.equal(p.next(400,1,3,true),undefined);assert.equal(p.next(420,1,3,true),0);
 assert.equal(p.next(900,0,3,true),undefined);
});
test('single stalls cannot drop detail; fast movement never triggers an allocation to raise it',()=>{
 const p=rasterPacing();p.reset(0);p.observe(50);p.observe(8);p.observe(45);
 assert.equal(p.next(400,2,3,true),undefined);
 for(let i=0;i<30;i++)p.observe(8);
 assert.equal(p.next(4000,2,3,true),undefined);
 assert.equal(p.next(4000,2,3,false),3);
 p.reset(4000);assert.equal(p.next(5000,3,3,false),undefined);
});
