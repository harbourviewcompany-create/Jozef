import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
import {site,founding} from '../.typed-build/packages/world-kernel/founding.js';
import {settle,plot} from '../.typed-build/packages/world-kernel/settlement.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {placementReadiness} from '../.typed-build/packages/runtime/terrain-preflight.js';
const supply=w=>({...w,players:{...w.players,p1:{dirt:8,stone:5}}});
function check(w,position,material='stone',actor='p1'){
 const before=JSON.stringify(w),result=placementReadiness(w,actor,position,material);
 assert.equal(JSON.stringify(w),before);
 const r=new Runtime(w);r.start();const prior=r.save();
 const c={id:'preview-test',revision:w.revision,actor,type:'build',position,material};
 if(result.ready){
  const revision=r.dispatch(c);assert.equal(revision,w.revision+1);
  const next=r.snapshot();assert.equal(voxel(next,position),material);
  assert.equal(next.players[actor][material],w.players[actor][material]-1);
  const replay=r.save();r.dispatch(c);assert.equal(r.save(),replay);
 }else{
  assert.throws(()=>r.dispatch(c),error=>error.message===result.reason);
  assert.equal(r.save(),prior);
 }
 return result;
}
test('placement readiness matches live admission across reach, occupancy, stock and terrain',()=>{
 const w=supply(createPhysicalWorld(17)),p=w.entities.p1.position;
 const target={...p,y:p.y+2};
 assert.equal(voxel(w,target),null);
 assert.deepEqual(check(w,target),{ready:true});
 assert.deepEqual(check(w,p),{ready:false,reason:'Occupied position'});
 assert.deepEqual(check(w,{...p,y:p.y-1}),{ready:false,reason:'Invalid action'});
 assert.deepEqual(check(w,{...p,x:p.x+20}),{ready:false,reason:'Out of reach'});
 assert.deepEqual(check(w,target,'stone','p2'),{ready:false,reason:'Invalid action'});
});
test('placement readiness preserves protected beacon and settlement ground',()=>{
 let w=supply(createPhysicalWorld(17));
 const beacon=site(w.seed);
 w={...w,entities:{...w.entities,p1:{...w.entities.p1,position:beacon}}};
 w=founding(w,{id:'kiln',type:'found',actor:'p1',revision:w.revision});
 assert.deepEqual(check(w,beacon),{ready:false,reason:'The beacon stands here'});
 w=founding(w,{id:'light',type:'light',actor:'p1',revision:w.revision});
 w=settle(w,{id:'cottage',type:'settle',plan:'cottage',actor:'p1',revision:w.revision});
 assert.deepEqual(check(w,plot(w.seed,'cottage')),{ready:false,reason:'This ground supports the settlement'});
});
