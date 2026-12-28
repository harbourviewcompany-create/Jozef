import test from 'node:test';
import assert from 'node:assert/strict';
import {RasterWorkerClient} from '../.typed-build/game/raster-worker-client.js';
import {captureRasterTerrain,MAX_RASTER_EDITS,validRasterResult} from '../.typed-build/game/raster-job.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
import {RAY_SAMPLE_BYTES} from '../.typed-build/packages/presentation/camera.js';
const world=createPhysicalWorld(17),view={p:world.entities.p1.position,yaw:0,pitch:.1,width:390,height:664,columns:4,rows:6},bytes=4*6*8;
class FakeWorker{
 onmessage=null;onerror=null;onmessageerror=null;sent=[];terminated=0;
 postMessage(m){this.sent.push(m);}
 terminate(){this.terminated++;}
 reply(id,override={}){this.onmessage?.({data:{id,pixels:new Uint8ClampedArray(4*6*4),depths:new Float32Array(4*6),opaque:1,computeMs:2,...override}});}
}
test('bounded ray snapshot contains exact null/solid/legacy edits, excludes far chunks and nonterrain authority',()=>{
 let chunks=writeEdit(world.chunks,{x:-3,y:0,z:0},null);chunks=writeEdit(chunks,{x:2,y:2,z:3},'stone');chunks=writeEdit(chunks,{x:99990,y:7,z:99990},'stone');
 const edited={...world,chunks},snapshot=captureRasterTerrain(edited,view.p);
 assert.ok(snapshot);assert.equal(snapshot.version,2);assert.equal(Object.hasOwn(snapshot,'receipts'),false);assert.equal(Object.hasOwn(snapshot,'entities'),false);assert.ok(Object.keys(snapshot.chunks).length<Object.keys(chunks).length);
 for(let x=-12;x<=12;x++)for(let y=-12;y<=14;y++)for(let z=-12;z<=12;z++)assert.equal(voxel(snapshot,{x,y,z}),voxel(edited,{x,y,z}));
 assert.equal(captureRasterTerrain(edited,view.p,0),undefined);
 const legacy={version:1,seed:world.seed,edits:{'-3,0,0':null,'2,2,3':'stone','99990,7,99990':'stone'}};
 const old=captureRasterTerrain(legacy,view.p);assert.deepEqual(old.edits,{'-3,0,0':null,'2,2,3':'stone'});
 assert.throws(()=>captureRasterTerrain(legacy,view.p,MAX_RASTER_EDITS+1));
});
test('worker owns one bounded generation, validates and copies before release, denies reentrant submission',()=>{
 const owner=new RenderingResources(RAY_SAMPLE_BYTES+bytes),fake=new FakeWorker();let wakes=0;
 const c=new RasterWorkerClient(owner,()=>wakes++,()=>fake);
 const id=c.submit(world,view);assert.equal(id,1);assert.equal(owner.report().bytes,RAY_SAMPLE_BYTES+bytes);assert.equal(c.submit(world,view),undefined);assert.equal(fake.sent.length,1);
 fake.reply(id);assert.equal(wakes,1);assert.ok(c.report().ready);assert.equal(c.consume(id+1,()=>assert.fail()),false);
 assert.equal(c.consume(id,r=>{assert.equal(r.id,id);assert.equal(owner.report().bytes,RAY_SAMPLE_BYTES+bytes);assert.equal(c.submit(world,view),undefined);}),true);
 assert.equal(owner.report().bytes,RAY_SAMPLE_BYTES);assert.equal(c.submit(world,view),2);
 c.dispose();c.dispose();assert.equal(fake.terminated,1);assert.equal(owner.report().bytes,0);
});
test('cancel retires in-flight worker and fences late reply, malformed result terminates without leaking',()=>{
 const owner=new RenderingResources(),workers=[];let wakes=0;
 const c=new RasterWorkerClient(owner,()=>wakes++,()=>{const w=new FakeWorker();workers.push(w);return w;});
 const id=c.submit(world,view),old=workers[0].onmessage;c.cancel();assert.equal(owner.report().bytes,0);assert.equal(workers[0].terminated,1);
 const next=c.submit(world,view);assert.equal(next,id+1);old({data:{id}});assert.equal(wakes,0);assert.equal(c.report().pending,next);
 workers[1].reply(next,{opaque:999});assert.equal(wakes,1);assert.ok(c.report().failure);assert.equal(owner.report().bytes,0);assert.equal(c.submit(world,view),undefined);
});
test('timeout, transfer exception and insufficient resource admission release every owned byte',async()=>{
 const owner=new RenderingResources(),fake=new FakeWorker();
 const c=new RasterWorkerClient(owner,()=>{},()=>fake,10);c.submit(world,view);await new Promise(r=>setTimeout(r,40));assert.match(c.report().failure,/deadline/);assert.equal(owner.report().bytes,0);
 const other=new FakeWorker();other.postMessage=()=>{throw Error('transfer');};const d=new RasterWorkerClient(owner,()=>{},()=>other);assert.equal(d.submit(world,view),undefined);assert.match(d.report().failure,/submission/);assert.equal(owner.report().bytes,0);
 let factories=0;const small=new RenderingResources(RAY_SAMPLE_BYTES+bytes-1),e=new RasterWorkerClient(small,()=>{},()=>{factories++;return new FakeWorker();});assert.equal(e.submit(world,view),undefined);assert.equal(factories,0);assert.equal(small.report().bytes,0);
 assert.equal(validRasterResult({id:1,pixels:new Uint8ClampedArray(4),depths:new Float32Array(1),opaque:0,computeMs:0},1,view),false);
});

test('worker result rejects aliased, shared and oversized transfer backing',()=>{
 const size=view.columns*view.rows,valid={id:1,pixels:new Uint8ClampedArray(size*4),depths:new Float32Array(size),opaque:0,computeMs:0};
 assert.equal(validRasterResult(valid,1,view),true);
 assert.equal(validRasterResult({...valid,pixels:new Uint8ClampedArray(new ArrayBuffer(size*4+4),4,size*4)},1,view),false);
 assert.equal(validRasterResult({...valid,depths:new Float32Array(new ArrayBuffer(size*4+4),0,size)},1,view),false);
 assert.equal(validRasterResult({...valid,depths:new Float32Array(valid.pixels.buffer)},1,view),false);
 assert.equal(validRasterResult({...valid,pixels:new Uint8ClampedArray(new SharedArrayBuffer(size*4))},1,view),false);
});
