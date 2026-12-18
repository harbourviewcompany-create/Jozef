import test from 'node:test';import assert from 'node:assert/strict';
import {createWorld,upgradeSpatial,apply,voxel} from '../packages/world-kernel/index.js';
import {Runtime} from '../packages/runtime/index.js';
import {restore} from '../packages/runtime/snapshot.js';
test('migration preserves edits, receipts, inventory and terrain',()=>{const p={x:-1,y:0,z:16};const cmd={id:'a',actor:'p1',type:'mine',position:p,revision:0};const old=apply(createWorld(),cmd);const w=upgradeSpatial(old);assert.equal(w.version,2);assert.equal(voxel(w,p),null);assert.equal(voxel(old,p),null);assert.deepEqual(w.players,old.players);assert.equal(apply(w,cmd),w);const r=new Runtime(w);r.start();r.dispatch({id:'b',actor:'p1',type:'build',position:p,material:'dirt',revision:1});const saved=restore(r.save());assert.equal(voxel(saved,p),'dirt');assert.equal(saved.players.p1.dirt,0);assert.equal(voxel(w,p),null);assert.throws(()=>restore(JSON.stringify({...saved,chunks:{'0,0,0':{'4096':'dirt'}}})),/chunk/);});
