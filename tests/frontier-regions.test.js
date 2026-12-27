import test from 'node:test';import assert from 'node:assert/strict';
import {FrontierRegions} from '../.typed-build/game/frontier-regions.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
import {frontierTerrain} from '../.typed-build/game/frontier-terrain.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
const setup=()=>{const owner=new RenderingResources(),cache=new FrontierRegions(owner),world=createPhysicalWorld(17),center=world.entities.p1.position;return {owner,cache,world,center};};
const edit=(w,p)=>({...w,chunks:writeEdit(w.chunks,p,voxel(w,p)===null?'dirt':null)});
function check(cache,w,c){cache.withMesh(w,c,24,mesh=>assert.deepEqual(mesh,frontierTerrain(w,c,24)));}
test('partitioned terrain equals exact original triangle order, reuses unaffected regions and includes edit halo',()=>{
 const {owner,cache,world,center}=setup();check(cache,world,center);const first=cache.report();assert.equal(first.regions,16);assert.equal(first.rebuilds,16);
 check(cache,world,center);assert.equal(cache.report().rebuilds,16);assert.equal(cache.report().hits,16);
 // x=0 is a canonical chunk boundary: the edit can expose a face in x=-1.
 const next=edit(world,{x:0,y:center.y-1,z:0});check(cache,next,center);const after=cache.report();assert.ok(after.rebuilds>16&&after.rebuilds<32);
 const remote=edit(next,{x:80,y:center.y,z:80});check(cache,remote,center);assert.equal(cache.report().rebuilds,after.rebuilds);
 const moved={...center,x:center.x+8};check(cache,remote,moved);assert.ok(cache.report().rebuilds-after.rebuilds<16);
 cache.dispose();cache.dispose();assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);assert.throws(()=>check(cache,world,center),/disposed/);
});
test('regional admission rejection and interrupted aggregate consumption recover without stale output',()=>{
 const {owner,cache,world,center}=setup();check(cache,world,center);
 const next=edit(world,{x:0,y:center.y-1,z:0});const held=owner.reserve(owner.limit-owner.report().bytes,'fault');
 assert.throws(()=>check(cache,next,center),/budget exceeded/);held.release();check(cache,next,center);
 const bytes=owner.report().bytes;assert.throws(()=>cache.withMesh(next,center,24,()=>{throw Error('interrupted');}),/interrupted/);assert.equal(owner.report().bytes,bytes);check(cache,next,center);
 cache.dispose();assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
});
test('negative-coordinate regions and bounded travel preserve geometry and retire owned stores',()=>{
 const {owner,cache,world,center}=setup();for(const [x,z] of [[-32,-24],[-24,-24],[0,0],[32,24]]){check(cache,world,{...center,x,z});assert.ok(cache.report().regions<=16);assert.ok(owner.report().bytes<=owner.limit);}
 cache.dispose();assert.equal(owner.report().bytes,0);
});
