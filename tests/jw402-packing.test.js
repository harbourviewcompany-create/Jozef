import test from 'node:test';
import assert from 'node:assert/strict';
import {FrontierRegions} from '../.typed-build/game/frontier-regions.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
import {indexFrontierMesh,indexFrontierSpans} from '../.typed-build/game/frontier-buffers.js';
import {frontierTerrain} from '../.typed-build/game/frontier-terrain.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
import {MobileFrameQuality} from '../.typed-build/game/mobile-frame-quality.js';
const edit=(w,p)=>({...w,chunks:writeEdit(w.chunks,p,voxel(w,p)===null?'dirt':null)});
test('JW402 packed regional rows preserve exact original vertex attributes, indices and culling bounds across edits and travel',()=>{
 const owner=new RenderingResources(),cache=new FrontierRegions(owner);
 let w=createPhysicalWorld(17),center=w.entities.p1.position;
 const check=()=>{
  const ref=indexFrontierMesh(frontierTerrain(w,center,24));
  cache.withPackedMesh(w,center,24,packed=>{
   assert.deepEqual(packed.vertices,ref.vertices);assert.deepEqual(packed.indices,ref.indices);assert.deepEqual(packed.ranges,ref.ranges);
   assert.ok(cache.report().packedBytes>=packed.vertices.buffer.byteLength+packed.indices.buffer.byteLength);
  });
  assert.equal(cache.report().packedBytes,0);
 };
 try{
  check();const baseline=cache.report();
  check();assert.equal(cache.report().rebuilds,baseline.rebuilds);
  w=edit(w,{x:0,y:center.y-1,z:0});check();
  assert.ok(cache.report().rebuilds>baseline.rebuilds&&cache.report().rebuilds<baseline.rebuilds+16);
  const prior=cache.report();w=edit(w,{x:80,y:3,z:80});check();assert.equal(cache.report().rebuilds,prior.rebuilds);
  for(const [x,z,y] of [[8,0,center.y],[-8,-8,center.y+1],[-32,-24,center.y-1]]){center={x,y,z};check();assert.ok(cache.report().regions<=16);}
  assert.equal(cache.report().packedBuilds,7);assert.ok(cache.report().avoidedAssemblyBytes>0);
 }finally{cache.dispose();}
 assert.equal(owner.report().bytes,0);
});
test('JW402 streamed packing retains global short vertex reuse across span boundaries and correct index width',()=>{
 // Three identical vertices in one triangle allow reuse across arbitrary
 // boundaries. Exercise the 65,536 unique-vertex threshold without welding.
 for(const unique of [65535,65538]){
  const count=unique,positions=new Float32Array(count*3),normals=new Float32Array(count*3),colors=new Float32Array(count*3);
  for(let i=0;i<count;i++)positions[i*3]=i;
  const mesh={positions,normals,colors};const whole=indexFrontierMesh(mesh);
  const spans=[];for(let start=0;start<positions.length;start+=9*63)spans.push({mesh,start,end:Math.min(start+9*63,positions.length)});
  const packed=indexFrontierSpans(spans,count,true);
  assert.deepEqual(packed.indices,whole.indices);assert.deepEqual(packed.vertices,whole.vertices);assert.deepEqual(packed.ranges,whole.ranges);
  assert.equal(packed.indices.BYTES_PER_ELEMENT,unique<=65536?2:4);
 }
 const mesh={positions:new Float32Array(18),normals:new Float32Array(18),colors:new Float32Array(18)};
 assert.deepEqual(indexFrontierSpans([{mesh,start:0,end:9},{mesh,start:9,end:18}],6,true).indices,new Uint16Array(6));
 assert.throws(()=>indexFrontierSpans([{mesh,start:3,end:18}],5),/Invalid/);
 assert.throws(()=>indexFrontierSpans([{mesh,start:0,end:9}],6),/length mismatch/);
});
test('JW402 rejects packing admission, releases interrupted scratch and retries exact regional content',()=>{
 const owner=new RenderingResources(),cache=new FrontierRegions(owner),w=createPhysicalWorld(17),c=w.entities.p1.position;
 cache.withPackedMesh(w,c,24,()=>{});
 const used=owner.report().bytes,held=owner.reserve(owner.limit-used-10000,'fault');
 assert.throws(()=>cache.withPackedMesh(w,c,24,()=>assert.fail('unadmitted output')),/budget exceeded/);held.release();
 assert.equal(cache.report().packedBytes,0);assert.equal(owner.report().bytes,used);
 assert.throws(()=>cache.withPackedMesh(w,c,24,()=>{throw Error('interrupted GPU upload');}),/interrupted/);
 assert.equal(owner.report().bytes,used);assert.equal(cache.report().packedBytes,0);
 cache.withPackedMesh(w,c,24,p=>assert.deepEqual(p.indices,indexFrontierMesh(frontierTerrain(w,c,24)).indices));
 cache.dispose();assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
});
test('JW402 adaptive backing uses bounded hysteresis; preserves fast default and restores quality only after sustained headroom',()=>{
 const q=new MobileFrameQuality();for(let i=0;i<24;i++)q.observe(16);assert.equal(q.pixels,720);
 for(let i=0;i<24;i++)q.observe(42);assert.equal(q.pixels,640);
 for(let i=0;i<24;i++)q.observe(40);assert.equal(q.pixels,560);
 for(let i=0;i<72;i++)q.observe(50);assert.equal(q.pixels,560);
 for(let i=0;i<179;i++)q.observe(16);assert.equal(q.pixels,560);
 q.observe(16);assert.equal(q.pixels,640);
 for(let i=0;i<100;i++)q.observe(16);q.resetSamples();for(let i=0;i<179;i++)q.observe(16);assert.equal(q.pixels,640);q.observe(16);assert.equal(q.pixels,720);
 assert.equal(q.report().transitions,4);
 assert.equal(q.observe(NaN),false);assert.equal(q.observe(-1),false);
});

test('JW410 reacts to sustained severe mobile frame pressure early without changing tiers or reacting to isolated spikes',()=>{
 const q=new MobileFrameQuality();
 for(let i=0;i<7;i++)q.observe(42);assert.equal(q.pixels,720);
 assert.equal(q.observe(42),true);assert.equal(q.pixels,640);
 for(let i=0;i<23;i++)q.observe(42);assert.equal(q.pixels,640);
 assert.equal(q.observe(42),true);assert.equal(q.pixels,560);
 const stable=new MobileFrameQuality();
 for(let i=0;i<72;i++)stable.observe(i%8===0?70:16);
 assert.equal(stable.pixels,720);
});

test('mobile pressure arriving after warm-up and recurring costly frames reduce backing size',()=>{
 const q=new MobileFrameQuality();
 for(let i=0;i<9;i++)q.observe(16);
 for(let i=0;i<5;i++)assert.equal(q.observe(45),false);
 assert.equal(q.observe(45),true);
 assert.equal(q.pixels,640);
 const intermittent=new MobileFrameQuality();
 for(let i=0;i<24;i++)intermittent.observe(i%6===0?44:16);
 assert.equal(intermittent.pixels,640);
});
test('Mobile voxel startup avoids backing changes under load and restores detail in stages',()=>{
 const q=new MobileFrameQuality(2);
 for(let i=0;i<100;i++)assert.equal(q.observe(43),false);
 assert.equal(q.pixels,560);
 for(const size of [640,720]){
  for(let i=0;i<179;i++)assert.equal(q.observe(17),false);
  assert.equal(q.observe(17),true);
  assert.equal(q.pixels,size);
 }
});

// Emergency resolution is an opt-in presentation response, not a gate waiver.
test('ordinary mobile voxel emergency tier requires recurring >40ms misses, remains bounded and recovers in stages',()=>{
 const q=new MobileFrameQuality(2,true),natural=new MobileFrameQuality(2);
 for(let i=0;i<72;i++){q.observe(40);natural.observe(45);}
 assert.equal(q.pixels,560);assert.equal(natural.pixels,560);
 for(let i=0;i<24;i++)q.observe(i%8===0?65:30);
 assert.equal(q.pixels,560);
 for(let i=0;i<24;i++)q.observe(i%6===0?45:38);
 assert.equal(q.pixels,480);assert.equal(q.report().transitions,1);
 for(let i=0;i<96;i++)assert.equal(q.observe(60),false);
 assert.equal(q.pixels,480);
 for(const expected of [560,640,720]){
  for(let i=0;i<179;i++)assert.equal(q.observe(16),false);
  assert.equal(q.observe(16),true);assert.equal(q.pixels,expected);
 }
});

test('four early budget misses trigger bounded reduction without waiting for 24 frames',()=>{
 const q=new MobileFrameQuality(2,true);
 for(const ms of [46,33,44,41])assert.equal(q.observe(ms),false);
 assert.equal(q.observe(42),true);
 assert.equal(q.pixels,480);
});
