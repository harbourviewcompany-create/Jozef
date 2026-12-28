import test from 'node:test';
import assert from 'node:assert/strict';
import {FRAME_LIMITS,frameBudgets,assessPerformance} from '../.typed-build/game/performance-budgets.js';
test('JW354 preview and production classify identical samples independently at exact boundaries',()=>{
 assert.deepEqual(FRAME_LIMITS,{preview:{frameP95:40,frameP99:83.3},production:{frameP95:33.4,frameP99:50}});
 const r=frameBudgets(40,83.3,120);
 for(const k of ['frameP95','frameP99']){
  assert.equal(r.preview[k].status,'pass');assert.equal(r.production[k].status,'fail');
  assert.equal(r.preview[k].observed,r.production[k].observed);assert.equal(r.preview[k].samples,r.production[k].samples);
 }
 assert.equal(frameBudgets(40.001,83.301,120).preview.frameP95.status,'fail');
 assert.equal(frameBudgets(40.001,83.301,120).preview.frameP99.status,'fail');
 assert.equal(frameBudgets(33.4,50,120).production.frameP95.status,'pass');
 assert.equal(frameBudgets(33.4,50,120).production.frameP99.status,'pass');
 assert.equal(frameBudgets(33.401,50.001,120).production.frameP95.status,'fail');
 assert.equal(frameBudgets(33.401,50.001,120).production.frameP99.status,'fail');
});
test('JW354 incomplete and invalid evidence never passes either tier',()=>{
 for(const n of [0,119,NaN,Infinity,-1,120.5])for(const b of Object.values(frameBudgets(16,20,n)))for(const v of Object.values(b))assert.equal(v.status,'insufficient-samples');
 for(const v of [null,NaN,Infinity,-1])assert.equal(assessPerformance(v,120,40).status,'insufficient-samples');
 assert.equal(assessPerformance(4.001,120,4).status,'fail');
});
