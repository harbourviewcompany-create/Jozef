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

test('JW423 exact direct apron and streamed decor packing preserve every byte and ordered visibility range',async()=>{
 const {frontierApron,mergeTerrainMeshes}=await import('../.typed-build/game/frontier-terrain.js');
 const {indexFrontierDecor}=await import('../.typed-build/game/frontier-buffers.js');
 const {createFrontierDecor}=await import('../.typed-build/game/frontier-assets.js');
 function reference(center,ground){
  const positions=[],normals=[],colors=[];
  for(let x=center.x-104;x<center.x+104;x+=4)for(let z=center.z-104;z<center.z+104;z+=4){
   if(Math.abs(x-center.x)<20&&Math.abs(z-center.z)<20)continue;
   const corners=[[x,ground(x,z),z],[x+4,ground(x+4,z),z],[x+4,ground(x+4,z+4),z+4],[x,ground(x,z+4),z+4]];
   for(const j of [0,2,1,0,3,2]){
    positions.push(...corners[j]);normals.push(0,1,0);
    const moss=.94+Math.sin(x*.1+z*.08)*.06;colors.push(.36*moss,.44*moss,.21*moss);
   }
  }
  return {positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Float32Array(colors)};
 }
 const ground=(x,z)=>Math.floor(Math.sin(x*.1)+Math.cos(z*.1));
 for(const center of [{x:0,y:0,z:0},{x:-32,y:3,z:24},{x:100,y:-2,z:-128}]){
  const apron=frontierApron(center,ground),vegetation=createFrontierDecor(17,center,ground);
  assert.deepEqual(apron,reference(center,ground));
  const old=indexFrontierMesh(mergeTerrainMeshes(apron,vegetation)),next=indexFrontierDecor(apron,vegetation);
  assert.deepEqual(next.vertices,old.vertices);assert.deepEqual(next.indices,old.indices);assert.deepEqual(next.ranges,old.ranges);
 }
});

test('JW525 frustum plane preparation matches exact ordered reference runs across camera and region boundaries',()=>{
 const reference=(ranges,frustum)=>{
  const runs=[],[ex,ey,ez]=frustum.eye;
  for(const range of ranges){
   const [cx,cy,cz]=range.center,[hx,hy,hz]=range.half,dx=cx-ex,dy=cy-ey,dz=cz-ez;
   const margin=.1+Math.max(Math.abs(cx),Math.abs(cy),Math.abs(cz),Math.abs(ex),Math.abs(ey),Math.abs(ez))*.00002;
   if(frustum.planes.some(([x,y,z,w])=>x*dx+y*dy+z*dz+w+Math.abs(x)*hx+Math.abs(y)*hy+Math.abs(z)*hz < -margin*Math.max(1,Math.abs(x)+Math.abs(y)+Math.abs(z))))continue;
   const previous=runs.at(-1);
   if(previous&&range.first-(previous.first+previous.count)<=384)previous.count=range.first+range.count-previous.first;
   else runs.push({first:range.first,count:range.count});
  }
  return runs;
 };
 for(const seed of [17,231,9001]){
  const w=createPhysicalWorld(seed),base=w.entities.p1.position;
  for(const center of [base,{x:-100,y:0,z:99},{x:98000,y:12,z:-97000}]){
   const mesh=indexFrontierMesh(frontierTerrain(w,center,24));
   for(let i=0;i<48;i++){
    const yaw=i*Math.PI/24,pitch=(i%9-4)*.19,aspect=i%2?.59:1.7;
    const frustum=frontierFrustum([center.x+.5+i*.13,center.y+1.62,center.z+.5-i*.21],yaw,pitch,aspect);
    assert.deepEqual(visibleFrontierRuns(mesh.ranges,frustum),reference(mesh.ranges,frustum));
   }
  }
 }
});
