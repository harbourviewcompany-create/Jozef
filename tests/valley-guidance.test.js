import test from 'node:test';
import assert from 'node:assert/strict';
import {missingMaterials,valleyDirection} from '../.typed-build/game/valley-guidance.js';
test('guidance reports only outstanding materials, including shared grain',()=>{
 const cost={dirt:2,stone:1,grain:3};
 assert.equal(missingMaterials(cost,{dirt:1,stone:5,grain:1}),'1 earth and 2 barley');
 assert.equal(missingMaterials(cost,cost),'');
});
test('guidance uses canonical compass directions and elevation',()=>{
 assert.equal(valleyDirection({x:2,y:0,z:3},{x:0,y:2,z:4}),'2 west · 1 south · 2 up');
 assert.equal(valleyDirection({x:0,y:0,z:0},{x:0,y:0,z:0}),'At the marker');
});
