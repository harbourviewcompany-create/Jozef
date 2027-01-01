import test from 'node:test';
import assert from 'node:assert/strict';
import {PresentationSnapshots} from '../.typed-build/packages/runtime/presentation.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {classicView,projectionRevision,terrainView} from '../.typed-build/packages/presentation/projection.js';
import {terrainDependencies,voxel} from '../.typed-build/packages/world-kernel/index.js';
import {RenderingSurface,MAX_SURFACE_PIXELS} from '../.typed-build/game/render-surface.js';

test('presentation copies detach terrain, preserve regional tokens, and invalidate only changed chunks',()=>{
 const source=createPhysicalWorld(17),copies=new PresentationSnapshots();
 const chunks={'0,0,0':{0:null},'1,0,0':{0:'stone'}};
 const state={...source,chunks};
 const a=copies.copy(state),b=copies.copy({...state,clock:state.clock+1});
 assert.notEqual(a.chunks,chunks);assert.notEqual(a.chunks['0,0,0'],chunks['0,0,0']);
 assert.equal(a.chunks,b.chunks);assert.notEqual(a.entities,b.entities);
 assert.throws(()=>{a.chunks['0,0,0'][0]='dirt';},TypeError);
 assert.throws(()=>{a.chunks['2,0,0']={};},TypeError);
 const c=copies.copy({...state,chunks:{...chunks,'0,0,0':{0:'dirt'}}});
 assert.notEqual(c.chunks['0,0,0'],a.chunks['0,0,0']);
 assert.equal(c.chunks['1,0,0'],a.chunks['1,0,0']);
 assert.equal(chunks['0,0,0'][0],null);
});
test('legacy presentation copies retain frozen detached flat edits',()=>{
 const {chunks,...fields}=createPhysicalWorld(17);
 const edits={'0,0,0':null};
 const source={...fields,version:1,edits};
 const copies=new PresentationSnapshots(),a=copies.copy(source),b=copies.copy({...source,clock:1});
 assert.equal(a.edits,b.edits);assert.notEqual(a.edits,edits);
 assert.throws(()=>{a.edits['0,0,0']='dirt';},TypeError);
 assert.equal(edits['0,0,0'],null);
});
test('actual accepted edit invalidates geometry once, then unchanged ticks reuse it',()=>{
 const rt=new Runtime(createPhysicalWorld(17));rt.start();
 const a=rt.presentationSnapshot(),p=a.entities.p1.position,target={...p,y:p.y-1};
 const original=voxel(a,target);assert.notEqual(original,null);
 classicView(a,'p1');const first=projectionRevision('classic');
 rt.dispatch({id:'geometry-edit',actor:'p1',revision:rt.revision,type:'mine',position:target});
 const b=rt.presentationSnapshot();assert.equal(voxel(b,target),null);
 classicView(b,'p1');const edited=projectionRevision('classic');assert.ok(edited>first);
 const min={x:p.x-15,y:p.y-15,z:p.z-15},max={x:p.x+15,y:p.y+15,z:p.z+15};
 const tokens=terrainDependencies(b,min,max);
 // Obtain a new presentation snapshot of the same authoritative state.
 const c=rt.presentationSnapshot();assert.deepEqual(c,rt.snapshot());
 assert.ok(terrainDependencies(c,min,max).every((v,i)=>v===tokens[i]));
 classicView(c,'p1');assert.equal(projectionRevision('classic'),edited);
 // Idle ticks can physically move an actor after mining. That must invalidate
 // camera geometry; the terrain dependency identities themselves must stay stable.
 rt.advance(100);
 const d=rt.presentationSnapshot();
 assert.ok(terrainDependencies(d,min,max).every((v,i)=>v===tokens[i]));
 assert.notEqual(d.clock,b.clock);
 terrainView(d,'p1');assert.ok(projectionRevision('valley')>0);
 const ordinary=rt.snapshot();ordinary.chunks['0,0,0']={};
 assert.notDeepEqual(ordinary,rt.snapshot());
});
function fixture(){
 const calls={creates:0,clears:0,composites:0};
 const target={canvas:{width:390,height:844},drawImage(){calls.composites++;}};
 let layer;
 const surface=new RenderingSurface(()=>{
  calls.creates++;
  layer={width:300,height:150,getContext(){return {save(){},restore(){},setTransform(){},clearRect(){calls.clears++;}};}};
  return layer;
 });
 return {calls,target,surface,get layer(){return layer;}};
}
test('bounded surface rebuilds only on dependency changes and resize; disposal releases backing',()=>{
 const {calls,target,surface}=fixture();
 let builds=0;const paint=()=>builds++;
 surface.paint(target,['classic',1],paint);surface.paint(target,['classic',1],paint);
 assert.equal(builds,1);assert.equal(calls.composites,2);
 surface.paint(target,['classic',2],paint);
 target.canvas.width=844;target.canvas.height=390;surface.paint(target,['classic',2],paint);
 assert.equal(builds,3);assert.equal(calls.creates,1);
 assert.equal(surface.report().bytes,844*390*4);
 surface.dispose();surface.dispose();assert.equal(surface.report().bytes,0);
 assert.throws(()=>surface.paint(target,['classic',2],paint),/disposed/);
});
test('failed reconstruction never composites and retries; oversized surface is rejected before allocation',()=>{
 const {calls,target,surface}=fixture();
 assert.throws(()=>surface.paint(target,['a'],()=>{throw Error('injected');}),/injected/);
 assert.equal(calls.composites,0);assert.equal(surface.report().rebuilds,0);
 surface.paint(target,['a'],()=>{});assert.equal(calls.composites,1);
 target.canvas.width=MAX_SURFACE_PIXELS+1;target.canvas.height=1;
 assert.throws(()=>surface.paint(target,['b'],()=>{}),/budget exceeded/);
 assert.equal(calls.composites,1);assert.equal(calls.creates,1);
});


test('surface rejects nested paint and disposal during reconstruction, then recovers',()=>{
 const {calls,target,surface}=fixture();
 assert.throws(()=>surface.paint(target,['a'],()=>surface.paint(target,['b'],()=>{})),/Reentrant surface paint/);
 assert.equal(calls.composites,0);
 assert.throws(()=>surface.paint(target,['a'],()=>surface.dispose()),/during paint/);
 assert.equal(surface.report().disposed,false);
 assert.equal(calls.composites,0);
 surface.paint(target,['a'],()=>{});
 assert.equal(calls.composites,1);
 surface.dispose();
 assert.equal(surface.report().bytes,0);
});

test('failed surface context acquisition releases attempted backing and permits retry',()=>{
 for(const failure of ['null','throw']){
  const layers=[];
  const surface=new RenderingSurface(()=>{
   const layer={width:300,height:150,getContext(){
    if(layers.length===1){if(failure==='throw')throw Error('interrupted context');return null;}
    return {save(){},restore(){},setTransform(){},clearRect(){}};
   }};
   layers.push(layer);return layer;
  });
  const target={canvas:{width:390,height:844},drawImage(){}};
  assert.throws(()=>surface.paint(target,[],()=>{}),/unavailable|interrupted/);
  assert.equal(layers[0].width*layers[0].height,0);
  assert.equal(surface.report().bytes,0);
  surface.paint(target,[],()=>{});
  assert.equal(surface.report().bytes,390*844*4);
  surface.dispose();assert.equal(layers[1].width*layers[1].height,0);
 }
});

test('renderer-local immutable projections retain exact geometry identity and release on disposal',async()=>{
 const {createProjectionCache}=await import('../.typed-build/packages/presentation/projection.js');const a=createProjectionCache(),b=createProjectionCache(),rt=new Runtime(createPhysicalWorld(17));rt.start();
 const w=rt.presentationSnapshot(),first=a.classic(w,'p1'),valley=a.terrain(w,'p1'),rev=a.revision('classic');
 assert.equal(a.classic(rt.presentationSnapshot(),'p1').geometry,first.geometry);assert.equal(a.terrain(rt.presentationSnapshot(),'p1').orderedBlocks,valley.orderedBlocks);
 assert.notEqual(b.classic(w,'p1').geometry,first.geometry);assert.equal(a.revision('classic'),rev);
 assert.throws(()=>{first.geometry.tiles[0][0]='stone';},TypeError);assert.throws(()=>{valley.blocks[0].x=1;},TypeError);
 const target={...w.entities.p1.position,y:w.entities.p1.position.y-1};rt.dispatch({id:'owned-projection',actor:'p1',revision:rt.revision,type:'mine',position:target});
 assert.notEqual(a.classic(rt.presentationSnapshot(),'p1').geometry,first.geometry);assert.ok(a.revision('classic')>rev);
 a.dispose();a.dispose();assert.throws(()=>a.classic(w,'p1'),/disposed/);assert.doesNotThrow(()=>b.terrain(w,'p1'));b.dispose();
});

test('JW520 presentation detaches large resource ledgers once and skips redundant general deep clone',()=>{
 const w=createPhysicalWorld(17,2),woodland={version:1,wood:{p1:2,p2:0},harvested:{'1,1,0':'p1','1,1,1':'p1'}},
  quarried={'1,1,0':'p1'},source={...w,woodland,quarried};
 const copies=new PresentationSnapshots(),seen=[];
 // Observe only the fields passed into the underlying general deep copy.
 const clone=globalThis.structuredClone;
 let a,b,c;
 try{
  globalThis.structuredClone=(value,...options)=>{seen.push(value);return clone(value,...options);};
  a=copies.copy(source);b=copies.copy({...source,clock:1});
  c=copies.copy({...source,quarried:{...quarried,'1,1,1':'p2'}});
 }finally{globalThis.structuredClone=clone;}
 assert.equal(seen.length,3);
 assert.ok(seen.every(v=>!('woodland' in v)&&!('quarried' in v)&&!('survival' in v)));
 assert.deepEqual(a,source);assert.equal(a.woodland,b.woodland);assert.equal(a.quarried,b.quarried);
 assert.notEqual(a.woodland,woodland);assert.notEqual(a.quarried,quarried);
 assert.equal(c.woodland,a.woodland);assert.notEqual(c.quarried,a.quarried);
 assert.throws(()=>{a.woodland.harvested['1,1,0']='p2';},TypeError);
 assert.throws(()=>{a.quarried['1,1,0']='p2';},TypeError);
 assert.equal(quarried['1,1,0'],'p1');
});
