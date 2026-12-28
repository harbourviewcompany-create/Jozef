import test from 'node:test';
import assert from 'node:assert/strict';
import {committedMotion} from '../.typed-build/game/motion-commit.js';
const a={x:0,y:0,z:0},b={x:0,y:1,z:1},c={x:1,y:1,z:1};
test('one exact committed movement is admitted once and copies position values',()=>{
 const m=committedMotion(),from={...a},to={...b};
 m.publish(m.admission(),1,from,to,25);from.x=9;to.x=9;
 assert.deepEqual(m.take(1,b),{from:a,to:b,at:25});
 assert.equal(m.take(1,b),undefined);
});
test('mode/lifecycle invalidation rejects both pending and late durable publications',()=>{
 const m=committedMotion(),old=m.admission();m.publish(old,1,a,b,25);m.invalidate();
 assert.equal(m.take(1,b),undefined);
 m.publish(old,2,a,b,30);assert.equal(m.take(2,b),undefined);
 m.publish(m.admission(),3,a,b,35);assert.ok(m.take(3,b));
});
test('nonmovement, newer publications, wrong revisions and gravity retire old anchors',()=>{
 const m=committedMotion(),e=m.admission();
 for(const [f,t] of [[a,a],[a,c],[a,{...a,y:1}],[a,{...b,y:3}]]){
  m.publish(e,1,f,t,25);assert.equal(m.take(1,t),undefined);
 }
 m.publish(e,1,a,b,25);m.publish(undefined,2,b,b,30);assert.equal(m.take(1,b),undefined);
 m.publish(e,1,a,b,25);assert.equal(m.take(2,b),undefined);assert.equal(m.take(1,b),undefined);
 m.publish(e,1,a,b,25);assert.equal(m.take(1,c),undefined);
 m.publish(e,1,a,b,25);m.publish(e,2,b,c,30);assert.deepEqual(m.take(2,c),{from:b,to:c,at:30});
});
