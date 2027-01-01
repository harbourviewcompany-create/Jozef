import test from 'node:test';
import assert from 'node:assert/strict';
import {launchQuery,rollingValleyLaunch} from '../.typed-build/game/adventure-profile.js';
test('only packaged bare solo root defaults to Rolling Valley',()=>{
 assert.ok(rollingValleyLaunch(launchQuery('/','',true),false));
 assert.equal(launchQuery('/','',false),'');
 for(const path of ['/shared','/setup','/pair'])assert.equal(launchQuery(path,'',true),'');
 for(const query of ['?play=classic','?play=valley','?frontier=0'])assert.equal(launchQuery('/',query,true),query);
});
