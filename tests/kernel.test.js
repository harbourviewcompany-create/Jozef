import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,apply,voxel,slice} from '../.typed-build/packages/world-kernel/index.js';
test('cross perspective mining, building and retry',()=>{
 const initial=createWorld();
 const position={x:0,y:0,z:0};
 const mine={id:'a',actor:'p1',type:'mine',position,revision:0};
 const mined=apply(initial,mine);
 assert.equal(voxel(initial,position),'dirt');
 assert.equal(slice(mined,0,0,0,1,1)[0][0],null);
 assert.equal(mined.players.p1.dirt,1);
 assert.equal(apply(mined,mine),mined);
 const built=apply(mined,{id:'b',actor:'p1',type:'build',material:'dirt',position:{x:0,y:1,z:0},revision:1});
 assert.equal(voxel(JSON.parse(JSON.stringify(built)),{x:0,y:1,z:0}),'dirt');
 assert.equal(built.players.p1.dirt,0);
 assert.throws(()=>apply(built,{...mine,id:'c'}),/Stale/);
 assert.throws(()=>apply(built,{...mine,actor:'p2'}),/conflict/);
});
