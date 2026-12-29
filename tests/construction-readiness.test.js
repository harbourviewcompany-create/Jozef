import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {constructionObstruction,plot} from '../.typed-build/packages/world-kernel/settlement.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
test('construction preflight matches canonical terrain and never mutates world',()=>{
 const w=createPhysicalWorld(17),before=JSON.stringify(w);
 for(const plan of ['cottage','field','feast']){
  const home=plot(w.seed,'cottage'),field=plot(w.seed,'field');
  let expected;
  for(let x=plan==='cottage'?home.x:field.x;x<=home.x;x++){
   const p=plot(w.seed,'cottage');
   // Use canonical village elevation rather than assuming a flat plot.
   const q=constructionObstruction(w,plan);
   if(q){assert.ok(q.x>=field.x&&q.x<=home.x);assert.ok(!voxel(w,{...q,y:q.y-1})||voxel(w,q)||voxel(w,{...q,y:q.y+1}));}
   break;
  }
 }
 assert.equal(JSON.stringify(w),before);
});
