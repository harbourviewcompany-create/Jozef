import test from 'node:test';
import assert from 'node:assert/strict';
import {camera,RAY_SAMPLE_BYTES} from '../.typed-build/packages/presentation/camera.js';
import {OwnedRayPool} from '../.typed-build/game/ray-pool.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
import {explorer} from '../.typed-build/game/explore.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {gait} from '../.typed-build/game/motion.js';

test('ray pool retains one admitted backing, rejects exhaustion and invalidates every stale borrower',()=>{
 const owner=new RenderingResources(RAY_SAMPLE_BYTES),pool=new OwnedRayPool(owner);
 const blocker=owner.reserve(1);
 assert.equal(pool.tryGet(),undefined);assert.throws(()=>pool.get(),/budget exceeded/);
 assert.equal(pool.report().allocations,0);blocker.release();
 const w=createPhysicalWorld(17),p=w.entities.p1.position,cache=pool.get();
 const original=camera(w,p,0,.1,800,544,cache),hit=original.cast(400,485);
 assert.ok(hit);assert.deepEqual(hit,camera(w,p,0,.1).cast(400,485));
 const modified={...w,chunks:writeEdit(w.chunks,hit.position,null)};
 const current=camera(modified,p,0,.1,800,544,pool.get());
 assert.equal(original.cast(400,485),undefined);assert.equal(original.project(hit.position),undefined);
 assert.deepEqual(current.cast(400,485),camera(modified,p,0,.1).cast(400,485));
 assert.notDeepEqual(current.cast(400,485),hit);
 assert.equal(pool.report().allocations,1);assert.equal(pool.report().reuses,1);assert.equal(owner.report().bytes,RAY_SAMPLE_BYTES);
 pool.drop();assert.equal(current.cast(400,485),undefined);assert.equal(owner.report().bytes,0);
 assert.throws(()=>camera(w,p,0,.1,800,544,cache),/disposed/);
 const replacement=camera(w,p,0,.1,800,544,pool.get());assert.deepEqual(replacement.cast(400,485),hit);
 pool.dispose();pool.dispose();assert.equal(replacement.cast(400,485),undefined);assert.equal(pool.tryGet(),undefined);
 assert.throws(()=>pool.get(),/disposed/);assert.equal(owner.report().allocations,0);
});

test('first-person regional snapshots skip unchanged clocks, ignore distant edits, and invalidate nearby geometry',()=>{
 const prev=globalThis.document;
 const brush=fields=>new Proxy(fields,{get:(value,key)=>key in value?value[key]:()=>{}});
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>brush({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})})})};
 const owner=new RenderingResources(2_000_000),eye=explorer(owner);
 try{
  let w=createPhysicalWorld(17);const p=w.entities.p1.position,pose=gait().sample(p,0,true),target=brush({canvas:{width:300,height:200}});
  const draw=(world,yaw=0)=>eye.render(target,world,'p1',yaw,.1,p,undefined,0,pose,true,pose);
  draw(w);const initial=eye.resourceUsage();assert.equal(initial.regionScans,1);assert.equal(initial.rayPool.allocations,1);
  draw({...w,clock:1});assert.equal(eye.resourceUsage().regionScans,1);assert.equal(eye.resourceUsage().rebuilds,initial.rebuilds);
  draw(w,.2);const turned=eye.resourceUsage();assert.equal(turned.regionScans,1);assert.equal(turned.rebuilds,initial.rebuilds+1);
  w={...w,chunks:writeEdit(w.chunks,{x:80,y:0,z:80},'stone')};
  draw(w,.2);assert.equal(eye.resourceUsage().regionScans,2);assert.equal(eye.resourceUsage().rebuilds,turned.rebuilds);
  const hit=camera(w,p,.2,.1,300,200).cast(150,180);assert.ok(hit);
  w={...w,chunks:writeEdit(w.chunks,hit.position,null)};
  draw(w,.2);const edited=eye.resourceUsage();
  assert.equal(edited.regionScans,3);assert.equal(edited.rebuilds,turned.rebuilds+1);
  assert.deepEqual(eye.pick(150,180),camera(w,p,.2,.1,300,200).cast(150,180));
  assert.equal(edited.rayPool.allocations,1);assert.equal(edited.rayPool.reuses,2);assert.equal(edited.bytes,owner.report().bytes);assert.ok(edited.peakBytes>=edited.bytes);
 }finally{eye.dispose();assert.equal(owner.report().bytes,0);if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
});

test('first-person ray admission fails closed and retries the retained raster within budget',()=>{
 const prev=globalThis.document;
 const brush=fields=>new Proxy(fields,{get:(value,key)=>key in value?value[key]:()=>{}});
 let allocations=0;
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>brush({createImageData:(w,h)=>{allocations++;return {data:new Uint8ClampedArray(w*h*4)};}})})};
 const owner=new RenderingResources(300*200*12+RAY_SAMPLE_BYTES),eye=explorer(owner);
 try{
  const w=createPhysicalWorld(17),p=w.entities.p1.position,pose=gait().sample(p,0,true),target=brush({canvas:{width:300,height:200}});
  const draw=()=>eye.render(target,w,'p1',0,.1,p,undefined,0,pose,true,pose);
  const held=owner.reserve(1);assert.throws(draw,/budget exceeded/);assert.equal(eye.pick(150,180),undefined);assert.equal(allocations,1);
  assert.equal(eye.resourceUsage().rayPool.bytes,0);held.release();draw();
  assert.equal(allocations,1);assert.equal(eye.resourceUsage().rayPool.allocations,1);
  assert.deepEqual(eye.pick(150,180),camera(w,p,0,.1,300,200).cast(150,180));
 }finally{eye.dispose();assert.equal(owner.report().bytes,0);if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
});

test('first-person dependency bounds and exact picking remain valid at the canonical world edge',()=>{
 const prev=globalThis.document;
 const brush=fields=>new Proxy(fields,{get:(value,key)=>key in value?value[key]:()=>{}});
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>brush({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})})})};
 const owner=new RenderingResources(),eye=explorer(owner);
 try{
  const original=createPhysicalWorld(17),p={...original.entities.p1.position,x:100000};
  const w={...original,entities:{...original.entities,p1:{...original.entities.p1,position:p}}};
  const pose=gait().sample(p,0,true),target=brush({canvas:{width:300,height:200}});
  for(const yaw of [0,Math.PI]){eye.render(target,w,'p1',yaw,.1,p,undefined,0,pose,true,pose);assert.deepEqual(eye.pick(150,180),camera(w,p,yaw,.1,300,200).cast(150,180));}
  assert.equal(eye.resourceUsage().regionScans,1);assert.equal(eye.resourceUsage().rayPool.allocations,1);
 }finally{eye.dispose();assert.equal(owner.report().bytes,0);if(prev===undefined)delete globalThis.document;else globalThis.document=prev;}
});
