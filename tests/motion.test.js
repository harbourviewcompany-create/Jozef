import test from 'node:test';
import assert from 'node:assert/strict';
import {gait} from '../.typed-build/game/motion.js';
test('walk cycle follows actual steps, settles at rest and respects reduced motion',()=>{
 const actor=gait();
 const p=x=>Object.freeze({x,y:0,z:0});
 assert.equal(actor.sample(p(0),0,false).moving,false);
 assert.equal(actor.sample(p(-1),10,false).facing,-1);
 assert.equal(actor.sample(p(-1),105,false).swing,-1);
 assert.equal(actor.sample(p(-1),210,false).moving,false);
 assert.equal(actor.sample(p(10),215,false).moving,false);
 assert.equal(actor.sample(p(11),250,true).swing,0);
});
