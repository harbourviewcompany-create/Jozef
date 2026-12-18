import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {createWorld} from '../.typed-build/packages/world-kernel/index.js';
test('lifecycle, bounded catchup and detached projections',()=>{
 const r=new Runtime(createWorld());r.start();assert.equal(r.advance(10000),5);r.suspend();assert.equal(r.advance(10000),0);r.start();assert.equal(r.advance(49),0);assert.equal(r.advance(1),1);
 const c={id:'mine',actor:'p1',type:'mine',position:{x:0,y:0,z:0},revision:0};
 assert.equal(r.dispatch(c),1);const view=r.snapshot();view.players.p1.dirt=99;assert.equal(r.snapshot().players.p1.dirt,1);
 assert.equal(r.dispatch(c),1);assert.deepEqual(restore(r.save()),r.snapshot());r.close();assert.throws(()=>r.start());assert.throws(()=>r.dispatch(c));
});
test('reject malformed saves',()=>{const w=createWorld();w.players.p1.dirt=-1;assert.throws(()=>restore(JSON.stringify(w)),/inventory/);assert.throws(()=>restore('{}'));});

test('restore rejects a single key masquerading as both players',()=>{
 const world=createWorld();
 const invalidPlayers={...world,players:{'p1,p2':world.players.p1}};
 assert.throws(()=>restore(JSON.stringify(invalidPlayers)),/Invalid players/);
 const entity={id:'p1,p2',kind:'player',position:{x:0,y:1,z:0}};
 const invalidEntities={...world,clock:0,entities:{'p1,p2':entity}};
 assert.throws(()=>restore(JSON.stringify(invalidEntities)),/Invalid physical state/);
 assert.deepEqual(restore(JSON.stringify(world)),world);
});
