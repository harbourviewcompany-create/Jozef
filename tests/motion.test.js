import test from 'node:test';
import assert from 'node:assert/strict';
import {gait} from '../.typed-build/game/motion.js';
test('walk cycle follows actual steps, settles at rest and respects reduced motion',()=>{
 const actor=gait();
 const p=x=>Object.freeze({x,y:0,z:0});
 assert.equal(actor.sample(p(0),0,false).moving,false);
 assert.equal(actor.sample(p(-1),10,false).facing,-1);
 assert.equal(actor.sample(p(-1),105,false).swing,-1);
 assert.equal(actor.sample(p(-1),210,false).moving,false);
 assert.equal(actor.sample(p(10),215,false).moving,false);
 assert.equal(actor.sample(p(11),250,true).swing,0);
});

test('3D avatar faces actual committed ground movement and turns via shortest arc',()=>{
 const actor=gait(),p={x:0,y:0,z:0};
 assert.equal(actor.sample(p,0,false).heading,-Math.PI/2);
 const south={...p,z:1};
 assert.equal(actor.sample(south,10,false).heading,-Math.PI/2);
 const mid=actor.sample(south,105,false).heading;
 assert.ok(mid>-Math.PI/2&&mid<0);
 assert.equal(actor.sample(south,210,false).heading,0);
 assert.equal(actor.sample(south,400,false).heading,0); // no movement, no turn
 const west={...south,x:-1};
 assert.equal(actor.sample(west,410,true).heading,-Math.PI/2);
 const north={...west,z:0};
 assert.equal(actor.sample(north,420,true).heading,Math.PI);
 const westAgain={...north,x:-2};
 actor.sample(westAgain,430,false);
 const wrap=actor.sample(westAgain,525,false).heading;
 assert.ok(wrap>Math.PI&&wrap<3*Math.PI/2);
 assert.equal(actor.sample(westAgain,700,false).heading,-Math.PI/2);
});

test('a durable exact acknowledgement advances the first visible walk sample without speculative movement',()=>{
 const a=gait(),from={x:0,y:0,z:0},to={x:0,y:1,z:1};
 a.sample(from,100,false);
 assert.deepEqual(a.sample(from,110,false).visual,from);
 const pose=a.sample(to,130,false,{from,to,at:120});
 const blend=1-(1-10/190)**3;
 assert.deepEqual(pose.visual,{x:0,y:blend,z:blend});
 assert.equal(pose.action,'climb');assert.ok(pose.moving);
 assert.deepEqual(a.sample(to,310,false).visual,to);
 assert.equal(a.sample(to,310,false).moving,false);
});

test('gait ignores stale, future, invalid and coalesced receipt timestamps',()=>{
 const from={x:0,y:0,z:0},to={x:1,y:0,z:0};
 for(const anchor of [{from,to,at:99},{from,to,at:131},{from,to,at:NaN},{from:{...from,z:1},to,at:120},{from,to:{...to,z:1},at:120}]){
  const a=gait();a.sample(from,100,false);
  assert.deepEqual(a.sample(to,130,false,anchor).visual,from);
 }
 const a=gait();a.sample(from,100,false);
 assert.deepEqual(a.sample(to,130,true,{from,to,at:120}).visual,to);
 const b=gait();b.sample(from,100,false);
 assert.deepEqual(b.sample(to,1200,false,{from,to,at:1190}).visual,to);
});

test('anchored reversals remain bounded between the displayed pose and new authoritative target',()=>{
 const a=gait(),from={x:0,y:0,z:0},to={x:1,y:0,z:0};
 a.sample(from,100,false);
 const p=a.sample(to,140,false,{from,to,at:120});
 const reversed=a.sample(from,160,false,{from:to,to:from,at:150});
 assert.ok(reversed.visual.x>0&&reversed.visual.x<p.visual.x);
 assert.deepEqual(a.sample(from,340,false).visual,from);
});

test('a vertical-only physics update does not restart a horizontal receipt-anchored trajectory or heading',()=>{
 const from={x:0,y:1,z:1},to={x:0,y:1,z:0},settled={...to,y:0};
 const a=gait(),b=gait();
 for(const pose of [a,b]){
  pose.sample(from,100,false);
  pose.sample(to,140,false,{from,to,at:120});
 }
 const falling=a.sample(settled,160,false),reference=b.sample(to,160,false);
 assert.equal(falling.visual.z,reference.visual.z);
 assert.equal(falling.heading,reference.heading);
 assert.equal(falling.visual.y,1);
 const mid=a.sample(settled,200,false);
 assert.ok(mid.visual.y>0&&mid.visual.y<1);
 assert.equal(mid.visual.z,b.sample(to,200,false).visual.z);
 assert.equal(a.sample(settled,310,false).visual.z,0);
 assert.equal(a.sample(settled,310,false).moving,true);
 assert.deepEqual(a.sample(settled,350,false).visual,settled);
 assert.equal(a.sample(settled,350,false).moving,false);
});

test('flat walking has uniform velocity over variable frame intervals, without speculative extrapolation',()=>{
 const g=gait(),p=x=>({x,y:0,z:0}),origin=p(0),target=p(1);
 g.sample(origin,100,false);
 let prior={at:120,x:0};
 for(const at of [127,143,176,195,229,267,309,310]){
  const pose=g.sample(target,at,false,{from:origin,to:target,at:120});
  assert.ok(Math.abs((pose.visual.x-prior.x)/(at-prior.at)-1/190)<1e-12);
  prior={at,x:pose.visual.x};
 }
 assert.deepEqual(g.sample(target,400,false).visual,target);
 assert.equal(g.sample(target,410,false).moving,false);
});

test('receipt-aligned straight walking does not accumulate stale frame lag across steps',()=>{
 const g=gait(),p=x=>({x,y:0,z:0});
 g.sample(p(0),100,false);
 for(let step=1;step<=40;step++){
  const receipt=120+(step-1)*190;
  const anchor={from:p(step-1),to:p(step),at:receipt};
  for(const offset of [11,37,81,151,173]){
   const pose=g.sample(p(step),receipt+offset,false,anchor);
   assert.ok(Math.abs(pose.visual.x-(step-1+offset/190))<1e-12);
   assert.ok(pose.visual.x<=step);
  }
 }
 assert.deepEqual(g.sample(p(40),120+40*190,false).visual,p(40));
});

test('partial joystick deflection moves continuously through its entire slower committed cadence',()=>{
 const g=gait(),p=x=>({x,y:0,z:0}),duration=400;
 g.sample(p(0),80,false);
 for(let step=1;step<=8;step++){
  const at=100+(step-1)*duration,anchor={from:p(step-1),to:p(step),at,duration};
  for(const offset of [16,79,189,211,301,383]){
   const pose=g.sample(p(step),at+offset,false,anchor);
   assert.ok(Math.abs(pose.visual.x-(step-1+offset/duration))<1e-12);
   assert.ok(pose.moving);
  }
 }
 assert.deepEqual(g.sample(p(8),3300,false).visual,p(8));
});
test('perpendicular anchored flat steps evaluate prior segment at receipt instead of stale frame',()=>{
 const g=gait(),a={x:0,y:0,z:0},b={x:1,y:0,z:0},c={x:1,y:0,z:1};
 g.sample(a,80,false);
 g.sample(b,116,false,{from:a,to:b,at:100});
 g.sample(b,265,false);
 const next=g.sample(c,306,false,{from:b,to:c,at:290});
 assert.ok(Math.abs(next.visual.x-1)<1e-12);
 assert.ok(Math.abs(next.visual.z-16/190)<1e-12);
});
