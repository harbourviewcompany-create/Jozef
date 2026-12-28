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

test('3D avatar faces actual committed ground movement and turns via shortest arc',()=>{
 const actor=gait(),p={x:0,y:0,z:0};
 assert.equal(actor.sample(p,0,false).heading,-Math.PI/2);
 const south={...p,z:1};
 assert.equal(actor.sample(south,10,false).heading,-Math.PI/2);
 const mid=actor.sample(south,105,false).heading;
 assert.ok(mid>-Math.PI/2&&mid<0);
 assert.equal(actor.sample(south,210,false).heading,0);
 assert.equal(actor.sample(south,400,false).heading,0); // no movement, no turn
 const west={...south,x:-1};
 assert.equal(actor.sample(west,410,true).heading,-Math.PI/2);
 const north={...west,z:0};
 assert.equal(actor.sample(north,420,true).heading,Math.PI);
 const westAgain={...north,x:-2};
 actor.sample(westAgain,430,false);
 const wrap=actor.sample(westAgain,525,false).heading;
 assert.ok(wrap>Math.PI&&wrap<3*Math.PI/2);
 assert.equal(actor.sample(westAgain,700,false).heading,-Math.PI/2);
});
