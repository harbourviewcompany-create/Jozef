import test from 'node:test';
import assert from 'node:assert/strict';
import {preferHardware3D} from '../.typed-build/game/graphics-preference.js';
test('touch-first graphics prefer GPU; saved choices and compatibility links win',()=>{
 assert.equal(preferHardware3D(null,null,true,5),true);
 assert.equal(preferHardware3D(null,null,false,5),false);
 assert.equal(preferHardware3D(null,null,true,0),false);
 assert.equal(preferHardware3D(null,null,false,0,'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'),true);
 assert.equal(preferHardware3D('0',null,false,0,'iPhone'),false);
 assert.equal(preferHardware3D(null,'false',false,0,'iPhone'),false);
 assert.equal(preferHardware3D(null,'false',true,5),false);
 assert.equal(preferHardware3D(null,'true',false,0),true);
 assert.equal(preferHardware3D('0','true',true,5),false);
 assert.equal(preferHardware3D('1','false',false,0),true);
});
