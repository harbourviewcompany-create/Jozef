import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createFoundingWorld,apply,voxel,slice} from '../.typed-build/packages/world-kernel/index.js';
import {elevation} from '../.typed-build/packages/world-kernel/geography.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
test('legacy and generated terrain remain distinct; edits survive runtime reload',()=>{
 const legacy=createWorld(17),world=createFoundingWorld(17);
 assert.equal(voxel(legacy,{x:100,y:0,z:100}),'dirt');
 const p={x:100,y:elevation(17,100,100),z:100};
 const r=new Runtime(world);r.start();
 const command={id:'mine',actor:'p1',type:'mine',position:p,revision:0};
 r.dispatch(command);const saved=restore(r.save());
 assert.equal(saved.generator,1);assert.equal(voxel(saved,p),null);assert.equal(slice(saved,p.z,p.x,p.y,1,1)[0][0],null);
 assert.equal(voxel(world,p),'dirt');assert.equal(saved.players.p1.dirt,1);
 assert.equal(apply(saved,command),saved);
 assert.throws(()=>restore(JSON.stringify({...saved,generator:99})),/generator/);
});
