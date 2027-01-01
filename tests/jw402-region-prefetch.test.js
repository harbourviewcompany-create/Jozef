import test from 'node:test';
import assert from 'node:assert/strict';
import {FrontierRegionPrefetch} from '../.typed-build/game/frontier-region-prefetch.js';
import {FrontierRegions} from '../.typed-build/game/frontier-regions.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
import {frontierTerrain,frontierTerrainRegion} from '../.typed-build/game/frontier-terrain.js';
import {indexFrontierMesh} from '../.typed-build/game/frontier-buffers.js';
import {captureRegionTerrain,validRegionResult,predictedRegionCenter,REGION_JOB_BYTES,REGION_JOB_VERTICES} from '../.typed-build/game/frontier-region-job.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
const create=()=>{const endpoints=[];const make=()=>{const e={jobs:[],terminated:false,onmessage:null,onerror:null,onmessageerror:null,postMessage(job){this.jobs.push(job);},terminate(){this.terminated=true;}};endpoints.push(e);return e;};return {make,endpoints,get worker(){return endpoints.at(-1);}};};
const respond=(worker,override)=>{
 const job=worker.jobs.at(-1);
 let region;
 try{region=frontierTerrainRegion(job.terrain,job.bounds.min,job.bounds.max,undefined,undefined,REGION_JOB_VERTICES);}catch(e){if(e.message==='Frontier terrain geometry budget exceeded'){worker.onmessage({data:{id:job.id,capacity:true}});return;}throw e;}
 worker.onmessage({data:override??{id:job.id,region}});
};
const b=(x=0,z=0,y=0)=>({min:{x,y:y-10,z},max:{x:x+15,y:y+14,z:z+15}});
const edited=(w,p)=>({...w,chunks:writeEdit(w.chunks,p,voxel(w,p)===null?'dirt':null)});
test('JW402-B worker captures canonical region and halo only; exact result transfers lease into the real regional cache',()=>{
 const owner=new RenderingResources(),h=create(),prefetch=new FrontierRegionPrefetch(owner,h.make),cache=new FrontierRegions(owner,prefetch),w=createPhysicalWorld(17),origin=w.entities.p1.position,c={...origin,x:Math.floor(origin.x/8)*8,z:Math.floor(origin.z/8)*8};
 cache.withPackedMesh(w,c,24,()=>{});
 const next={...c,x:c.x+8};
 try{
  cache.prepareNext(w,next);assert.equal(prefetch.report().pending,false);
  for(let i=0;i<4;i++){cache.prepareNext(w,next);assert.equal(prefetch.report().pending,true);respond(h.worker);}
  assert.equal(prefetch.report().ready,4);cache.prepareNext(w,next);assert.equal(prefetch.report().pending,false);
  cache.withPackedMesh(w,next,24,p=>assert.deepEqual(p.indices,indexFrontierMesh(frontierTerrain(w,next,24)).indices));
  assert.ok(prefetch.report().hits>=1);
  assert.equal(prefetch.report().pending,false);
 }finally{cache.dispose();}
 assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);assert.equal(h.worker.terminated,true);
});
test('JW402-B halo edits invalidate completed results; distant edits retain equality',()=>{
 const owner=new RenderingResources(),h=create(),p=new FrontierRegionPrefetch(owner,h.make),w=createPhysicalWorld(17),bounds=b(0,0,w.entities.p1.position.y);
 p.prepare(w,[bounds]);respond(h.worker);
 const outside=edited(w,{x:100,y:1,z:100});
 const result=p.take(outside,bounds);assert.ok(result);assert.deepEqual(result.region,frontierTerrainRegion(outside,bounds.min,bounds.max));result.lease.release();
 p.prepare(w,[bounds]);respond(h.worker);
 const inside=edited(w,{x:-1,y:1,z:0});assert.equal(p.take(inside,bounds),undefined);assert.equal(p.report().rejected,1);
 p.dispose();assert.equal(owner.report().bytes,0);
});
test('JW402-B superseded in-flight worker is terminated; late messages cannot publish, failed validation releases all storage',()=>{
 const owner=new RenderingResources(),h=create(),p=new FrontierRegionPrefetch(owner,h.make),w=createPhysicalWorld(17),first=b(),second=b(16);
 p.prepare(w,[first]);const old=h.worker,late=old.onmessage;assert.equal(owner.report().bytes,REGION_JOB_BYTES);
 p.prepare(w,[second]);assert.equal(old.terminated,true);assert.equal(p.report().cancelled,1);
 late({data:{id:old.jobs[0].id,capacity:true}});assert.equal(p.report().pending,true);
 h.worker.onmessage({data:{id:999,capacity:true}});assert.match(p.report().failure,/Invalid/);assert.equal(owner.report().bytes,0);assert.equal(h.worker.terminated,true);
 p.prepare(w,[first]);assert.equal(p.report().pending,false);p.dispose();
});
test('JW402-B budget, dense snapshot, capacity, timeout, trim and shutdown preserve exact synchronous fallback',async()=>{
 const w=createPhysicalWorld(17),bounds=b(),h=create(),owner=new RenderingResources(REGION_JOB_BYTES-1),p=new FrontierRegionPrefetch(owner,h.make);
 p.prepare(w,[bounds]);assert.equal(h.endpoints.length,0);assert.equal(p.report().captures,0);assert.equal(p.report().pending,false);p.dispose();
 const full=new RenderingResources(),j=create(),q=new FrontierRegionPrefetch(full,j.make,10);
 q.prepare(w,[bounds]);j.worker.onmessage({data:{id:j.worker.jobs[0].id,capacity:true}});assert.equal(q.report().rejected,1);assert.equal(full.report().bytes,0);
 q.prepare(w,[bounds]);assert.equal(q.report().pending,false);q.prepare(w,[b(16)]);await new Promise(r=>setTimeout(r,30));assert.match(q.report().failure,/deadline/);assert.equal(full.report().bytes,0);q.dispose();
 const h2=create(),r=new FrontierRegionPrefetch(full,h2.make);r.prepare(w,[bounds]);respond(h2.worker);assert.ok(full.report().bytes>0);r.trim();assert.equal(full.report().bytes,0);r.dispose();
 const dense={...w,chunks:{...w.chunks,'0,0,0':Object.fromEntries(Array.from({length:1025},(_,i)=>[i,'dirt']))}};
 assert.equal(captureRegionTerrain(dense,bounds),undefined);
});
test('JW402-B malformed backing, row order and normals rejected; predictive centers bounded',()=>{
 const w=createPhysicalWorld(17),bounds=b(),region=frontierTerrainRegion(w,bounds.min,bounds.max);
 assert.equal(validRegionResult({id:1,region},1,bounds),region.mesh.positions.length/3<=REGION_JOB_VERTICES);
 const malformed={...region,rows:new Uint32Array(region.rows.length)};malformed.rows[0]=9;
 assert.equal(validRegionResult({id:1,region:malformed},1,bounds),false);
 assert.deepEqual(predictedRegionCenter({x:0,y:2,z:0},9,-2),{x:8,y:2,z:0});
 assert.deepEqual(predictedRegionCenter({x:0,y:2,z:0},-2,-9),{x:0,y:2,z:-8});
 assert.equal(predictedRegionCenter({x:0,y:2,z:0},0,0),undefined);
 assert.equal(predictedRegionCenter({x:99968,y:2,z:0},3,0),undefined);
});

test('JW402-B actual worker thread runs the browser module entry and transfers exact canonical geometry',async()=>{
 const {Worker}=await import('node:worker_threads');
 const moduleUrl=new URL('../.typed-build/game/frontier-region-worker.js',import.meta.url).href;
 const source=`import {parentPort} from 'node:worker_threads';
 globalThis.self={onmessage:null,postMessage:(message,transfer)=>parentPort.postMessage(message,transfer)};
 await import(${JSON.stringify(moduleUrl)});
 parentPort.on('message',data=>globalThis.self.onmessage({data}));`;
 let terminated=false;
 const createWorker=()=>{
  const thread=new Worker(new URL('data:text/javascript,'+encodeURIComponent(source)));
  const adapter={onmessage:null,onerror:null,onmessageerror:null,postMessage:job=>thread.postMessage(job),terminate(){terminated=true;void thread.terminate();}};
  thread.on('message',data=>adapter.onmessage?.({data}));
  thread.on('error',error=>adapter.onerror?.({message:error.message,preventDefault(){}}));
  thread.on('messageerror',error=>adapter.onmessageerror?.(error));
  return adapter;
 };
 const owner=new RenderingResources(),p=new FrontierRegionPrefetch(owner,createWorker,5000),w=createPhysicalWorld(17),bounds=b(0,0,w.entities.p1.position.y);
 try{
  p.prepare(w,[bounds]);
  const deadline=Date.now()+4500;
  while(p.report().pending&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(p.report().failure,null);assert.equal(p.report().completed,1);
  const result=p.take(w,bounds);assert.ok(result);
  try{assert.deepEqual(result.region,frontierTerrainRegion(w,bounds.min,bounds.max));}
  finally{result.lease.release();}
 }finally{p.dispose();}
 assert.equal(terminated,true);assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
});

test('JW431 surface worker result cannot masquerade as voxel or publish malformed source identities',async()=>{
 const {valleySurfaceRegion}=await import('../.typed-build/game/valley-surface-nets.js');
 const {SURFACE_JOB_BYTES,regionBytes}=await import('../.typed-build/game/frontier-region-job.js');
 const w=createPhysicalWorld(17),bounds=b(0,0,w.entities.p1.position.y);
 const region=valleySurfaceRegion(w,bounds.min,bounds.max),r={id:1,geometry:'surface',region};
 assert.equal(validRegionResult(r,1,bounds,'surface'),true);
 assert.equal(validRegionResult(r,1,bounds),false);
 assert.equal(validRegionResult({id:1,region},1,bounds,'surface'),false);
 for(const mutate of [
  a=>{a.sources[3]=6;},
  a=>{a.sources[0]=10000;},
  a=>{a.sources=new Int32Array(a.sources.length-1);},
  a=>{a.mesh.normals[0]=NaN;},
  a=>{a.mesh.positions[0]=Infinity;}
 ]){
  const changed=structuredClone(region);mutate(changed);
  assert.equal(validRegionResult({id:1,geometry:'surface',region:changed},1,bounds,'surface'),false);
 }
 const owner=new RenderingResources(),h=create(),p=new FrontierRegionPrefetch(owner,h.make,2000,'surface');
 assert.throws(()=>new FrontierRegions(owner,p),/matching worker geometry/);
 p.prepare(w,[bounds]);assert.equal(owner.report().bytes,SURFACE_JOB_BYTES);
 assert.equal(h.worker.jobs[0].geometry,'surface');
 h.worker.onmessage({data:r});assert.equal(owner.report().bytes,regionBytes(region));
 const result=p.take(w,bounds);assert.ok(result);assert.deepEqual(result.region,region);
 result.lease.release();p.prepare(w,[bounds]);h.worker.onmessage({data:{id:2,capacity:true}});
 assert.match(p.report().failure,/Invalid/);p.dispose();assert.equal(owner.report().bytes,0);
});
test('JW431 actual module worker transfers faceted geometry and source map with immutable halo invalidation',async()=>{
 const {Worker}=await import('node:worker_threads');
 const {valleySurfaceRegion}=await import('../.typed-build/game/valley-surface-nets.js');
 const moduleUrl=new URL('../.typed-build/game/frontier-region-worker.js',import.meta.url).href;
 const source=`import {parentPort} from 'node:worker_threads';
 globalThis.self={onmessage:null,postMessage:(message,transfer)=>parentPort.postMessage(message,transfer)};
 await import(${JSON.stringify(moduleUrl)});parentPort.on('message',data=>globalThis.self.onmessage({data}));`;
 let terminated=false;
 const createWorker=()=>{
  const thread=new Worker(new URL('data:text/javascript,'+encodeURIComponent(source)));
  const adapter={onmessage:null,onerror:null,onmessageerror:null,postMessage:job=>thread.postMessage(job),terminate(){terminated=true;void thread.terminate();}};
  thread.on('message',data=>adapter.onmessage?.({data}));
  thread.on('error',error=>adapter.onerror?.({message:error.message,preventDefault(){}}));
  thread.on('messageerror',error=>adapter.onmessageerror?.(error));return adapter;
 };
 const owner=new RenderingResources(),p=new FrontierRegionPrefetch(owner,createWorker,5000,'surface'),w=createPhysicalWorld(17),bounds=b(0,0,w.entities.p1.position.y);
 async function ready(){p.prepare(w,[bounds]);const deadline=Date.now()+4500;while(p.report().pending&&Date.now()<deadline)await new Promise(r=>setTimeout(r,10));assert.equal(p.report().failure,null);}
 try{
  await ready();const result=p.take(w,bounds);assert.ok(result);
  try{assert.deepEqual(result.region,valleySurfaceRegion(w,bounds.min,bounds.max));}finally{result.lease.release();}
  await ready();const changed=edited(w,{x:-1,y:w.entities.p1.position.y-1,z:0});
  assert.equal(p.take(changed,bounds),undefined);assert.equal(p.report().rejected,1);
 }finally{p.dispose();}
 assert.equal(terminated,true);assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
});
