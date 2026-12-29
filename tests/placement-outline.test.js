import test from 'node:test';import assert from 'node:assert/strict';
import {classicOutline,valleyOutline,perspectiveOutline} from '../.typed-build/game/placement-outline.js';
import {camera} from '../.typed-build/packages/presentation/camera.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
const p={x:1,y:2,z:0};
test('exact Classic grid and Valley block vertices agree with painter conventions',()=>{
 const c=classicOutline(p,{x:0,y:3,z:0},400,300);
 assert.equal(c.edges.length,4);assert.deepEqual(c.edges[0],{from:{x:32,y:32},to:{x:64,y:32}});
 const v=valleyOutline(p,{x:0,y:2,z:0},400,300);
 assert.equal(v.edges.length,12);assert.deepEqual(v.edges[0],{from:{x:219,y:148},to:{x:238,y:158}});
});
test('perspective outline uses the actual lens and rejects clipped or unbounded geometry',()=>{
 const w=createPhysicalWorld(17),origin=w.entities.p1.position,lens=camera(w,origin,0,0,400,300);
 const target={...origin,x:origin.x-3};
 const s=perspectiveOutline(target,lens.project,400,300);
 assert.equal(s.edges.length,12);
 assert.deepEqual(s.edges[0].from,lens.project({x:target.x-.5,y:target.y,z:target.z-.5}));
 assert.deepEqual(s.edges[0].to,lens.project({x:target.x+.5,y:target.y,z:target.z-.5}));
 assert.equal(perspectiveOutline(origin,lens.project,400,300),undefined);
 assert.equal(perspectiveOutline(target,()=>({x:Infinity,y:0}),400,300),undefined);
});
