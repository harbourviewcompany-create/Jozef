import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../.typed-build/packages/world-kernel/index.js';
import {entity} from '../.typed-build/packages/world-kernel/entities.js';
import {drive,stepLocomotion} from '../.typed-build/packages/world-kernel/locomotion.js';
import {surfaceFooting} from '../.typed-build/game/frontier-surface-footing.js';
import {valleySurfaceRegion,pickValleySurface} from '../.typed-build/game/valley-surface-nets.js';
const p=(x,y,z)=>({x,y,z});
const flat=(edits={})=>({...createWorld(17),clock:0,edits,entities:{p1:entity('p1','player',p(0,1,0)),p2:entity('p2','player',p(10,1,10))}});
const ray=w=>{const r=valleySurfaceRegion(w,p(-3,-2,-3),p(3,3,3));return (o,d,l)=>pickValleySurface(r,o,d,l);};
test('JW433 actual faceted support raises visible feet without changing canonical pose, world or receipts',()=>{
 const w=flat({'1,1,0':'stone'}),before=JSON.stringify(w),pose=w.entities.p1.position;
 const q=surfaceFooting(w,'p1',pose,ray(w));
 assert.ok(q.y>1&&q.y<1.5);assert.equal(q.x,pose.x);assert.equal(q.z,pose.z);
 assert.equal(JSON.stringify(w),before);
 assert.equal(surfaceFooting(flat(),'p1',pose,ray(flat())),pose);
});
test('JW433 excavated adjacent cell lowers drawn feet only on the surviving source face',()=>{
 const w=flat({'1,0,0':null}),pose=w.entities.p1.position;
 const q=surfaceFooting(w,'p1',pose,ray(w));
 assert.ok(q.y<1&&q.y>=.5);assert.equal(pose.y,1);
});
test('JW433 rejects airborne, stale, unsupported, obstructed and non-support triangle poses',()=>{
 const w=flat({'1,1,0':'stone'}),pose=w.entities.p1.position;
 let driven=drive(w,{type:'drive',id:'jump',actor:'p1',revision:w.revision,x:0,z:0,jump:true});
 driven=stepLocomotion(driven);let probes=0;
 const never=()=>{probes++;throw Error('Unexpected probe');};
 assert.equal(surfaceFooting(driven,'p1',pose,never),pose);
 for(const q of [p(0,1.1,0),p(1,1,0),p(NaN,1,0)])assert.equal(surfaceFooting(w,'p1',q,never),q);
 assert.equal(surfaceFooting(flat({'0,0,0':null}),'p1',pose,never),pose);
 assert.equal(probes,0);
 const hit=ray(w)(p(.5,1.5,.5),p(0,-1,0),1);
 for(const bad of [undefined,{...hit,solid:p(1,0,0)},{...hit,outward:p(1,0,0)},{...hit,point:p(.5,1.51,.5)}])
  assert.equal(surfaceFooting(w,'p1',pose,()=>bad),pose);
 assert.equal(surfaceFooting(flat({'1,1,0':'stone','0,3,0':'stone'}),'p1',pose,()=>({...hit,point:p(.5,1.3,.5)})),pose);
});
