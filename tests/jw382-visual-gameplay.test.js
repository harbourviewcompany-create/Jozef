import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {camera} from '../.typed-build/packages/presentation/camera.js';
import {createVegetationColumns,rasterVegetation} from '../.typed-build/game/vegetation.js';
import {terrainGesture} from '../.typed-build/game/held-tool.js';
const width=96,height=160,W=390,H=664;
function render(w,p,yaw,cache){
 const l=camera(w,p,yaw,.14,W,H),pixels=new Uint8ClampedArray(width*height*4),depths=new Float32Array(width*height);
 l.rasterize(width,height,pixels,depths);
 const report=rasterVegetation(w,p,l,pixels,depths,width,height,W,H,cache);
 return {pixels,depths,report,hit:l.cast(W/2,H/2)};
}
test('fractional walking and camera turns reuse column queries without changing any rendered pixels, depths or hits',()=>{
 const w=createPhysicalWorld(17),start=w.entities.p1.position,cache=createVegetationColumns();
 for(let i=0;i<16;i++){
  const p={...start,x:start.x+i/16};
  assert.deepEqual(render(w,p,i*.09,cache),render(w,p,i*.09));
 }
 const {hits,samples,capacity}=cache.report();
 assert.ok(hits>samples*8,{hits,samples});assert.ok(samples<=529);assert.equal(capacity,529);
 cache.dispose();assert.equal(cache.report().capacity,0);
 assert.throws(()=>render(w,start,0,cache),/disposed/);
});
test('terrain mutation, region change and generator identity invalidate cached foliage',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position,cache=createVegetationColumns(),r=new Runtime(w);r.start();
 render(w,p,0,cache);const first=cache.report().samples;
 r.dispatch({id:'dig',actor:'p1',revision:0,type:'mine',position:{x:-1,y:0,z:0}});
 const changed=r.snapshot();
 assert.deepEqual(render(changed,p,0,cache),render(changed,p,0));
 assert.ok(cache.report().samples>first);
 for(const [other,position] of [[changed,{...p,x:p.x-1}],[changed,{...p,y:p.y-1}],[{...changed,seed:18},p]]){
  const samples=cache.report().samples;
  assert.deepEqual(render(other,position,.2,cache),render(other,position,.2));
  assert.ok(cache.report().samples>samples);
 }
});
test('only verified terrain command outcomes produce a held-tool gesture',()=>{
 const w=createPhysicalWorld(17),r=new Runtime(w);r.start();
 const mine={id:'mine',actor:'p1',revision:0,type:'mine',position:{x:-1,y:0,z:0}};
 r.dispatch(mine);const mined=r.snapshot();
 assert.deepEqual(terrainGesture(w,mined,'p1',mine),{kind:'mine',material:'dirt'});
 assert.equal(terrainGesture(w,w,'p1',mine),undefined);
 assert.equal(terrainGesture(w,mined,'p2',mine),undefined);
 assert.equal(terrainGesture(w,mined,'p1',{...mine,type:'trade',offer:'sell'}),undefined);
 assert.equal(terrainGesture(w,mined,'p1',{...mine,position:{x:1000,y:1000,z:1000}}),undefined);
 const place={id:'place',actor:'p1',revision:1,type:'build',position:mine.position,material:'dirt'};
 r.dispatch(place);assert.deepEqual(terrainGesture(mined,r.snapshot(),'p1',place),{kind:'place',material:'dirt'});
 assert.equal(terrainGesture(w,r.snapshot(),'p1',place),undefined);
});
