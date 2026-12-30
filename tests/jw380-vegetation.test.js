import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {vegetationAt,rasterVegetation,VEGETATION_PIXEL_LIMIT} from '../.typed-build/game/vegetation.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {camera} from '../.typed-build/packages/presentation/camera.js';

test('JW380 original vegetation is deterministic, varied and leaves the spawn clearing free of trees',()=>{
 const sample=seed=>Array.from({length:441},(_,i)=>vegetationAt(seed,i%21-10,Math.floor(i/21)-10));
 const a=sample(17);assert.deepEqual(sample(17),a);assert.notDeepEqual(sample(18),a);
 assert.ok(a.some(p=>p?.kind==='pine'));assert.ok(a.some(p=>p?.kind==='birch'));assert.ok(a.some(p=>p?.kind==='grass'));
 for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)assert.ok([undefined,'grass'].includes(vegetationAt(17,x,z)?.kind));
});
test('JW380 first-person foreground renders in every initial direction while preserving authoritative picks and world',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position,before=JSON.stringify(w);
 const width=176,height=300,W=390,H=664;
 for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  const l=camera(w,p,yaw,.04,W,H),rgba=new Uint8ClampedArray(width*height*4),depths=new Float32Array(width*height);
  l.rasterize(width,height,rgba,depths);
  const original=rgba.slice(),rawDepth=depths.slice(),pick=l.cast(W/2,H*.8);
  const report=rasterVegetation(w,p,l,rgba,depths,width,height,W,H);
  assert.ok(report.visible>=3,JSON.stringify(report));assert.ok(report.pixels>500);
  assert.ok(report.visited<=VEGETATION_PIXEL_LIMIT);
  assert.notDeepEqual(rgba,original);
  for(let i=0;i<depths.length;i++)assert.ok(depths[i]<=rawDepth[i]);
  assert.deepEqual(l.cast(W/2,H*.8),pick);
  const copy=original.slice(),other=rawDepth.slice();
  assert.deepEqual(rasterVegetation(w,p,l,copy,other,width,height,W,H),report);
  assert.deepEqual(copy,rgba);assert.deepEqual(other,depths);
 }
 assert.equal(JSON.stringify(w),before);
});
test('JW380 intervening terrain depth blocks all decorative pixels and bounded work remains independent of visibility',()=>{
 const w=createPhysicalWorld(17),p=w.entities.p1.position,width=176,height=300,W=390,H=664,l=camera(w,p,0,.04,W,H);
 const rgba=new Uint8ClampedArray(width*height*4).fill(117),depths=new Float32Array(width*height).fill(.01),before=rgba.slice(),original=depths.slice();
 const report=rasterVegetation(w,p,l,rgba,depths,width,height,W,H);
 assert.equal(report.visible,0);assert.equal(report.pixels,0);assert.ok(report.visited>0&&report.visited<=VEGETATION_PIXEL_LIMIT);
 assert.deepEqual(rgba,before);assert.deepEqual(depths,original);
});
test('JW380 build identity is visible in the game menu and agrees with build provenance',()=>{
 const html=readFileSync('.typed-build/index.html','utf8'),meta=JSON.parse(readFileSync('.typed-build/gpu-certification-build.json','utf8'));
 assert.ok(html.includes('Living Valley · JW384 · '+(meta.declaredCommit?.slice(0,8)??'local build')));
});
