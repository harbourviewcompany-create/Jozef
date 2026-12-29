import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {constructionObstruction,plot,villagePosition,settle} from '../.typed-build/packages/world-kernel/settlement.js';
import {site,kilnObstruction} from '../.typed-build/packages/world-kernel/founding.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
const edit=(w,p,value)=>({...w,chunks:writeEdit(w.chunks,p,value)});
test('clear generated sites and explicit terrain edits determine construction readiness',()=>{
 const w=createPhysicalWorld(17),before=JSON.stringify(w);
 const home=plot(w.seed,'cottage'),field=plot(w.seed,'field');
 for(const plan of ['cottage','field','feast'])assert.equal(constructionObstruction(w,plan),undefined);
 for(const p of [home,field]){
  for(const [dy,value] of [[-1,null],[0,'stone'],[1,'dirt']]){
   const changed=edit(w,{...p,y:p.y+dy},value);
   assert.deepEqual(constructionObstruction(changed,'field'),p);
   assert.deepEqual(constructionObstruction(changed,'cottage'),p===home?home:undefined);
  }
 }
 assert.equal(JSON.stringify(w),before);
});
test('kiln preflight detects missing foundation and both obstructed spaces',()=>{
 const w=createPhysicalWorld(17),p=site(w.seed);
 assert.equal(kilnObstruction(w),undefined);
 assert.equal(kilnObstruction(edit(w,{...p,y:p.y-1},null)),'foundation');
 for(const dy of [0,1])assert.equal(kilnObstruction(edit(w,{...p,y:p.y+dy},'stone')),'clearance');
});
