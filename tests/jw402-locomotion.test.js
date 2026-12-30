import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,voxel,validateTerrainIntent} from '../.typed-build/packages/world-kernel/index.js';
import {entity} from '../.typed-build/packages/world-kernel/entities.js';
import {walk,move,stepPhysical} from '../.typed-build/packages/world-kernel/physical.js';
import {units,walkPosition,footprint,occupiesColumn} from '../.typed-build/packages/world-kernel/subcell.js';
import {footprintClear} from '../.typed-build/packages/world-kernel/legacy-walk.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {replay} from '../.typed-build/packages/runtime/replay.js';
import {analogWalkVector,committedWalkPresentation} from '../.typed-build/game/adventure-profile.js';
import {committedMotion} from '../.typed-build/game/motion-commit.js';
import {gait} from '../.typed-build/game/motion.js';
import {MovementLatency} from '../.typed-build/game/movement-latency.js';

const flat=(edits={},p1={x:0,y:1,z:0},p2={x:10,y:1,z:10})=>({...createWorld(17),clock:0,edits,entities:{p1:entity('p1','player',p1),p2:entity('p2','player',p2)}});
const action=(w,dx,dz,id='w'+w.revision,actor='p1')=>({type:'walk',id,actor,revision:w.revision,dx,dz});
const position=w=>walkPosition(w.entities.p1);
const walls=(x,z)=>({[x+',1,'+z]:'stone',[x+',2,'+z]:'stone'});

test('subcell direction and speed are authoritative, including within-cell progress and negative crossing',()=>{
 let w=flat();const a=action(w,32,48);
 w=walk(w,a);assert.deepEqual(position(w),{x:.125,y:1,z:.1875});
 assert.deepEqual(w.entities.p1.position,{x:0,y:1,z:0});
 assert.equal(walk(w,a),w);assert.throws(()=>walk(w,{...a,dx:33}),/conflict/i);
 for(let i=0;i<9;i++)w=walk(w,action(w,-32,-48));
 assert.deepEqual(position(w),{x:-1,y:1,z:-1.5});
 assert.deepEqual(w.entities.p1.position,{x:-1,y:1,z:-1});
 assert.deepEqual(w.entities.p1.subcell,{x:0,z:-128});
 const next=move(w,{type:'move',id:'legacy',actor:'p1',revision:w.revision,dx:1,dz:0});
 assert.deepEqual(position(next),{x:0,y:1,z:-1.5});
});

test('analog displacement normalized in all directions, pressure varies distance not whole-cell cadence',()=>{
 for(let angle=0;angle<360;angle++){
  const x=Math.cos(angle*Math.PI/180),z=Math.sin(angle*Math.PI/180);
  const full=analogWalkVector(x,z,1),half=analogWalkVector(x,z,.5);
  assert.ok(Math.hypot(full.dx,full.dz)<=256&&Math.hypot(full.dx,full.dz)>=254);
  assert.ok(Math.hypot(half.dx,half.dz)<=128&&Math.hypot(half.dx,half.dz)>=126);
  assert.ok(Math.abs(x*full.dz-z*full.dx)<1.5);
 }
 assert.equal(analogWalkVector(1,0,0),undefined);
 assert.equal(analogWalkVector(Infinity,0,1),undefined);
});

test('swept footprint stops at a high wall, permits straight wall slide and never cuts a blocked diagonal corner',()=>{
 let w=flat(walls(1,0));
 w=walk(w,action(w,256,0));assert.equal(position(w).x,.25);
 assert.throws(()=>walk(w,action(w,256,0)),/blocked/i);
 w=walk(w,action(w,180,180));assert.equal(position(w).x,.25);assert.ok(position(w).z>.6);
 const corner=flat({...walls(1,0),...walls(0,1),...walls(1,1)});
 const stop=walk(corner,action(corner,181,181));
 const p=position(stop);assert.ok(p.x<=.25&&p.z<=.25);
 const u=units(stop.entities.p1);assert.equal(footprintClear(stop,'p1',u,u,p.y),true);
});

test('grounded one-step climb, overhead obstruction and gravity respect the entire footprint',()=>{
 const step=flat({'1,1,0':'dirt'});
 const w=walk(step,action(step,256,0));assert.equal(position(w).y,2);
 const ceiling=flat({'1,1,0':'dirt','0,3,0':'stone'});
 const blocked=walk(ceiling,action(ceiling,256,0));assert.equal(position(blocked).y,1);assert.ok(position(blocked).x<=.25);
 let ledge=flat({'0,0,0':null});
 ledge=walk(ledge,action(ledge,100,0));
 // On an edge the footprint still overlaps the neighboring floor, so no fall.
 ledge=stepPhysical(stepPhysical(ledge));assert.equal(position(ledge).y,1);
 const air=flat({}, {x:0,y:3,z:0});
 const moving=walk(air,action(air,55,33));
 assert.equal(position(stepPhysical(stepPhysical(moving))).y,2);
});

test('other player and terrain placement respect occupied fractional columns',()=>{
 let w=flat({}, {x:0,y:1,z:0}, {x:1,y:1,z:0});
 w=walk(w,action(w,256,0));assert.equal(position(w).x,.25);
 w=flat();w=walk(w,action(w,100,0));
 assert.ok(occupiesColumn(w.entities.p1,0,0)&&occupiesColumn(w.entities.p1,1,0));
 w={...w,players:{...w.players,p1:{dirt:1,stone:0}}};
 assert.throws(()=>validateTerrainIntent(w,{actor:'p1',type:'build',material:'dirt',position:{x:1,y:1,z:0}}),/occupied/i);
});

test('journal replay and reload are byte-equivalent; malformed displacements and subcells are rejected atomically',()=>{
 const r=new Runtime(flat());r.start();const base=r.save(),events=[];
 for(let i=0;i<20;i++){
  r.advance(50);const command=action(r.snapshot(),i%2?23:-40,17);
  r.dispatch(command);events.push({clock:r.tick,command});
 }
 assert.equal(replay(base,events),r.save());
 assert.equal(new Runtime(restore(r.save())).save(),r.save());
 const prior=r.save();
 for(const [dx,dz] of [[0,0],[256,256],[257,0],[.5,0],[NaN,1],[Infinity,0]]){
  assert.throws(()=>r.dispatch(action(r.snapshot(),dx,dz)));assert.equal(r.save(),prior);
 }
 for(const invalid of [{x:128,z:0},{x:-129,z:0},{x:1.1,z:0},{x:0,z:0},{x:1,z:0,extra:true},null]){
  const w=JSON.parse(prior);w.entities.p1.subcell=invalid;
  assert.throws(()=>restore(JSON.stringify(w)),/subcell/i);
 }
 const edge=JSON.parse(prior);edge.entities.p1.position.x=100000;edge.entities.p1.subcell={x:127,z:0};
 assert.throws(()=>restore(JSON.stringify(edge)),/subcell/i);
 assert.equal(restore(base).entities.p1.subcell,undefined);
});

test('fractional durable receipt animates diagonal position and measures actual directed progress',()=>{
 const m=committedMotion(),g=gait(),a={x:0,y:1,z:0},b={x:0.125,y:1,z:.25},hint=committedWalkPresentation(190,1,2);
 g.sample(a,0,false);m.publish(m.admission(),1,a,b,10,0,hint,true);
 const anchor=m.take(1,b,0);assert.ok(anchor?.fractional);
 const midway=g.sample(b,105,false,anchor,true);assert.deepEqual(midway.visual,{x:.0625,y:1,z:.125});
 assert.deepEqual(g.sample(b,200,false,undefined,true).visual,b);
 const latency=new MovementLatency();latency.frame(0,0,a);latency.accept('walk',1,1,.125,.25,a);latency.commit('walk',1,10,b);
 assert.equal(latency.frame(1,11,a),undefined);
 assert.equal(latency.frame(1,20,midway.visual),1);assert.equal(latency.report().samples,1);
});

test('legacy fractional journal converts exactly into the single drive authority and rejects dual poses',()=>{
 const r=new Runtime(flat());r.start();
 const a=action(r.snapshot(),32,48);r.dispatch(a);
 const old=r.snapshot(),u=units(old.entities.p1);
 const cmd={type:'drive',actor:'p1',id:'convert',revision:r.revision,x:0,z:0,jump:false,step:true};
 const base=r.save();r.dispatch(cmd);
 const next=r.snapshot();
 assert.deepEqual(next.locomotion.p1.position,{x:u.x*4,y:1024,z:u.z*4});
 assert.equal(next.entities.p1.subcell,undefined);
 assert.equal(replay(base,[{clock:old.clock,command:cmd}]),r.save());
 assert.equal(r.actorSettled('p1'),true);
 const dual=structuredClone(next);dual.entities.p1.subcell={x:32,z:48};
 assert.throws(()=>restore(JSON.stringify(dual)),/locomotion/i);
 const prior=r.save();assert.throws(()=>r.dispatch(action(next,32,48)),/active drive/);
 assert.equal(r.save(),prior);
});
