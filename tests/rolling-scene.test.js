import test from 'node:test';
import assert from 'node:assert/strict';
import {rollingSceneStats,rollingSceneVisible} from '../tools/rolling-scene.mjs';
test('opening visual certificate rejects a black, HUD-only or uniform clear scene',()=>{
 const black=new Array(48*64*3).fill(0),hud=black.slice();
 for(let i=0;i<100;i++)hud[i*3]=i+100;
 for(const pixels of [black,hud,new Array(48*64*3).fill(120)])
  assert.equal(rollingSceneVisible(rollingSceneStats(pixels)),false);
 const scene=black.map((_,i)=>32+i%173);
 assert.equal(rollingSceneVisible(rollingSceneStats(scene)),true);
});
