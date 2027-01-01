import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createFoundingWorld,upgradeSpatial,apply,voxel} from '../.typed-build/packages/world-kernel/index.js';
import {valleySurfaceRegion,surfaceFace} from '../.typed-build/game/valley-surface-nets.js';
const p=(x,y,z)=>({x,y,z});
function validate(w,r){
 const {positions,normals,colors}=r.mesh;
 assert.equal(positions.length,normals.length);assert.equal(positions.length,colors.length);
 assert.equal(positions.length/18,r.sources.length/4);
 assert.equal(r.rows.at(-1),positions.length);
 for(let t=0;t<positions.length/9;t++){
  const f=surfaceFace(r,t);assert.ok(f);const {solid,outward}=f;
  assert.notEqual(voxel(w,solid),null);
  assert.equal(voxel(w,p(solid.x+outward.x,solid.y+outward.y,solid.z+outward.z)),null);
  const a=t*9,n=normals.slice(a,a+3);
  assert.ok(Math.abs(Math.hypot(...n)-1)<1e-6);
  assert.ok(positions.slice(a,a+9).every(Number.isFinite));assert.ok(colors.slice(a,a+9).every(Number.isFinite));
  assert.deepEqual(normals.slice(a+3,a+6),n);assert.deepEqual(normals.slice(a+6,a+9),n);
 }
 assert.equal(surfaceFace(r,-1),undefined);assert.equal(surfaceFace(r,positions.length/9),undefined);
}
function oracle(r){
 const a=[];for(let i=0;i<r.mesh.positions.length/9;i++)a.push(JSON.stringify([surfaceFace(r,i),...['positions','normals','colors'].map(k=>Array.from(r.mesh[k].slice(i*9,i*9+9)))]));return a.sort();
}
test('JW430 level canonical ground has exact surface height, outward winding and source identity',()=>{
 const w=createWorld(17),r=valleySurfaceRegion(w,p(-3,-2,-3),p(3,2,3));
 validate(w,r);assert.equal(r.mesh.positions.length/9,7*7*2);
 for(let i=0;i<r.mesh.positions.length;i+=3){
  assert.equal(r.mesh.positions[i+1],1);
  assert.deepEqual(Array.from(r.mesh.normals.slice(i,i+3)),[0,1,0]);
 }
});
test('JW430 all three chunk seams reproduce combined geometry and source crossings exactly',()=>{
 for(const base of [createWorld(1),createFoundingWorld(17),createFoundingWorld(-73)]){
  const w=upgradeSpatial(base),min=p(-8,-8,-8),max=p(7,10,7),full=valleySurfaceRegion(w,min,max);
  validate(w,full);
  for(const axis of ['x','y','z']){
   const low={...max,[axis]:-1},high={...min,[axis]:0};
   const a=valleySurfaceRegion(w,min,low),b=valleySurfaceRegion(w,high,max);
   assert.deepEqual([...oracle(a),...oracle(b)].sort(),oracle(full));
  }
  assert.deepEqual(oracle(full),oracle(valleySurfaceRegion(JSON.parse(JSON.stringify(w)),min,max)));
 }
});
test('JW430 canonical mining cuts a faceted cavity and restored soil recovers the original geometry',()=>{
 for(const w of [createWorld(1),upgradeSpatial(createWorld(1))]){
  const min=p(-4,-4,-4),max=p(4,4,4),before=valleySurfaceRegion(w,min,max);
  const dug=apply(w,{id:'terrain-1',actor:'p1',type:'mine',position:p(0,0,0),revision:w.revision});
  const mined=valleySurfaceRegion(dug,min,max);validate(dug,mined);
  assert.notDeepEqual(oracle(mined),oracle(before));
  assert.ok(mined.mesh.positions.some((v,i)=>i%3===1&&v<1));
  assert.equal(voxel(dug,p(0,0,0)),null);assert.equal(dug.players.p1.dirt,1);
  const restored=apply(dug,{id:'terrain-2',actor:'p1',type:'build',material:'dirt',position:p(0,0,0),revision:dug.revision});
  assert.deepEqual(oracle(valleySurfaceRegion(restored,min,max)),oracle(before));
  assert.equal(restored.players.p1.dirt,0);assert.equal(voxel(w,p(0,0,0)),'dirt');
 }
});
test('JW430 bounded scratch and output admission release on success and capacity rejection',()=>{
 const w=createWorld(1),min=p(0,-1,0),max=p(3,2,3);let scratch=0,output=0;
 const reserve=bytes=>{assert.ok(bytes>0);scratch+=bytes;return ()=>{scratch-=bytes;};};
 const r=valleySurfaceRegion(w,min,max,reserve,bytes=>output=bytes);
 assert.equal(scratch,0);assert.equal(output,r.mesh.positions.byteLength*3+r.rows.byteLength+r.sources.byteLength);
 assert.throws(()=>valleySurfaceRegion(w,min,max,reserve,()=>{throw Error('admission');}),/admission/);assert.equal(scratch,0);
 assert.throws(()=>valleySurfaceRegion(w,min,max,reserve,undefined,1),/budget/);assert.equal(scratch,0);
 assert.throws(()=>valleySurfaceRegion(w,min,p(16,2,3),reserve),/Invalid/);assert.equal(scratch,0);
});
test('JW430 adversarial explicit mixed-material edits preserve canonical crossing identity',()=>{
 let seed=17;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 for(let trial=0;trial<15;trial++){
  const base=createWorld(trial),edits={};
  for(let z=-3;z<4;z++)for(let x=-3;x<4;x++)for(let y=-2;y<3;y++)edits[[x,y,z]]=[null,'dirt','stone'][random()%3];
  const w={...base,edits};
  const a=valleySurfaceRegion(w,p(-4,-3,-4),p(4,4,4)),b=valleySurfaceRegion(upgradeSpatial(w),p(-4,-3,-4),p(4,4,4));
  validate(w,a);assert.deepEqual(a,b);
 }
});

test('JW430 streaming cache admits surface mesh, packs the actual GPU channel order, invalidates edits and disposes',async()=>{
 const {FrontierRegions}=await import('../.typed-build/game/frontier-regions.js');
 const {RenderingResources}=await import('../.typed-build/game/render-resources.js');
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {writeEdit}=await import('../.typed-build/packages/world-kernel/spatial.js');
 const {indexFrontierMesh}=await import('../.typed-build/game/frontier-buffers.js');
 const owner=new RenderingResources(),cache=new FrontierRegions(owner,undefined,undefined,'surface');
 const w=createPhysicalWorld(17),c=w.entities.p1.position,radius=16;
 const mesh=world=>cache.withMesh(world,c,radius,m=>structuredClone(m));
 const first=mesh(w),before=cache.report();
 assert.ok(first.positions.length>0);assert.ok(before.bytes>0);
 cache.withPackedMesh(w,c,radius,packed=>{
  const expected=indexFrontierMesh(first);
  // Packed vertices may use a different exact deduplication strategy.
  for(let i=0;i<packed.indices.length;i++){
   const a=packed.indices[i]*9,b=expected.indices[i]*9;
   assert.deepEqual(packed.vertices.slice(a,a+9),expected.vertices.slice(b,b+9));
  }
 });
 assert.equal(cache.report().rebuilds,before.rebuilds);
 const q=p(c.x,c.y-1,c.z),changed={...w,chunks:writeEdit(w.chunks,q,voxel(w,q)===null?'dirt':null)};
 const next=mesh(changed);assert.notDeepEqual(next,first);
 const after=cache.report();assert.ok(after.rebuilds>before.rebuilds);
 const remote={...changed,chunks:writeEdit(changed.chunks,p(c.x+80,c.y,c.z+80),null)};
 assert.deepEqual(mesh(remote),next);assert.equal(cache.report().rebuilds,after.rebuilds);
 cache.dispose();assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
});

test('JW430 surface triangle picking returns the canonical source face rather than a synthetic position',async()=>{
 const {pickValleySurface}=await import('../.typed-build/game/valley-surface-nets.js');
 const w=createWorld(1),min=p(-4,-4,-4),max=p(4,4,4),r=valleySurfaceRegion(w,min,max);
 const hit=pickValleySurface(r,p(.5,4,.5),p(0,-2,0));
 assert.ok(hit);assert.deepEqual(hit.solid,p(0,0,0));assert.deepEqual(hit.outward,p(0,1,0));
 assert.deepEqual(hit.point,p(.5,1,.5));assert.equal(hit.distance,3);
 assert.equal(pickValleySurface(r,p(.5,4,.5),p(0,-1,0),2.99),undefined);
 assert.equal(pickValleySurface(r,p(.5,4,.5),p(0,1,0)),undefined);
 assert.equal(pickValleySurface(r,p(.5,4,.5),p(0,0,0)),undefined);
 assert.equal(pickValleySurface(r,p(.5,4,.5),p(0,-1,0),Infinity),undefined);
 const mined=apply(w,{id:'ray-dig',actor:'p1',type:'mine',position:hit.solid,revision:w.revision});
 const next=pickValleySurface(valleySurfaceRegion(mined,min,max),p(.5,4,.5),p(0,-1,0));
 assert.ok(next);assert.ok(next.point.y<1);assert.notDeepEqual(next.solid,hit.solid);
 assert.notEqual(voxel(mined,next.solid),null);
});

test('JW431 optimized dual-cell emission preserves all 256 predecessor corner masks at negative seams and world bounds',async()=>{
 const {createHash}=await import('node:crypto'),h=createHash('sha256');
 for(const [ox,oy,oz] of [[-17,-1,15],[99996,0,-99997]])for(let mask=0;mask<256;mask++){
  const edits={};
  for(let i=0;i<8;i++)edits[[ox+(i&1),oy+((i>>1)&1),oz+((i>>2)&1)]]=mask>>i&1?i%2?'dirt':'stone':null;
  const w=upgradeSpatial({...createWorld(17),edits}),r=valleySurfaceRegion(w,p(ox-1,oy-1,oz-1),p(ox+1,oy+1,oz+1));
  for(const a of [r.mesh.positions,r.mesh.normals,r.mesh.colors,r.rows,r.sources])h.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
 }
 // Frozen from PR35 exact 32cc9354 before optimization, including source identities.
 assert.equal(h.digest('hex'),'d8ab54c1628ebb2aa2d01a12f0ce057f05c66ef4f67bb2bd283af455844d087d');
});

test('JW432 presented surface picks across region seams and rejects failed, stale and disposed generations',async()=>{
 const {FrontierRegions}=await import('../.typed-build/game/frontier-regions.js');
 const {RenderingResources}=await import('../.typed-build/game/render-resources.js');
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {writeEdit}=await import('../.typed-build/packages/world-kernel/spatial.js');
 const owner=new RenderingResources(),cache=new FrontierRegions(owner,undefined,undefined,'surface');
 const w={...createPhysicalWorld(17),generator:undefined,chunks:{}},center=p(0,1,0),r=16;
 try{
  assert.equal(cache.surfacePicker(w,center,r),undefined);
  cache.withPackedMesh(w,center,r,()=>{});
  const pick=cache.surfacePicker(w,center,r);assert.ok(pick);
  for(const x of [-15.5,-.5,.5,15.5]){
   const hit=pick(p(x,4,.5),p(0,-1,0));assert.ok(hit);assert.equal(hit.distance,3);
   assert.deepEqual(hit.solid,p(Math.floor(x),0,0));
  }
  assert.equal(pick(p(.5,4,.5),p(0,-1,0),2.9),undefined);
  const mine=p(0,0,0),edited={...w,chunks:writeEdit(w.chunks,mine,null)};
  assert.equal(cache.surfacePicker(edited,center,r),undefined);
  const distant={...w,chunks:writeEdit(w.chunks,p(80,0,80),null)};
  assert.ok(cache.surfacePicker(distant,center,r));
  assert.equal(cache.surfacePicker(w,p(1,1,0),r),undefined);
  assert.throws(()=>cache.withMesh(edited,center,r,()=>{throw Error('upload failed');}),/upload failed/);
  assert.equal(pick(p(.5,4,.5),p(0,-1,0)),undefined);
  assert.equal(cache.surfacePicker(edited,center,r),undefined);
  cache.withMesh(edited,center,r,()=>{});
  const next=cache.surfacePicker(edited,center,r);assert.ok(next);
  const newHit=next(p(.5,4,.5),p(0,-1,0));assert.ok(newHit);assert.ok(newHit.point.y<1);
  assert.notDeepEqual(newHit.solid,mine);
  cache.dispose();assert.equal(next(p(.5,4,.5),p(0,-1,0)),undefined);
 }finally{cache.dispose();}
 assert.equal(owner.report().bytes,0);
});
test('JW432 surface ray uses the inverse of actual GPU projection at arbitrary pitch and viewport',async()=>{
 const {frontierSurfaceRay}=await import('../.typed-build/game/frontier-surface-ray.js');
 for(const yaw of [0,1.3,-2.6])for(const pitch of [-.5,0,.8])for(const [w,h] of [[390,720],[960,540]])for(const [x,y] of [[0,0],[w/2,h/2],[w*.81,h*.87]]){
  const ray=frontierSurfaceRay(yaw,pitch,w,h,x,y);assert.ok(ray);
  const along=-ray.x*Math.cos(yaw)-ray.z*Math.sin(yaw),depth=along*Math.cos(pitch)-ray.y*Math.sin(pitch);
  const up=along*Math.sin(pitch)+ray.y*Math.cos(pitch),right=ray.x*Math.sin(yaw)-ray.z*Math.cos(yaw);
  assert.ok(Math.abs(depth-1)<1e-10);
  assert.ok(Math.abs(w/2+right*1.856617647/(w/h)*w/2/depth-x)<1e-9);
  assert.ok(Math.abs(h/2-up*1.856617647*h/2/depth-y)<1e-9);
 }
 assert.equal(frontierSurfaceRay(0,0,390,720,-1,0),undefined);
});
