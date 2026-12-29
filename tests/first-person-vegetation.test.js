import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {camera} from '../.typed-build/packages/presentation/camera.js';
import {paintFirstPersonVegetation} from '../.typed-build/game/first-person-vegetation.js';
import {visitFrontierVegetation} from '../.typed-build/game/frontier-assets.js';
test('shared decoration layout is deterministic and bounded, with the tree clearing retained',()=>{
 const plan=(seed)=>{const hits=[];visitFrontierVegetation(seed,{x:0,y:0,z:0},{tree:(...args)=>hits.push(['tree',...args]),grass:(...args)=>hits.push(['grass',...args])});return hits;};
 const a=plan(17);assert.deepEqual(a,plan(17));assert.notDeepEqual(a,plan(18));assert.ok(a.length<=456);
 assert.equal(a.filter(x=>x[0]==='grass').length,320);
 assert.ok(a.filter(x=>x[0]==='tree').every(x=>Math.hypot(x[1],x[2])>=8));
});
test('first-person vegetation respects the terrain depth, has bounded work and cannot alter picks or the save',()=>{
 const w=createPhysicalWorld(17),before=JSON.stringify(w),p=w.entities.p1.position,center={x:Math.floor(p.x/8)*8,y:p.y,z:Math.floor(p.z/8)*8};
 const cols=120,rows=128;let total=0;
 for(let i=0;i<8;i++){
  const lens=camera(w,p,i*Math.PI/4,0,390,664),pixels=new Uint8ClampedArray(cols*rows*4),depths=new Float32Array(cols*rows);
  lens.rasterize(cols,rows,pixels,depths);const pick=lens.cast(195,350);
  const outcome=paintFirstPersonVegetation(w,p,center,lens.project,cols,rows,390,664,pixels,depths);
  total+=outcome.painted;assert.ok(outcome.tests<=cols*rows*2);assert.deepEqual(lens.cast(195,350),pick);
  const blocked=new Uint8ClampedArray(cols*rows*4),near=new Float32Array(cols*rows);
  assert.equal(paintFirstPersonVegetation(w,p,center,lens.project,cols,rows,390,664,blocked,near).painted,0);
  assert.ok(blocked.every(x=>x===0));
 }
 assert.ok(total>0,'seed 17 must contain visible vegetation during a full turn');assert.equal(JSON.stringify(w),before);
});
