import test from 'node:test';
import assert from 'node:assert/strict';
import {devices} from '../.typed-build/server/devices.js';

test('one client\'s failed guesses do not lock out another',()=>{
 let time=1000;
 const access=devices(':memory:',()=>time);
 for(let i=0;i<6;i++)access.setupFailed('203.0.113.9');
 assert.equal(access.setupAllowed('203.0.113.9'),false);
 assert.equal(access.setupAllowed('198.51.100.4'),true);
 time+=300001;
 assert.equal(access.setupAllowed('203.0.113.9'),true);
 access.close();
});
