import test from 'node:test';
import assert from 'node:assert/strict';
import {frontierViewYaw,screenToGround,valleyToGround,radialIntent,repeatInterval,movementSteps,MOVE_INTERVAL} from '../.typed-build/game/steering.js';

test('camera-relative joystick follows all four screen axes at quarter turns',()=>{
 for(const [yaw,f,r] of [[0,[-1,0],[0,-1]],[Math.PI/2,[0,-1],[1,0]],[Math.PI,[1,0],[0,1]],[-Math.PI/2,[0,1],[-1,0]]]){
  for(const [x,y,expected] of [[0,-1,f],[1,0,r],[0,1,f.map(v=>-v||0)],[-1,0,r.map(v=>-v||0)]]){
   const v=screenToGround(x,y,yaw);
   assert.deepEqual([Math.round(v.x)||0,Math.round(v.z)||0],expected);
  }
 }
});

test('independent ground projection round-trip, 8 directions at 8 yaw angles in both 3D views',()=>{
 for(const third of [false,true])for(let orbit=0;orbit<8;orbit++)for(let i=0;i<8;i++){
  const yaw=orbit*Math.PI/4,angle=i*Math.PI/4;
  const x=Math.cos(angle),y=Math.sin(angle),v=screenToGround(x,y,frontierViewYaw(yaw,third));
  const actualYaw=yaw+(third?.35:0);
  const screenX=v.x*Math.sin(actualYaw)-v.z*Math.cos(actualYaw);
  const screenY=v.x*Math.cos(actualYaw)+v.z*Math.sin(actualYaw);
  assert.ok(Math.abs(screenX-x)<1e-12&&Math.abs(screenY-y)<1e-12);
  assert.ok(Math.abs(Math.hypot(v.x,v.z)-1)<1e-12);
 }
});

test('isometric joystick follows actual screen axes at every angle',()=>{
 for(let i=0;i<8;i++){
  const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4),v=valleyToGround(x,y);
  assert.ok(Math.abs((v.x-v.z)*19-x)<1e-12);
  assert.ok(Math.abs((v.x+v.z)*10-y)<1e-12);
 }
});

test('radial dead zone, analog magnitude, bounded thumb, proportional cadence',()=>{
 assert.equal(radialIntent(6,8).strength,0);
 assert.deepEqual(radialIntent(0,0),{x:0,y:0,strength:0,thumbX:0,thumbY:0});
 assert.equal(radialIntent(Infinity,0).strength,0);
 const low=radialIntent(13,0),high=radialIntent(30,30);
 assert.ok(low.strength>0&&low.strength<1);
 assert.equal(high.strength,1);
 assert.ok(Math.abs(Math.hypot(high.x,high.y)-1)<1e-12);
 assert.ok(Math.abs(Math.hypot(high.thumbX,high.thumbY)-24)<1e-12);
 assert.equal(repeatInterval(high.strength),MOVE_INTERVAL);
 assert.ok(repeatInterval(low.strength)>MOVE_INTERVAL);
 assert.ok(repeatInterval(0)<=540);
});

test('balanced cardinal steps approximate each rotated joystick vector within half a cell',()=>{
 for(let degrees=0;degrees<360;degrees++){
  const a=degrees*Math.PI/180,x=Math.cos(a),z=Math.sin(a),steps=movementSteps();
  let dx=0,dz=0;
  for(let i=1;i<=256;i++){
   const s=steps.next(x,z);
   assert.equal(Math.abs(s.dx)+Math.abs(s.dz),1);
   dx+=s.dx;dz+=s.dz;
   const total=Math.abs(x)+Math.abs(z);
   assert.ok(Math.abs(dx-i*x/total)<=.50000001);
   assert.ok(Math.abs(dz-i*z/total)<=.50000001);
  }
 }
});

test('held camera rotation, neutral/reversal and blocked-axis attempt do not retain stale direction',()=>{
 const steps=movementSteps();
 assert.deepEqual(steps.next(...[-0,1]),{dx:0,dz:1});
 assert.deepEqual(steps.next(-1,0),{dx:-1,dz:0});
 const a=steps.next(1,1),b=steps.next(1,1);
 assert.deepEqual(a,{dx:1,dz:0});assert.deepEqual(b,{dx:0,dz:1});
 assert.equal(steps.next(0,0),undefined);
 assert.deepEqual(steps.next(1,1),a);
 steps.reset();
 assert.deepEqual(steps.next(-1,-1),{dx:-1,dz:0});
 assert.equal(steps.next(NaN,0),undefined);
});
