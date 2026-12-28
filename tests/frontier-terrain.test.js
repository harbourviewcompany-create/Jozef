import test from 'node:test';import assert from 'node:assert/strict';
import {frontierTerrain,MAX_TERRAIN_VERTICES} from '../.typed-build/game/frontier-terrain.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
test('frontier mesh deterministically projects canonical terrain within strict geometry bounds',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position,a=frontierTerrain(w,p,3),b=frontierTerrain(w,p,3);
 assert.deepEqual(a,b);assert.ok(a.positions.length>0);assert.ok(a.positions.length/3<=MAX_TERRAIN_VERTICES);
 assert.equal(a.positions.length,a.normals.length);assert.equal(a.colors.length,a.normals.length);
 assert.ok(a.positions.every(Number.isFinite));assert.ok(a.colors.every(c=>c>=0&&c<=1));
 for(let i=0;i<a.normals.length;i+=3)assert.equal(Math.hypot(...a.normals.slice(i,i+3)),1);
 assert.throws(()=>frontierTerrain(w,p,100),/radius/);
});
