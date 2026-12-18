import test from 'node:test';import assert from 'node:assert/strict';
import {address,partition,readEdit,writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {entity,spatialIndex} from '../.typed-build/packages/world-kernel/entities.js';
import {runTick} from '../.typed-build/packages/runtime/schedule.js';
test('negative boundaries and immutable chunk edits',()=>{const p={x:-1,y:0,z:16};assert.deepEqual(address(p),{chunk:'-1,0,1',index:15});const a=partition({'-1,0,16':null,'0,0,0':'stone'});const b=writeEdit(a,p,'dirt');assert.equal(readEdit(a,p).value,null);assert.equal(readEdit(b,p).value,'dirt');assert.equal(a['0,0,0'],b['0,0,0']);});
test('stable entity index and deterministic cadence',()=>{const p={x:0,y:0,z:0};assert.deepEqual(spatialIndex({b:entity('b','citizen',p),a:entity('a','player',p)}).get('0,0,0'),['a','b']);const systems=[{id:'physics',every:1,reduce:s=>s+1},{id:'economy',every:5,reduce:s=>s+10}];let s=0;for(let i=1;i<=10;i++)s=runTick(s,i,systems);assert.equal(s,30);});
