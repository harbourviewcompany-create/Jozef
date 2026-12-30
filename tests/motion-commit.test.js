import test from 'node:test';
import assert from 'node:assert/strict';
import {committedMotion} from '../.typed-build/game/motion-commit.js';
const a={x:0,y:0,z:0},b={x:0,y:1,z:1},c={x:1,y:1,z:1};
test('one exact committed movement is admitted once and copies position values',()=>{
 const m=committedMotion(),from={...a},to={...b};
 m.publish(m.admission(),1,from,to,25);from.x=9;to.x=9;
 assert.deepEqual(m.take(1,b),{from:a,to:b,at:25});
 assert.equal(m.take(1,b),undefined);
});
test('mode/lifecycle invalidation rejects both pending and late durable publications',()=>{
 const m=committedMotion(),old=m.admission();m.publish(old,1,a,b,25);m.invalidate();
 assert.equal(m.take(1,b),undefined);
 m.publish(old,2,a,b,30);assert.equal(m.take(2,b),undefined);
 m.publish(m.admission(),3,a,b,35);assert.ok(m.take(3,b));
});
test('nonmovement, newer publications, wrong revisions and gravity retire old anchors',()=>{
 const m=committedMotion(),e=m.admission();
 for(const [f,t] of [[a,a],[a,c],[a,{...a,y:1}],[a,{...b,y:3}]]){
  m.publish(e,1,f,t,25);assert.equal(m.take(1,t),undefined);
 }
 m.publish(e,1,a,b,25);m.publish(undefined,2,b,b,30);assert.equal(m.take(1,b),undefined);
 m.publish(e,1,a,b,25);assert.equal(m.take(2,b),undefined);assert.equal(m.take(1,b),undefined);
 m.publish(e,1,a,b,25);assert.equal(m.take(1,c),undefined);
 m.publish(e,1,a,b,25);m.publish(e,2,b,c,30);assert.deepEqual(m.take(2,c),{from:b,to:c,at:30});
});

test('actual seed 17 gravity between checkpoints cannot suppress a valid next durable climb anchor',async()=>{
 const {Runtime}=await import('../.typed-build/packages/runtime/index.js');
 const {restore}=await import('../.typed-build/packages/runtime/snapshot.js');
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {gait}=await import('../.typed-build/game/motion.js');
 const r=new Runtime(createPhysicalWorld(17));r.start();
 const issue=(id,dz)=>r.dispatchPrepared({id,type:'move',actor:'p1',revision:r.revision,dx:0,dz});
 issue('climb',1);
 const returned=issue('return',-1);
 const oldCheckpoint=restore(returned.raw).entities.p1.position;
 assert.deepEqual(oldCheckpoint,{x:0,y:1,z:0});
 r.advance(200);
 const exactOrigin=r.actorPosition('p1');
 assert.deepEqual(exactOrigin,a);
 const detached=r.actorPosition('p1');detached.y=9;
 assert.deepEqual(r.actorPosition('p1'),a);
 const oldGait=gait(),newGait=gait();oldGait.sample(a,100,false);newGait.sample(a,100,false);
 const m=committedMotion(),epoch=m.admission();
 const next=issue('climb-again',1),durable=restore(next.raw).entities.p1.position;
 assert.deepEqual(durable,b);
 // Pre-commit presentation still uses the prior displayed actor.
 assert.equal(m.take(next.revision,durable),undefined);
 m.publish(epoch,next.revision,oldCheckpoint,durable,120);
 assert.deepEqual(oldGait.sample(durable,140,false,m.take(next.revision,durable)).visual,a);
 m.publish(epoch,next.revision,exactOrigin,durable,120);
 const actual=newGait.sample(durable,140,false,m.take(next.revision,durable));
 assert.ok(actual.visual.z>0&&actual.visual.z<1);
 assert.equal(actual.action,'climb');
 assert.deepEqual(newGait.sample(durable,310,false).visual,b);
});

test('same-revision gravity after a receipt retains only the proved horizontal anchor',async()=>{
 const {Runtime}=await import('../.typed-build/packages/runtime/index.js');
 const {restore}=await import('../.typed-build/packages/runtime/snapshot.js');
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {gait}=await import('../.typed-build/game/motion.js');
 const r=new Runtime(createPhysicalWorld(17));r.start();
 const issue=(id,dz)=>r.dispatchPrepared({id,type:'move',actor:'p1',revision:r.revision,dx:0,dz});
 issue('climb',1);const origin=r.actorPosition('p1');
 const p=gait();p.sample(origin,100,false);
 const receipt=issue('return',-1),committed=restore(receipt.raw);
 const durable=committed.entities.p1.position;
 assert.deepEqual(durable,{x:0,y:1,z:0});
 r.advance(200);const actual=r.presentationSnapshot(),observed=actual.entities.p1.position;
 assert.deepEqual(observed,{x:0,y:0,z:0});assert.equal(actual.revision,receipt.revision);
 const m=committedMotion(),publish=()=>m.publish(m.admission(),receipt.revision,origin,durable,120,committed.clock);
 for(const [rev,pos,clock] of [[receipt.revision,observed,committed.clock],
  [receipt.revision,observed,committed.clock+1],
  [receipt.revision+1,observed,actual.clock],
  [receipt.revision,{...observed,x:1},actual.clock],
  [receipt.revision,{...durable,y:2},actual.clock],
  [receipt.revision,{...durable,y:-1},actual.clock]]){
  publish();assert.equal(m.take(rev,pos,clock),undefined);
 }
 publish();const anchor=m.take(actual.revision,observed,actual.clock);
 assert.deepEqual(anchor,{from:origin,to:observed,at:120,gravityAdjusted:true});
 assert.equal(m.take(actual.revision,observed,actual.clock),undefined);
 const pose=p.sample(observed,140,false,anchor);
 assert.ok(pose.visual.z>0&&pose.visual.z<1);
 assert.equal(pose.visual.y,origin.y); // no backdated fall
 assert.equal(p.sample(observed,310,false).visual.z,observed.z);
 assert.deepEqual(p.sample(observed,330,false).visual,observed);
});

test('only matching durable movement carries bounded presentation cadence',()=>{
 const m=committedMotion(),from={x:0,y:0,z:0},to={x:1,y:0,z:0};
 for(const duration of [190,400,540,1,900,NaN]){
  m.publish(m.admission(),1,from,to,5,0,duration);
  const anchor=m.take(1,to,0);
  assert.equal(anchor.duration,Number.isFinite(duration)&&duration>=190&&duration<=540?duration:undefined);
 }
 const epoch=m.admission();m.invalidate();m.publish(epoch,1,from,to,5,0,400);
 assert.equal(m.take(1,to,0),undefined);
});
