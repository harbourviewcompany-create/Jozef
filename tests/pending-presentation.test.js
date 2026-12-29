import test from 'node:test';
import assert from 'node:assert/strict';
import {pendingPresentation} from '../.typed-build/game/pending-presentation.js';
import {committedMotion} from '../.typed-build/game/motion-commit.js';
import {gait} from '../.typed-build/game/motion.js';
import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../.typed-build/packages/world-kernel/physical.js';

test('pending command retains already observed authoritative physics, not stale checkpoint or speculative state',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();
 const issue=(id,dz)=>r.dispatchPrepared({type:'move',actor:'p1',id,revision:r.revision,dx:0,dz});
 issue('up',1);const returned=issue('down',-1);
 const checkpoint=restore(returned.raw);
 assert.deepEqual(checkpoint.entities.p1.position,{x:0,y:1,z:0});
 r.advance(200);
 const prior=r.presentationSnapshot(),origin=r.actorPosition('p1'),revision=r.revision;
 assert.deepEqual(origin,{x:0,y:0,z:0});
 const v=pendingPresentation(),motion=committedMotion(),pose=gait(),reference=gait();
 pose.sample(origin,100,false);reference.sample(origin,100,false);
 const next=issue('new-up',1),durable=restore(next.raw);
 v.begin(0,revision,prior);
 assert.equal(v.select(checkpoint),prior);
 assert.notDeepEqual(v.select(checkpoint).entities.p1.position,durable.entities.p1.position);
 assert.deepEqual(v.select(checkpoint).entities.p1.position,origin);
 // Before durable finalization a browser frame must retain the same logical
 // origin, not the old checkpoint which would suppress the next receipt anchor.
 pose.sample(v.select(checkpoint).entities.p1.position,115,false);
 reference.sample(checkpoint.entities.p1.position,115,false);
 v.retire();
 assert.equal(v.select(durable),durable);
 const epoch=motion.admission();
 motion.publish(epoch,next.revision,origin,durable.entities.p1.position,120);
 assert.deepEqual(reference.sample(durable.entities.p1.position,140,false,motion.take(next.revision,durable.entities.p1.position)).visual,origin);
 motion.publish(epoch,next.revision,origin,durable.entities.p1.position,120);
 const sample=pose.sample(v.select(durable).entities.p1.position,140,false,motion.take(next.revision,durable.entities.p1.position));
 assert.ok(sample.visual.z>0&&sample.visual.z<1);
});
test('one pending observation is bounded, cannot be replaced by later speculative snapshots and retires on publication or interruption',()=>{
 const r=new Runtime(createPhysicalWorld(17));r.start();const before=r.presentationSnapshot();
 const v=pendingPresentation();
 const move=r.dispatchPrepared({type:'move',actor:'p1',id:'move',revision:r.revision,dx:0,dz:1});
 const after=restore(move.raw);
 v.begin(0,before.revision,before);
 v.begin(1,after.revision,after);
 assert.equal(v.select(before),before);
 v.retire();
 assert.equal(v.select(after),after);
 // A stale prior revision cannot replace the committed authority.
 v.begin(0,after.revision,before);assert.equal(v.select(after),after);
 // Interruption and failure use the same deterministic retirement.
 v.begin(0,before.revision,before);v.retire();assert.equal(v.select(after),after);
});
