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

test('solo detailed level stride moves equal distances at equal frame intervals',()=>{
 const a=gait(),from={x:0,y:0,z:0},to={x:1,y:0,z:0};
 a.sample(from,0,false,undefined,true);
 let prior=0;
 for(let i=1;i<=19;i++){
  const at=10+i*10;
  const pose=a.sample(to,at,false,i===1?{from,to,at:10}:undefined,true);
  assert.ok(Math.abs(pose.visual.x-prior-1/19)<1e-10);
  prior=pose.visual.x;
 }
 assert.equal(prior,1);
});
test('100 consecutive level receipts carry the pose forward without accumulating frame lag',()=>{
 const a=gait(),p=x=>({x,y:0,z:0});
 a.sample(p(0),0,false,undefined,true);
 for(let i=1;i<=100;i++){
  const at=10+(i-1)*190;
  const pose=a.sample(p(i),at+10,false,{from:p(i-1),to:p(i),at},true);
  assert.ok(Math.abs(pose.visual.x-(i-1+10/190))<1e-10);
  a.sample(p(i),at+180,false,undefined,true);
 }
 assert.deepEqual(a.sample(p(100),10+100*190,false,undefined,true).visual,p(100));
});
test('steady stride does not predict steps, applies only to exact level moves and respects reduced motion',()=>{
 const a=gait(),from={x:0,y:0,z:0},to={x:1,y:0,z:0};
 a.sample(from,0,false,undefined,true);
 assert.deepEqual(a.sample(from,100,false,undefined,true).visual,from);
 assert.deepEqual(a.sample(to,120,false,{from,to,at:110},true).visual,{...from,x:10/190});
 const up={x:2,y:1,z:0};
 const climb=a.sample(up,140,false,{from:to,to:up,at:130},true);
 assert.equal(climb.action,'climb');assert.ok(climb.visual.y>0&&climb.visual.y<1);
 assert.deepEqual(a.sample(up,145,true,undefined,true).visual,up);
 const jump={x:20,y:1,z:0};
 assert.deepEqual(a.sample(jump,150,false,{from:up,to:jump,at:149},true).visual,jump);
});
