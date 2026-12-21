import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {camera} from '../.typed-build/packages/presentation/camera.js';
import {classicView} from '../.typed-build/packages/presentation/projection.js';

test('west face pick, excavation and replacement agree with the Classic slice',()=>{
 const runtime=new Runtime(createPhysicalWorld(17));
 runtime.start();
 const pick=()=>{
  const w=runtime.snapshot();
  return camera(w,w.entities.p1.position,0,.28).cast(400,485);
 };
 const position=pick().position;
 assert.deepEqual(position,{x:-1,y:0,z:0});
 runtime.dispatch({type:'mine',actor:'p1',revision:0,id:'dig',position});
 assert.equal(classicView(runtime.snapshot(),'p1').tiles[8][11],null);
 assert.deepEqual(pick().adjacent,position);
 runtime.dispatch({type:'build',actor:'p1',revision:1,id:'fill',position,material:'dirt'});
 assert.equal(classicView(runtime.snapshot(),'p1').tiles[8][11],'dirt');
 assert.equal(runtime.snapshot().players.p1.dirt,0);
 assert.deepEqual(pick().position,position);
});
