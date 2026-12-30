import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,upgradeSpatial} from '../.typed-build/packages/world-kernel/index.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {event,replay} from '../.typed-build/packages/runtime/replay.js';
import {clearFixed,UNIT,visualPosition} from '../.typed-build/packages/world-kernel/locomotion.js';
import {playerCommand} from '../.typed-build/server/actions.js';

function flat(edits={},p1={x:0,y:1,z:0},p2={x:20,y:1,z:20}){
 const {entities,clock}=createPhysicalWorld(1);
 return {...upgradeSpatial({...createWorld(1),edits}),clock,entities:{p1:{...entities.p1,position:p1},p2:{...entities.p2,position:p2}}};
}
function running(w=flat()){const r=new Runtime(w);r.start();return r;}
let id=0;
function drive(r,x,z,jump=false,actor='p1'){
 const c={type:'drive',actor,id:'drive_'+(++id),revision:r.revision,x,z,jump};
 r.dispatch(c);return c;
}
function ticks(r,n){while(n>0){const count=Math.min(n,5);assert.equal(r.advance(count*50),count);n-=count;}}
const motion=(r,id='p1')=>r.snapshot().locomotion[id];

test('JW400 sub-block displacement occurs on actual simulation ticks, independent of command count',()=>{
 const r=running();
 drive(r,1024,0);
 const start=motion(r).position.x;
 ticks(r,1);assert.equal(motion(r).position.x-start,58);
 assert.deepEqual(r.actorPosition('p1'),{x:0,y:1,z:0});
 ticks(r,4);
 assert.equal(motion(r).velocity.x,230);
 assert.ok(motion(r).position.x-start>UNIT/2);
 assert.equal(r.revision,1);
 assert.ok(visualPosition(motion(r).position).x>0);
 ticks(r,25);assert.equal(motion(r).velocity.x,0);
 const stopped=motion(r).position.x;ticks(r,100);assert.equal(motion(r).position.x,stopped);
});
test('JW400 analog diagonals are bounded, partial pressure is slower, and reversals retain legal speed',()=>{
 const full=running(),partial=running();drive(full,724,724);drive(partial,362,362);
 ticks(full,5);ticks(partial,5);
 assert.ok(motion(full).position.x>motion(partial).position.x);
 assert.equal(motion(full).position.x,motion(full).position.z);
 drive(full,-724,724);for(let n=0;n<6;n++){ticks(full,1);const v=motion(full).velocity;assert.ok(v.x*v.x+v.z*v.z<=230*230);}
 assert.throws(()=>drive(full,1024,1024),/Invalid locomotion/);
 assert.throws(()=>drive(full,NaN,0),/Invalid locomotion/);
});
test('JW400 sweeps into a wall without penetration and slides along the free axis',()=>{
 const edits={};for(let z=-1;z<12;z++)for(let y=1;y<=3;y++)edits[`1,${y},${z}`]='stone';
 const r=running(flat(edits));
 for(let i=0;i<9;i++){drive(r,724,724);ticks(r,6);assert.ok(clearFixed(r.snapshot(),'p1',motion(r).position));}
 const p=motion(r).position;
 assert.equal(p.x,UNIT-307);
 assert.ok(p.z>5*UNIT);
 assert.equal(motion(r).velocity.x,0);
});
test('JW400 gravity, jump and ceiling collision are deterministic; no midair second jump',()=>{
 const r=running();drive(r,0,0,true);ticks(r,1);assert.ok(motion(r).position.y>UNIT);
 const initial=motion(r).velocity.y;drive(r,0,0,true);ticks(r,1);assert.ok(motion(r).velocity.y<initial);
 ticks(r,40);assert.equal(motion(r).position.y,UNIT);assert.equal(motion(r).velocity.y,0);
 const ceiling=running(flat({'0,3,0':'stone'}));drive(ceiling,0,0,true);ticks(ceiling,1);
 assert.equal(motion(ceiling).position.y,3*UNIT-1843);assert.equal(motion(ceiling).velocity.y,0);
 ticks(ceiling,20);assert.equal(motion(ceiling).position.y,UNIT);
});
test('JW400 simultaneous bodies and legacy player collisions preserve separation',()=>{
 const r=running(flat({},undefined,{x:1,y:1,z:0}));
 drive(r,1024,0);drive(r,-1024,0,false,'p2');ticks(r,6);
 const a=motion(r,'p1').position,b=motion(r,'p2').position;
 assert.ok(b.x-a.x>=614);
 assert.ok(clearFixed(r.snapshot(),'p1',a));assert.ok(clearFixed(r.snapshot(),'p2',b));
 const legacy=running(flat({},undefined,{x:1,y:1,z:0}));
 drive(legacy,1024,0);ticks(legacy,6);assert.equal(motion(legacy).position.x,UNIT-307);
});
test('JW400 exact ordered replay and snapshot validation preserve sub-block state',()=>{
 const base=running(),raw=base.save(),events=[];
 const push=(x,z,jump=false)=>{const c=drive(base,x,z,jump);events.push(event(base.tick,c));};
 push(724,724);ticks(base,5);push(-1024,0);ticks(base,3);push(0,0,true);ticks(base,15);events.push(event(base.tick,null));
 assert.equal(replay(raw,events),base.save());
 assert.equal(new Runtime(restore(base.save())).save(),base.save());
 const tampered=JSON.parse(base.save());tampered.locomotion.p1.position.x+=UNIT;
 assert.throws(()=>restore(JSON.stringify(tampered)),/Invalid locomotion body/);
 const invalid=JSON.parse(base.save());invalid.locomotion.p1.velocity.y=1000;
 assert.throws(()=>restore(JSON.stringify(invalid)),/Invalid locomotion body/);
 assert.throws(()=>playerCommand({type:'drive',x:1024,z:0,jump:false},'p1',1,0),/shared protocol/);
});
test('JW400 build protection accounts for the actual occupied adjacent voxel',()=>{
 const w=flat();w.players.p1.dirt=5;
 const r=running(w);drive(r,1024,0);ticks(r,3);
 assert.equal(r.actorPosition('p1').x,0);
 assert.throws(()=>r.dispatch({type:'build',actor:'p1',id:'build_here',revision:r.revision,position:{x:1,y:1,z:0},material:'dirt'}),/Occupied position/);
});
test('JW400 bounds, receipt idempotency, expiry, and legacy transition',()=>{
 const r=running(flat({}, {x:100000,y:1,z:0}));
 const c=drive(r,1024,0);assert.equal(r.dispatch(c),1);
 ticks(r,6);assert.equal(motion(r).position.x,100001*UNIT-307);
 assert.throws(()=>r.dispatch({...c,x:0}),/Command ID conflict/);
 r.dispatch({type:'move',actor:'p1',id:'legacy',revision:r.revision,dx:-1,dz:0});
 assert.equal(r.snapshot().locomotion,undefined);
 assert.equal(r.actorPosition('p1').x,99999);
});

test('JW400 lease cadence bounds persistence admission and releases without delay',async()=>{
 const {driveCadence,driveVector}=await import('../.typed-build/game/drive-intent.js');
 const c=driveCadence(),full=driveVector(1,1),zero=driveVector(0,0);
 assert.ok(full.x*full.x+full.z*full.z<=UNIT*UNIT);
 assert.equal(c.due(zero,0,false),false);
 assert.equal(c.due(full,0,false),true);c.accepted(full,0);
 assert.equal(c.due(full,199,false),false);assert.equal(c.due(full,200,false),true);
 assert.equal(c.due({x:-full.x,z:full.z},99,false),false);
 assert.equal(c.due(zero,1,false),true);c.accepted(zero,1);
 assert.equal(c.due(zero,400,false),false);
 c.disarmOnNextFrame();assert.equal(c.due(zero,0,false),true);
});
test('JW400 pose interpolation uses only confirmed sub-block positions and resets on gaps',async()=>{
 const {continuousPose}=await import('../.typed-build/game/continuous-pose.js');
 const r=running(),sample=continuousPose('p1');
 const legacy={facing:1,heading:0,swing:0,moving:false,visual:{x:0,y:1,z:0},action:'idle'};
 drive(r,1024,0);const a=sample(r.snapshot(),0,false,legacy).visual;
 ticks(r,1);const start=sample(r.snapshot(),50,false,legacy).visual;
 const mid=sample(r.snapshot(),75,false,legacy).visual,end=sample(r.snapshot(),100,false,legacy).visual;
 assert.equal(a.x,start.x);assert.ok(start.x<mid.x&&mid.x<end.x);
 assert.equal(end.x,visualPosition(motion(r).position).x);
 ticks(r,4);assert.equal(sample(r.snapshot(),300,false,legacy).visual.x,visualPosition(motion(r).position).x);
});
test('JW400 sub-block motion invalidates aim and placement even before crossing a grid cell',async()=>{
 const {placementSelection,placementCurrent}=await import('../.typed-build/game/placement-review.js');
 const {aimedTerrain,sameAim}=await import('../.typed-build/game/aimed-terrain.js');
 const r=running();drive(r,1024,0);
 const before=r.snapshot(),p={x:0,y:0,z:0};
 const placement=placementSelection(before,'p1',{x:0,y:1,z:1},'dirt');
 const view={yaw:0,pitch:0,width:390,height:844},hit={position:p,adjacent:{x:0,y:1,z:0}};
 const aim=aimedTerrain(before,'p1','mine',view,hit).selection;
 assert.ok(aim);
 ticks(r,1);const after=r.snapshot();
 assert.deepEqual(before.entities.p1.position,after.entities.p1.position);
 assert.equal(before.revision,after.revision);
 assert.equal(placementCurrent(placement,after,'p1','dirt'),false);
 assert.equal(sameAim(aim,aimedTerrain(after,'p1','mine',view,hit).selection),false);
});

test('JW401 ordinary mobile solo uses certified continuous controls; explicit compatibility/shared gates win',async()=>{
 const {preferContinuousLocomotion:prefer}=await import('../.typed-build/game/drive-intent.js');
 assert.equal(prefer(null,null,false,true),true);
 assert.equal(prefer(null,null,false,false),false);
 assert.equal(prefer(null,'1',false,true),false);
 assert.equal(prefer('1','1',false,false),true);
 assert.equal(prefer('0',null,false,true),false);
 assert.equal(prefer('1','0',false,true),false);
 assert.equal(prefer('1','1',true,true),false);
});


test('JW401 step mode escapes the real Founding Valley spawn in every screen direction',async()=>{
 const {screenToGround}=await import('../.typed-build/game/steering.js');
 const {driveVector}=await import('../.typed-build/game/drive-intent.js');
 for(const [x,y] of [[0,-1],[0,1],[-1,0],[1,0]]){
  const v=screenToGround(x,y,0),intent=driveVector(v.x,v.z);
  const r=running(createPhysicalWorld(17));
  const events=[],base=r.save();
  for(let i=0;i<5;i++){
   const c={type:'drive',id:'step_'+i,actor:'p1',revision:r.revision,...intent,jump:false,step:true};
   events.push(event(r.tick,c));r.dispatch(c);
   for(let j=0;j<5;j++){ticks(r,1);assert.ok(clearFixed(r.snapshot(),'p1',motion(r).position));}
  }
  const p=motion(r).position;
  assert.equal(motion(r).version,2);
  assert.ok((p.x-512)*v.x+(p.z-512)*v.z>UNIT,'held screen direction must progress beyond spawn lip');
  assert.equal(p.y,UNIT);assert.ok(Math.abs(p.x-512)<UNIT||Math.abs(p.z-512)<UNIT);
  events.push(event(r.tick,null));assert.equal(replay(base,events),r.save());
  assert.equal(new Runtime(restore(r.save())).save(),r.save());
  if(y===1)assert.ok(p.x<=2*UNIT-307,'backward motion must not penetrate the other player');
 }
});
test('JW401 step mode stays grounded, declines tall walls, low ceilings and entity-only obstructions',()=>{
 function attempt(w,x=1024,z=0){
  const r=running(w);
  for(let n=0;n<5;n++){r.dispatch({type:'drive',id:'step_'+n,actor:'p1',revision:r.revision,x,z,jump:false,step:true});for(let j=0;j<5;j++){ticks(r,1);assert.ok(clearFixed(r.snapshot(),'p1',motion(r).position));}}
  return motion(r).position;
 }
 const ledge={'1,1,0':'stone','2,1,0':'stone'};
 const p=attempt(flat(ledge));assert.ok(p.x>2*UNIT);
 const wall=attempt(flat({...ledge,'1,2,0':'stone'}));assert.equal(wall.x,UNIT-307);assert.equal(wall.y,UNIT);
 const ceiling=attempt(flat({...ledge,'0,3,0':'stone'}));assert.equal(ceiling.x,UNIT-307);assert.equal(ceiling.y,UNIT);
 const peer=attempt(flat({},undefined,{x:1,y:1,z:0}));assert.equal(peer.x,UNIT-307);assert.equal(peer.y,UNIT);
 const old=running(createPhysicalWorld(17));const base=old.save();
 const c=drive(old,-1024,0);ticks(old,5);assert.equal(motion(old).version,1);assert.equal(motion(old).position.x,307);
 assert.equal(replay(base,[event(0,c),event(old.tick,null)]),old.save());
 assert.throws(()=>old.dispatch({...c,step:true}),/Command ID conflict/);
 assert.throws(()=>old.dispatch({...c,id:'bad_step',revision:old.revision,step:false}),/Invalid locomotion intent/);
});
test('JW401 step presentation samples the collision-safe ascent before horizontal movement',async()=>{
 const {continuousPose}=await import('../.typed-build/game/continuous-pose.js');
 const r=running(createPhysicalWorld(17)),sample=continuousPose('p1');
 const legacy={facing:1,heading:0,swing:0,moving:false,visual:{x:0,y:0,z:0},action:'idle'};
 r.dispatch({type:'drive',id:'step_pose',actor:'p1',revision:r.revision,x:-1024,z:0,jump:false,step:true});
 sample(r.snapshot(),0,false,legacy);
 for(let i=1;i<=6;i++){
  const from=motion(r).position;ticks(r,1);const to=motion(r).position,w=r.snapshot();
  sample(w,i*50,false,legacy);
  if(to.y>from.y){
   const mid=sample(w,i*50+12.5,false,legacy).visual;
   assert.ok(mid.y>from.y/UNIT&&mid.y<to.y/UNIT);
   assert.equal(mid.x,visualPosition(from).x);
   const fixed={x:Math.round((mid.x+.5)*UNIT),y:Math.round(mid.y*UNIT),z:Math.round((mid.z+.5)*UNIT)};
   assert.ok(clearFixed(w,'p1',fixed));
   return;
  }
 }
 assert.fail('expected automatic ascent');
});

test('JW421 keyboard chords share bounded analog intent and cancellation cannot rearm via repeat',async()=>{
 const {keyboardDrive,driveVector,driveCadence}=await import('../.typed-build/game/drive-intent.js');
 const keys=keyboardDrive();
 assert.deepEqual(keys.press('KeyW',false),{x:0,y:-1});
 const diagonal=keys.press('KeyD',false);
 assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-9);
 assert.deepEqual(keys.release('KeyW'),{x:1,y:0});
 assert.deepEqual(keys.press('ArrowLeft',false),{x:0,y:0});
 keys.clear();
 assert.deepEqual(keys.press('KeyD',true),{x:0,y:0});
 assert.equal(keys.release('KeyD'),undefined);
 assert.deepEqual(keys.press('KeyD',false),{x:1,y:0});
 const cadence=driveCadence(),right=driveVector(1,0),neutral=driveVector(0,0);
 cadence.accepted(right,0);cadence.accepted(right,200);
 assert.equal(cadence.due(neutral,299,false),true);cadence.accepted(neutral,299);
 assert.equal(cadence.due(right,300,false),true);
 cadence.accepted(right,300);cadence.accepted(neutral,301);
 assert.equal(cadence.due(right,302,false),false);
 assert.equal(cadence.due(right,400,false),true);
});

test('JW424 continuous presentation advances gait only on confirmed horizontal travel, retains heading at rest and never walks during vertical motion',async()=>{
 const {continuousPose}=await import('../.typed-build/game/continuous-pose.js');
 const r=running(),sample=continuousPose('p1');
 const legacy={facing:1,heading:-Math.PI/2,swing:0,moving:false,visual:{x:0,y:1,z:0},action:'idle'};
 drive(r,1024,0);sample(r.snapshot(),0,false,legacy);
 ticks(r,1);const w=r.snapshot(),before=JSON.stringify(w);
 sample(w,50,false,legacy);const mid=sample(w,75,false,legacy);
 assert.ok(mid.swing>0);assert.equal(mid.heading,Math.PI/2);
 const duplicate=sample(w,75,false,legacy);assert.equal(mid.swing,duplicate.swing);
 assert.equal(JSON.stringify(w),before);
 // Actual airborne canonical state from a legal jump, without horizontal travel.
 const vertical=running();const verticalSample=continuousPose('p1');
 vertical.dispatch({type:'drive',id:'jw424_jump',actor:'p1',revision:vertical.revision,x:0,z:0,jump:true,step:true});
 verticalSample(vertical.snapshot(),0,false,legacy);ticks(vertical,1);
 const flying=verticalSample(vertical.snapshot(),50,false,legacy);
 assert.equal(flying.action,'climb');assert.equal(flying.swing,0);
 // Stop travel; legacy heading is deliberately different from the last drive.
 drive(r,0,0);for(let i=2;i<12;i++){ticks(r,1);sample(r.snapshot(),i*50,false,legacy);sample(r.snapshot(),i*50+49,false,legacy);}
 const stopped=sample(r.snapshot(),611,false,legacy);assert.equal(stopped.heading,Math.PI/2);assert.equal(stopped.swing,0);
});

test('JW424 independent companion pose and reduced-motion interruption cannot inherit another actor stride',async()=>{
 const {continuousPose}=await import('../.typed-build/game/continuous-pose.js');
 const r=running(),daddy=continuousPose('p1'),jozef=continuousPose('p2');
 const legacy={facing:1,heading:0,swing:0,moving:false,visual:{x:2,y:1,z:0},action:'idle'};
 drive(r,1024,0);daddy(r.snapshot(),0,false,legacy);jozef(r.snapshot(),0,false,legacy);
 ticks(r,1);const w=r.snapshot();daddy(w,50,false,legacy);
 assert.notEqual(daddy(w,75,false,legacy).swing,0);
 assert.equal(jozef(w,75,false,legacy).swing,0);
 assert.equal(daddy(w,76,true,legacy).swing,0);
 assert.equal(daddy(w,1800,false,legacy).swing,0);
});
