import test from 'node:test';
import assert from 'node:assert/strict';
import {RenderingResources,RENDER_BYTES_LIMIT} from '../.typed-build/game/render-resources.js';
import {RenderingSurface} from '../.typed-build/game/render-surface.js';
import {createArtResources,FOLIAGE_BYTES} from '../.typed-build/game/art.js';
import {explorer} from '../.typed-build/game/explore.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {gait} from '../.typed-build/game/motion.js';
import {RAY_SAMPLE_BYTES} from '../.typed-build/packages/presentation/camera.js';

function brush(fields={}){return new Proxy(fields,{get:(value,key)=>key in value?value[key]:()=>{}});}
function surfaceFixture(resources){
 const layers=[];
 const surface=new RenderingSurface(()=>{
  const layer={width:300,height:150,getContext:()=>brush()};layers.push(layer);return layer;
 },resources);
 const target=brush({canvas:{width:10,height:10}});
 return {surface,target,layers};
}
test('aggregate admission rejects before allocation, failed growth preserves the accepted set',()=>{
 const owner=new RenderingResources(1000),a=owner.reserve(400,'a'),b=owner.reserve(500,'b');
 assert.throws(()=>owner.reserve(101,'too large'),/budget exceeded/);
 let called=false;
 assert.throws(()=>a.resize(501,()=>{called=true;}),/budget exceeded/);
 assert.equal(called,false);assert.equal(a.bytes,400);assert.equal(owner.report().bytes,900);
 assert.throws(()=>a.resize(500,()=>{throw Error('injected');}),/injected/);
 assert.equal(owner.report().bytes,900);assert.equal(a.bytes,400);
 a.resize(300,()=>{});assert.equal(owner.report().bytes,800);
 a.release();a.release();b.release();
 assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
 assert.ok(owner.report().peakBytes<=1000);
 assert.throws(()=>a.resize(1,()=>{}),/released/);
});
test('allocation validation and reentrant lease mutation cannot corrupt totals',()=>{
 for(const limit of [-1,1.2,Infinity,NaN])assert.throws(()=>new RenderingResources(limit),/Invalid/);
 const owner=new RenderingResources();assert.equal(owner.report().limit,RENDER_BYTES_LIMIT);
 for(const bytes of [-1,1.2,Infinity,NaN])assert.throws(()=>owner.reserve(bytes),/Invalid/);
 const a=owner.reserve(4);
 assert.throws(()=>a.resize(8,()=>a.release()),/during resize/);
 assert.equal(owner.report().bytes,4);
 assert.throws(()=>a.resize(8,()=>a.resize(12,()=>{})),/Reentrant/);
 assert.equal(owner.report().bytes,4);a.release();
});
test('independent surfaces obey one aggregate limit and rejected resize retains backing',()=>{
 const owner=new RenderingResources(1000),a=surfaceFixture(owner),b=surfaceFixture(owner),c=surfaceFixture(owner);
 a.surface.paint(a.target,[],()=>{});b.surface.paint(b.target,[],()=>{});
 assert.equal(owner.report().bytes,800);
 assert.throws(()=>c.surface.paint(c.target,[],()=>{}),/budget exceeded/);
 assert.equal(c.layers.length,0);
 a.target.canvas.width=20;
 assert.throws(()=>a.surface.paint(a.target,[],()=>{}),/budget exceeded/);
 assert.equal(a.layers[0].width,10);assert.equal(a.layers[0].height,10);
 assert.equal(a.surface.report().bytes,400);assert.equal(owner.report().bytes,800);
 b.surface.dispose();a.surface.paint(a.target,[],()=>{});
 assert.equal(owner.report().bytes,800);a.surface.dispose();c.surface.dispose();
 assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
});
test('surface acquisition failure rolls shared reservation back without taking a sibling',()=>{
 const owner=new RenderingResources(1000),sibling=owner.reserve(500);
 const surface=new RenderingSurface(()=>({width:0,height:0,getContext(){throw Error('lost');}}),owner);
 assert.throws(()=>surface.paint(brush({canvas:{width:10,height:10}}),[],()=>{}),/lost/);
 assert.equal(owner.report().bytes,500);assert.equal(owner.report().allocations,1);
 surface.dispose();sibling.release();assert.equal(owner.report().bytes,0);
});
test('foliage participates in shared admission and releases on failed reconstruction',()=>{
 const owner=new RenderingResources(FOLIAGE_BYTES),blocked=owner.reserve(1);
 let created=0;
 const art=createArtResources(()=>{created++;return {width:0,height:0,getContext:()=>brush()};},owner);
 assert.throws(()=>art.ridge(brush(),0),/budget exceeded/);assert.equal(created,0);
 blocked.release();art.ridge(brush(),0);assert.equal(owner.report().bytes,FOLIAGE_BYTES);
 art.dispose();assert.equal(owner.report().bytes,0);
 const bad=createArtResources(()=>({width:0,height:0,getContext:()=>null}),owner);
 assert.throws(()=>bad.ridge(brush(),0),/unavailable/);
 assert.equal(owner.report().bytes,0);bad.dispose();
});
test('first-person typed buffers and canvas reserve together before construction and release on exit',()=>{
 const previous=globalThis.document;
 let images=0;
 globalThis.document={createElement:()=>({width:300,height:150,getContext:()=>brush({createImageData:(width,height)=>{images++;return {data:new Uint8ClampedArray(width*height*4)};}})})};
 try{
  const owner=new RenderingResources(2_000_000),world=createPhysicalWorld(17);
  const position=world.entities.p1.position,pose=gait().sample(position,0,true);
  const target=brush({canvas:{width:300,height:200}}),eye=explorer(owner);
  eye.render(target,world,'p1',0,.1,position,undefined,0,pose,true,pose);
  assert.equal(owner.report().bytes,eye.resourceUsage().bytes);
  assert.equal(owner.report().bytes,300*200*12+RAY_SAMPLE_BYTES);assert.equal(images,1);
  const occupied=owner.reserve(1_000_000),before=owner.report().bytes;
  target.canvas.width=300;target.canvas.height=300;
  assert.throws(()=>eye.render(target,world,'p1',0,.1,position,undefined,0,pose,true,pose),/budget exceeded/);
  assert.equal(images,1);assert.equal(owner.report().bytes,before);
  assert.equal(eye.pick(150,180),undefined);
  // Recovery can also return to the prior orientation while admission is blocked.
  target.canvas.height=200;
  eye.render(target,world,'p1',0,.1,position,undefined,0,pose,true,pose);
  assert.equal(images,1);assert.ok(eye.pick(150,180));
  target.canvas.height=300;
  assert.throws(()=>eye.render(target,world,'p1',0,.1,position,undefined,0,pose,true,pose),/budget exceeded/);
  assert.equal(eye.pick(150,180),undefined);
  occupied.release();
  // Retrying the identical logical viewport must not retain old raster dimensions.
  eye.render(target,world,'p1',0,.1,position,undefined,0,pose,true,pose);
  assert.equal(images,2);assert.equal(owner.report().bytes,300*300*12+RAY_SAMPLE_BYTES);
  assert.equal(eye.resourceUsage().rayPool.allocations,1);
  eye.dispose();eye.dispose();assert.equal(owner.report().bytes,0);assert.equal(owner.report().allocations,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('damaged surface resize releases backing and the retry rebuilds identical dependencies',()=>{
 const owner=new RenderingResources(2000);let fail=false,creates=0,builds=0;
 const surface=new RenderingSurface(()=>{
  creates++;let width=0;
  return {get width(){return width;},set width(value){if(value===20&&fail){fail=false;throw Error('allocation fault');}width=value;},height:0,getContext:()=>brush()};
 },owner);
 const target=brush({canvas:{width:10,height:10}});
 surface.paint(target,['unchanged'],()=>builds++);fail=true;target.canvas.width=20;
 assert.throws(()=>surface.paint(target,['unchanged'],()=>builds++),/allocation fault/);
 assert.equal(owner.report().bytes,0);assert.equal(surface.report().bytes,0);
 surface.paint(target,['unchanged'],()=>builds++);
 assert.equal(builds,2);assert.equal(creates,2);assert.equal(owner.report().bytes,800);
 surface.dispose();assert.equal(owner.report().bytes,0);
});
test('failed first-person buffer construction releases reservations and remains retryable',()=>{
 const previous=globalThis.document;let fail=true;
 globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>brush({createImageData:(width,height)=>{
  if(fail)throw Error('image allocation failed');return {data:new Uint8ClampedArray(width*height*4)};
 }})})};
 try{
  const owner=new RenderingResources(2_000_000),eye=explorer(owner),world=createPhysicalWorld(17);
  const position=world.entities.p1.position,pose=gait().sample(position,0,true),target=brush({canvas:{width:300,height:200}});
  const draw=()=>eye.render(target,world,'p1',0,.1,position,undefined,0,pose,true,pose);
  assert.throws(draw,/image allocation failed/);assert.equal(owner.report().bytes,0);
  assert.equal(eye.resourceUsage().bytes,0);fail=false;draw();
  assert.equal(owner.report().bytes,300*200*12+RAY_SAMPLE_BYTES);eye.dispose();assert.equal(owner.report().bytes,0);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
