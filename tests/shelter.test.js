import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {voxel} from '../.typed-build/packages/world-kernel/index.js';
import {gateAction,readSite,campReport,shelterSite,shelterPlan,shelterStep} from '../.typed-build/game/shelter.js';
test('JW443 mixed shelter survives restore, keeps a walkable entrance and repairs a removed wall',()=>{
 const world=createPhysicalWorld(1,2),base=shelterSite(world,'p1');
 const parts=shelterPlan(base);
 assert.equal(new Set(parts.map(p=>JSON.stringify(p.position))).size,32);
 assert.equal(parts.filter(p=>p.kind==='Wall').length,14);
 assert.match(shelterStep(world,'p1',base,'dirt').label,/Gather/);
 let r=new Runtime({...world,players:{...world.players,p1:{dirt:40,stone:40}}});r.start();
 function act(input){const revision=r.snapshot().revision;r.dispatch({...input,revision,actor:'p1',id:'part'+revision});}
 let n=0;
 for(;n<32;n++){
  const material=n%2?'stone':'dirt',step=shelterStep(r.snapshot(),'p1',base,material);
  if(!step.position){assert.match(step.label,/complete/);break;}
  act({type:'build',position:step.position,material});
  if(n===10){r=new Runtime(restore(r.save()));r.start();}
 }
 const built=restore(r.save());
 assert.ok(n>=14);assert.equal(built.players.p1.dirt+built.players.p1.stone,80-n);
 for(const part of parts)assert.ok(voxel(built,part.position));
 for(const y of [1,2])assert.equal(voxel(built,{...base,y:base.y+y,z:base.z+1}),null);
 assert.match(campReport(built,base),/Camp ready.*Walls 14.*Roof 9/);
 const wall=parts[9].position;
 act({type:'mine',position:wall});
 assert.match(campReport(r.snapshot(),base),/in progress.*Walls 13/);
 assert.deepEqual(shelterStep(r.snapshot(),'p1',base,'stone').position,wall);
 act({type:'build',position:wall,material:'stone'});
 const close=gateAction(r.snapshot(),'p1',base,'stone');
 assert.match(close.label,/Close gate/);
 const stock=r.snapshot().players.p1.stone;
 act({type:'build',position:close.position,material:'stone'});
 r=new Runtime(restore(r.save()));r.start();
 assert.match(campReport(r.snapshot(),base),/Camp ready.*gate closed/);
 assert.equal(r.snapshot().players.p1.stone,stock-1);
 assert.throws(()=>act({type:'move',dx:0,dz:1}),/Blocked movement/);
 const open=gateAction(r.snapshot(),'p1',base,'mine');
 assert.deepEqual(open.position,close.position);
 act({type:'mine',position:open.position});
 assert.equal(r.snapshot().players.p1.stone,stock);
 assert.match(campReport(r.snapshot(),base),/gate open/);
 act({type:'move',dx:0,dz:1});
 assert.equal(gateAction(r.snapshot(),'p1',base,'stone').position,undefined);
 assert.equal(r.snapshot().entities.p1.position.z,base.z+1);
});
import {doorwayCut} from '../.typed-build/game/shelter.js';
test('JW443 seed 17 spawn requires an explicit doorway cut and never digs the floor',()=>{
 const w=createPhysicalWorld(17,2),base=shelterSite(w,'p1'),r=new Runtime(w);r.start();
 assert.match(shelterStep(w,'p1',base,'dirt').label,/doorway/);
 assert.equal(gateAction(w,'p1',base,'mine'),undefined);
 const position=doorwayCut(w,'p1',base);
 assert.deepEqual(position,{x:0,y:0,z:1});
 r.dispatch({type:'mine',actor:'p1',position,id:'entrance',revision:0});
 const next=restore(r.save());
 assert.equal(doorwayCut(next,'p1',base),undefined);
 assert.equal(next.players.p1.dirt,1);
 assert.ok(shelterStep(next,'p1',base,'dirt').position);
});

test('camp bookmarks retain only valid coordinates',()=>{
 const base={x:-7,y:0,z:44};
 assert.deepEqual(readSite(JSON.stringify({...base,complete:true})),base);
 for(const raw of [null,'null','{','{}',JSON.stringify({...base,x:100000}),JSON.stringify({...base,z:.2})])assert.equal(readSite(raw),undefined);
});

// Build the foundations using only the actual construction selector and
// canonical commands, then approach the camp from the south instead of
// standing in its center. The first historical wall is now out of reach.
function foundationCamp(){
 const w=createPhysicalWorld(1,2),base=shelterSite(w,'p1');
 const r=new Runtime({...w,players:{...w.players,p1:{dirt:40,stone:40}}});r.start();
 for(let i=0;i<9;i++){
  const step=shelterStep(r.snapshot(),'p1',base,'dirt');
  if(!step.label.startsWith('Build Foundation'))break;
  r.dispatch({type:'build',position:step.position,material:'dirt',id:'foundation'+i,actor:'p1',revision:r.revision});
 }
 return {base,world:r.snapshot()};
}
test('JW517 construction continues from the reachable side without skipping a wall course',()=>{
 const {base,world}=foundationCamp();
 const outside={...world,entities:{...world.entities,p1:{...world.entities.p1,position:{x:base.x,y:base.y,z:base.z+3}}}};
 const r=new Runtime(outside);r.start();
 const first={x:base.x-1,y:base.y+1,z:base.z+1},second={...first,x:base.x+1};
 const original=JSON.stringify(outside);
 assert.deepEqual(shelterStep(outside,'p1',base,'dirt').position,first);
 assert.equal(JSON.stringify(outside),original);
 const stock=r.snapshot().players.p1.dirt;
 for(const [i,position] of [first,second].entries()){
  assert.deepEqual(shelterStep(r.snapshot(),'p1',base,'dirt').position,position);
  r.dispatch({type:'build',position,material:'dirt',id:'side'+i,actor:'p1',revision:r.revision});
 }
 const restored=restore(r.save());
 assert.equal(restored.players.p1.dirt,stock-2);
 assert.equal(voxel(restored,first),'dirt');assert.equal(voxel(restored,second),'dirt');
 assert.match(shelterStep(restored,'p1',base,'dirt').label,/Wall.*Out of reach/);
 assert.equal(shelterStep(restored,'p1',base,'dirt').position,undefined);
 for(const {position} of shelterPlan(base).filter(p=>p.position.y>base.y+1))assert.equal(voxel(restored,position),null);
 // The occupied first reachable wall must not hide the other valid wall.
 const occupied={...outside,entities:{...outside.entities,p2:{...outside.entities.p2,position:first}}};
 assert.deepEqual(shelterStep(occupied,'p1',base,'dirt').position,second);
});

test('JW517 retains foundation support and closes the roof span only after surrounding parts',()=>{
 const {base,world}=foundationCamp();
 const r=new Runtime(world);r.start();
 const unsupported={...base,x:base.x-1,y:base.y-1,z:base.z-1};
 r.dispatch({type:'mine',position:unsupported,id:'remove-support',actor:'p1',revision:r.revision});
 assert.equal(shelterStep(r.snapshot(),'p1',base,'dirt').label,'Fill gaps below the foundation');
 r.dispatch({type:'build',position:unsupported,material:'dirt',id:'replace-support',actor:'p1',revision:r.revision});
 const roof=shelterPlan(base).filter(p=>p.kind==='Roof').map(p=>p.position),centre=roof.at(-1);
 for(let i=0;i<23;i++){
  const next=shelterStep(r.snapshot(),'p1',base,'dirt');
  assert.ok(next.position,next.label);
  if(i<22)assert.notDeepEqual(next.position,centre);
  else assert.deepEqual(next.position,centre);
  r.dispatch({type:'build',position:next.position,material:'dirt',id:'finish'+i,actor:'p1',revision:r.revision});
 }
 assert.match(shelterStep(r.snapshot(),'p1',base,'dirt').label,/complete/);
 assert.ok(roof.every(p=>voxel(r.snapshot(),p)));
});
