import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {elevation,generatedElevation} from '../.typed-build/packages/world-kernel/geography.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {createFoundingWorld,upgradeSpatial,voxel,writeVoxelColumn,highestSolidY,supportsRootedVegetation,apply} from '../.typed-build/packages/world-kernel/index.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {clearFixed,UNIT} from '../.typed-build/packages/world-kernel/locomotion.js';
import {captureRegionTerrain} from '../.typed-build/game/frontier-region-job.js';
import {valleySurfaceRegion} from '../.typed-build/game/valley-surface-nets.js';
import {rollingValleyLaunch} from '../.typed-build/game/adventure-profile.js';

const p=(x,y,z)=>({x,y,z});
const digest=a=>createHash('sha256').update(JSON.stringify(a)).digest('hex');
test('JW440 versioned rolling geography is deterministic, preserves the entire authored road and changes nearby relief',()=>{
 for(const seed of [17,1,42,-73]){
  let changed=0;const old=[],rolling=[];
  for(let x=-48;x<=48;x++)for(let z=-48;z<=48;z++){
   const h=elevation(seed,x,z),r=generatedElevation(seed,x,z,2);
   assert.equal(generatedElevation(seed,x,z,1),h);
   if(Math.abs(z)<=2)assert.equal(r,h,'authored settlement corridor must remain unchanged');
   if(Math.abs(z)>31){
    assert.ok(Math.abs(r-generatedElevation(seed,x+1,z,2))<=1);
    assert.ok(Math.abs(r-generatedElevation(seed,x,z+1,2))<=1);
   }
   if(r!==h)changed++;old.push(h);rolling.push(r);
  }
  assert.ok(changed>7000);assert.notEqual(digest(old),digest(rolling));
  if(seed===17){
   assert.equal(digest(old),'ece2d127e6ab3ae621352c6727b5d2d3630be2675904e469794f654a52875c2e');
   assert.equal(digest(rolling),'3cf9f6d30151b68c03514c317644225955e8cad46d975e973d7bff3e32ccc1df');
  }
 }
 assert.equal(createPhysicalWorld(17).generator,1);
 assert.deepEqual(createPhysicalWorld(17,2).entities,createPhysicalWorld(17,1).entities);
 assert.throws(()=>createFoundingWorld(17,99),/generator/);
});
test('JW440 rolling geography is shared by scalar, column, vegetation, chunk worker, surface mesh and snapshot authority',()=>{
 const w=createFoundingWorld(17,2),s=upgradeSpatial(w);
 for(const [x,z] of [[0,0],[-17,24],[15,-17],[16,-16],[31,40],[-32,-40]]){
  const y=generatedElevation(17,x,z,2),pos=p(x,y,z),out=new Uint8Array(16);
  assert.equal(highestSolidY(s,x,z,y-8,y+7),y);
  assert.ok(supportsRootedVegetation(s,x,z,y));assert.equal(voxel(s,pos),'dirt');
  for(const world of [w,s]){
   writeVoxelColumn(world,x,z,y-8,y+7,out);
   for(let i=0;i<out.length;i++){const v=voxel(world,p(x,y-8+i,z));assert.equal(out[i],v===null?1:v==='dirt'?2:3);}
  }
  const mined=apply(s,{actor:'p1',id:'mine',type:'mine',position:pos,revision:s.revision});
  assert.equal(voxel(mined,pos),null);assert.ok(!supportsRootedVegetation(mined,x,z,y));
  const restored=apply(mined,{actor:'p1',id:'build',type:'build',material:'dirt',position:pos,revision:mined.revision});
  assert.ok(supportsRootedVegetation(restored,x,z,y));
  assert.equal(restore(JSON.stringify(restored)).generator,2);
 }
 const bounds={min:p(-16,-10,16),max:p(-1,10,31)},small=captureRegionTerrain(s,bounds);
 assert.equal(small.generator,2);
 const a=valleySurfaceRegion(s,bounds.min,bounds.max),b=valleySurfaceRegion(small,bounds.min,bounds.max);
 assert.deepEqual(a,b);assert.notDeepEqual(a,valleySurfaceRegion(upgradeSpatial(createFoundingWorld(17)),bounds.min,bounds.max));
});
test('JW440 actual fixed-point locomotion crosses rolling terrain in four directions and survives save/reload',()=>{
 for(const [x,z] of [[0,1024],[0,-1024],[724,724],[-724,-724]]){
  const r=new Runtime(createPhysicalWorld(17,2));r.start();
  for(let n=0;n<45;n++){
   r.dispatch({id:'drive'+n,actor:'p1',revision:r.revision,type:'drive',x,z,jump:false,step:true});
   for(let i=0;i<5;i++){assert.equal(r.advance(50),1);const w=r.snapshot();assert.ok(clearFixed(w,'p1',w.locomotion.p1.position));}
  }
  const w=r.snapshot(),pos=w.locomotion.p1.position;
  assert.ok(Math.hypot(pos.x-UNIT/2,pos.z-UNIT/2)>40*UNIT);
  const restored=restore(r.save());assert.equal(restored.generator,2);assert.deepEqual(restored.locomotion,w.locomotion);
 }
});
test('JW440 rolling geography requires an explicit solo surface launch',()=>{
 assert.ok(rollingValleyLaunch('?play=valley&terrain=surface&geography=rolling',false));
 for(const q of ['?play=valley','?play=valley&geography=rolling','?terrain=surface&geography=rolling','?play=valley&terrain=surface&geography=rolling&frontier=0'])assert.equal(rollingValleyLaunch(q,false),false);
 assert.equal(rollingValleyLaunch('?play=valley&terrain=surface&geography=rolling',true),false);
});
