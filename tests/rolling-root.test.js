import test from 'node:test';
import assert from 'node:assert/strict';
import {launchQuery,rollingValleyLaunch} from '../.typed-build/game/adventure-profile.js';
test('packaged solo root and index entry default to Rolling Valley despite transport or tracking queries',()=>{
 for(const path of ['/','/index.html'])for(const query of ['','?utm_source=chatgpt.com','?_vercel_share=example&source=app','?offline=1&profile=1','?traceFrames=1&endurance=1','?unknown=hello%20world']){
  const result=launchQuery(path,query,true),params=new URLSearchParams(result);
  assert.ok(rollingValleyLaunch(result,false),path+query);
  for(const [key,value] of new URLSearchParams(query))assert.equal(params.get(key),value);
 }
});
test('explicit worlds, engine selectors, shared/setup routes and unpackaged links are unchanged',()=>{
 for(const path of ['/shared','/setup','/pair','/shared/','/other'])for(const query of ['','?utm_source=chatgpt.com','?play=valley'])assert.equal(launchQuery(path,query,true),query);
 for(const path of ['/','/index.html'])for(const query of ['?play=classic','?play=valley','?frontier=0','?terrain=voxel','?geography=legacy','?locomotion=0','?schedule=legacy','?play=valley&terrain=surface&geography=rolling&utm_source=chatgpt.com']){
  assert.equal(launchQuery(path,query,true),query);assert.equal(launchQuery(path,query,false),query);
 }
 assert.equal(launchQuery('/','',false),'');
 assert.equal(launchQuery('/','?utm_source=chatgpt.com',false),'?utm_source=chatgpt.com');
});
