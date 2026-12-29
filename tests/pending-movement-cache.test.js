import test from 'node:test';
import assert from 'node:assert/strict';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';
import {writeEdit} from '../.typed-build/packages/world-kernel/spatial.js';
import {capturePendingPresentation} from '../.typed-build/game/pending-presentation.js';
test('exact prepared movement publications retain detached frozen terrain across repeated durable revisions',()=>{
 let world=createPhysicalWorld(17);
 world={...world,chunks:writeEdit(world.chunks,{x:40,y:0,z:40},'stone')};
 const r=new Runtime(world);r.start();const initial=r.presentationSnapshot();
 for(let i=0;i<8;i++){
  const prepared=r.dispatchPrepared({type:'move',actor:'p1',id:'move-'+i,revision:r.revision,dx:i%2?1:-1,dz:0});
  const candidate=capturePendingPresentation(r);
  assert.deepEqual(candidate,restore(prepared.raw));
  assert.equal(candidate.chunks,initial.chunks);
  assert.ok(Object.isFrozen(candidate.chunks));assert.ok(Object.values(candidate.chunks).every(Object.isFrozen));
  // Detached terrain is reused while actor fields and receipt sets remain distinct.
  assert.notEqual(candidate.entities,initial.entities);assert.equal(candidate.revision,i+1);
  r.advance(50);assert.deepEqual(candidate,restore(prepared.raw));
 }
 assert.equal(capturePendingPresentation({presentationSnapshot(){throw Error('allocation failed');}}),undefined);
});
