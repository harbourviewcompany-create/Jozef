import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {createWorld,upgradeSpatial} from '../.typed-build/packages/world-kernel/index.js';
import {createFrontierDecor} from '../.typed-build/game/frontier-assets.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
import {originalFrontierEye,resolveFrontierCamera,FrontierCameraOcclusion,MAX_CAMERA_OCCLUDERS,CAMERA_OCCLUDER_BYTES} from '../.typed-build/game/frontier-camera.js';

const p={x:0,y:1,z:0},none=new Float32Array(0),raw=createPhysicalWorld(17);
const flat={...createWorld(17),clock:raw.clock,entities:raw.entities};
const solve=(world=flat,position=p,yaw=0,boxes=none)=>resolveFrontierCamera(world,position,yaw,boxes,boxes.length/6);
test('unobstructed camera is exactly the original eye and the sweep is bounded for each yaw',()=>{
 for(let i=0;i<72;i++){
  const yaw=i*Math.PI/36,result=solve(flat,p,yaw);
  assert.deepEqual(result.eye,originalFrontierEye(p,yaw,true));assert.equal(result.fraction,1);
  assert.equal(result.terrainBlocked,false);assert.ok(result.voxelQueries>0&&result.voxelQueries<100);
 }
 assert.deepEqual(originalFrontierEye(p,0,false),{x:.5,y:2.62,z:.5});
});
test('canonical walls retract the camera before the conservative margin; removal and spatial upgrade preserve authority',()=>{
 const world={...flat,edits:{'3,3,0':'stone'}},before=JSON.stringify(world);
 const result=solve(world);assert.equal(result.terrainBlocked,true);assert.ok(result.fraction<1&&result.eye.x<2.82);
 assert.deepEqual(solve(upgradeSpatial(world)),result);assert.equal(JSON.stringify(world),before);
 assert.equal(solve({...world,edits:{'3,3,0':null}}).fraction,1);
 const back=solve({...flat,edits:{'-4,3,0':'stone'}},p,Math.PI);
 assert.equal(back.terrainBlocked,true);assert.ok(back.eye.x>-2.82);
 const diagonal=solve({...flat,edits:{'3,3,3':'dirt'}},p,Math.PI/4);
 assert.equal(diagonal.terrainBlocked,true);assert.ok(diagonal.eye.x<2.82&&diagonal.eye.z<2.82);
});
test('decor retraction is nearest-first and recovery detects obstructed anchor or clearance-limited cases',()=>{
 const boxes=new Float32Array([5,1,0,6,6,1,2,1,0,3,6,1]),result=solve(flat,p,0,boxes);
 assert.equal(result.decorBlocked,true);assert.ok(result.eye.x<1.82&&result.fraction<.2);
 const reordered=new Float32Array([...boxes.slice(6),...boxes.slice(0,6)]);
 assert.deepEqual(solve(flat,p,0,reordered),result);
 const inside=solve(flat,p,0,new Float32Array([0,1,0,1,4,1]));
 assert.equal(inside.anchorObstructed,true);
 const near=solve(flat,p,0,new Float32Array([.55,1,0,1,4,1]));
 assert.equal(near.clearanceLimited,true);assert.equal(near.decorBlocked,true);
 const away=solve(flat,p,0,new Float32Array([-.5,1,0,.4,4,1]));
 assert.equal(away.fraction,1);
 assert.throws(()=>resolveFrontierCamera(flat,p,0,none,1),/Invalid/);
});
test('camera resource transaction is bounded, reusable, fail-closed, idempotently disposed',()=>{
 const owner=new RenderingResources(CAMERA_OCCLUDER_BYTES),pool=new FrontierCameraOcclusion(owner);
 assert.throws(()=>pool.resolve(flat,p,0),/not committed/);
 pool.begin();assert.equal(owner.report().bytes,CAMERA_OCCLUDER_BYTES);
 assert.throws(()=>pool.begin(),/unavailable/);
 assert.throws(()=>pool.append(NaN,0,0,1,1,1),/Invalid/);
 for(let i=0;i<MAX_CAMERA_OCCLUDERS;i++)pool.append(2,1,0,3,6,1);
 assert.throws(()=>pool.append(0,0,0,1,1,1),/capacity/);
 pool.abort();assert.equal(owner.report().bytes,0);assert.throws(()=>pool.resolve(flat,p,0),/not committed/);
 for(let i=0;i<20;i++){
  pool.begin();pool.append(2,1,0,3,6,1);pool.commit();
  assert.equal(owner.report().allocations,1);assert.ok(pool.resolve(flat,p,0).decorBlocked);
 }
 pool.dispose();pool.dispose();assert.equal(owner.report().allocations,0);assert.equal(owner.report().bytes,0);
 assert.throws(()=>pool.begin(),/unavailable/);assert.throws(()=>pool.resolve(flat,p,0),/not committed/);
 const low=new RenderingResources(CAMERA_OCCLUDER_BYTES-1),unfunded=new FrontierCameraOcclusion(low);
 assert.throws(()=>unfunded.begin(),/budget exceeded/);assert.equal(low.report().bytes,0);unfunded.dispose();
});
test('static camera cache is immutable and invalidates on edits, pose, yaw, generation and reconstruction',()=>{
 const owner=new RenderingResources(),pool=new FrontierCameraOcclusion(owner);pool.begin();pool.commit();
 const a=pool.resolve(flat,p,0);assert.equal(pool.resolve({...flat,clock:10},p,0),a);
 assert.throws(()=>{pool.report().last.eye.x=99;},TypeError);
 const edited={...flat,edits:{'3,3,0':'stone'}};
 const b=pool.resolve(edited,p,0);assert.notEqual(b,a);assert.ok(b.terrainBlocked);
 assert.notEqual(pool.resolve(edited,p,.5),b);assert.notEqual(pool.resolve(edited,{...p,x:1},.5),b);
 const staticAgain=pool.resolve(flat,p,0);pool.invalidate();assert.notEqual(pool.resolve(flat,p,0),staticAgain);
 pool.begin();pool.append(2,1,0,3,6,1);assert.throws(()=>pool.resolve(flat,p,0),/not committed/);
 pool.commit();assert.ok(pool.resolve(flat,p,0).decorBlocked);assert.equal(pool.report().hits,1);
 pool.dispose();assert.equal(owner.report().bytes,0);
});
test('bounds publish original Float32 vertices without changing any decorative mesh component',()=>{
 for(const seed of [1,17,38]){
  const center={x:5,y:1,z:-3},ground=(x,z)=>Math.floor(Math.sin(x*.1)+Math.cos(z*.1));
  const boxes=[],before=createFrontierDecor(seed,center,ground),after=createFrontierDecor(seed,center,ground,(...box)=>boxes.push(box));
  assert.deepEqual(after,before);assert.ok(boxes.length>120&&boxes.length<=MAX_CAMERA_OCCLUDERS);
  const values=[new Set(),new Set(),new Set()];
  for(let i=0;i<after.positions.length;i++)values[i%3].add(after.positions[i]);
  for(const box of boxes)for(let axis=0;axis<3;axis++){
   assert.ok(box[axis]<=box[axis+3]);assert.ok(values[axis].has(box[axis]));assert.ok(values[axis].has(box[axis+3]));
  }
 }
});
