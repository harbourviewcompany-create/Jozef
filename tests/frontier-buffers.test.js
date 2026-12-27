import test from 'node:test';
import assert from 'node:assert/strict';
import {indexFrontierMesh,interleaveFrontierMesh,frontierFrustum,visibleFrontierRuns} from '../.typed-build/game/frontier-buffers.js';
import {frontierTerrain} from '../.typed-build/game/frontier-terrain.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';

test('indexed canonical terrain preserves every original vertex attribute and triangle order',()=>{
 const world=createPhysicalWorld(17),mesh=frontierTerrain(world,world.entities.p1.position,24);
 const original=interleaveFrontierMesh(mesh),indexed=indexFrontierMesh(mesh);
 assert.equal(indexed.indices.length,original.length/9);
 assert.ok(indexed.vertices.byteLength+indexed.indices.byteLength<original.byteLength);
 for(let i=0;i<indexed.indices.length;i++){
  const vertex=indexed.indices[i]*9;
  for(let k=0;k<9;k++)assert.ok(Object.is(indexed.vertices[vertex+k],original[i*9+k]));
 }
 let end=0;
 for(const range of indexed.ranges){
  assert.equal(range.first,end);assert.equal(range.count%3,0);
  end+=range.count;
 }
 assert.equal(end,indexed.indices.length);
});

test('visibility rejection is conservative and preserves ordered triangle runs',()=>{
 const range=(first,center,half=[.1,.1,.1])=>({first,count:384,center,half});
 const bounds=[
  range(0,[-4,0,0]),range(384,[4,0,0]),range(768,[4,0,5]),
  range(1152,[4,0,-5]),range(1536,[-3,0,0]),range(1920,[0,0,0],[1,1,1]),
  range(2304,[4,0,0]),range(2688,[4,0,0]),range(3072,[-4,0,0])
 ];
 const west=frontierFrustum([0,0,0],0,0,1);
 assert.deepEqual(visibleFrontierRuns(bounds,west),[{first:0,count:384},{first:1536,count:768},{first:3072,count:384}]);
 const east=frontierFrustum([0,0,0],Math.PI,0,1);
 assert.ok(visibleFrontierRuns(bounds,east).some(r=>r.first<=384&&r.first+r.count>=768));
 // A range intersecting a clip plane must not be rejected on its center alone.
 assert.deepEqual(visibleFrontierRuns([range(0,[-3,0,2],[.1,.1,1.9])],west),[{first:0,count:384}]);
});

test('index compression never merges normals, materials, or negative zero',()=>{
 const positions=new Float32Array([0,0,0,0,0,0,-0,0,0,0,0,0,0,0,0,0,0,0]);
 const normals=new Float32Array([1,0,0,0,1,0,1,0,0,1,0,0,1,0,0,1,0,0]);
 const colors=new Float32Array([1,0,0,1,0,0,1,0,0,0,1,0,1,0,0,1,0,0]);
 const source={positions,normals,colors},indexed=indexFrontierMesh(source),flat=interleaveFrontierMesh(source);
 for(let i=0;i<indexed.indices.length;i++)for(let j=0;j<9;j++)assert.ok(Object.is(indexed.vertices[indexed.indices[i]*9+j],flat[i*9+j]));
 assert.notEqual(indexed.indices[0],indexed.indices[1]);assert.notEqual(indexed.indices[0],indexed.indices[2]);assert.notEqual(indexed.indices[3],indexed.indices[4]);
});
