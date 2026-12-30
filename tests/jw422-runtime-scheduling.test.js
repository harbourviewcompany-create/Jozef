import test from 'node:test';
import assert from 'node:assert/strict';
import {elapsedClock,separateRuntimeTasks} from '../.typed-build/game/runtime-scheduling.js';

test('JW422 independent clocks discard hidden/paused time without rewinding',()=>{
 const clock=elapsedClock();
 assert.equal(clock.sample(100,true),0);
 assert.equal(clock.sample(125,true),25);
 assert.equal(clock.sample(170,false),0);
 assert.equal(clock.sample(5000,true),0);
 assert.equal(clock.sample(5050,true),50);
 clock.reset();
 assert.equal(clock.sample(10000,true),0);
 assert.equal(clock.sample(10001,true),1);
});

test('JW422 simulation and checkpoint tasks run independently and retire stale callbacks',()=>{
 let n=0,simulation=0,checkpoint=0;
 const timers=new Map(),canceled=[];
 const tasks=separateRuntimeTasks({schedule(delay,work){timers.set(++n,{delay,work});return n;},cancel(handle){canceled.push(handle);timers.delete(handle);}},()=>simulation++,()=>checkpoint++);
 const fire=delay=>{const entry=[...timers].find(([,v])=>v.delay===delay);assert.ok(entry);timers.delete(entry[0]);entry[1].work();};
 tasks.start();tasks.start();
 assert.equal(timers.size,2);
 fire(25);fire(25);
 assert.equal(simulation,2);assert.equal(checkpoint,0);
 fire(100);assert.equal(checkpoint,1);assert.equal(timers.size,2);
 const stale=[...timers.values()].map(x=>x.work);
 tasks.stop();assert.equal(timers.size,0);assert.equal(canceled.length,2);
 tasks.start();stale.forEach(callback=>callback());
 assert.equal(timers.size,2);assert.equal(simulation,2);assert.equal(checkpoint,1);
 fire(25);fire(100);
 assert.equal(simulation,3);assert.equal(checkpoint,2);
 tasks.stop();assert.equal(timers.size,0);
});
