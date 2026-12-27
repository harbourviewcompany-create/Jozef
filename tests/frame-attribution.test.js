import test from 'node:test';
import assert from 'node:assert/strict';
import {FrameAttribution,FRAME_ATTRIBUTION_CAPACITY} from '../.typed-build/game/frame-attribution.js';
test('frame tail is attributed to prior callback, including cold reconstruction and idle intervals',()=>{
 const t=new FrameAttribution();t.transition();t.begin(0,1);t.simulation(2);t.rendererBegin(4);t.rendererEnd(84);t.geometry(2);t.draw(82,'frontier');t.finish(86);
 t.begin(100,101);t.simulation(1);t.finish(102);t.begin(116,117);t.finish(118);
 const [cold,idle]=t.report().samples;
 assert.deepEqual(cold,{intervalMs:100,callbackMs:85,simulationMs:2,drawMs:82,rendererMs:80,backend:'frontier',geometryRebuilds:2,transition:true,unattributedMs:15});
 assert.equal(idle.intervalMs,16);assert.equal(idle.backend,'none');assert.equal(idle.callbackMs,1);assert.equal(idle.unattributedMs,15);
 t.interrupt();t.begin(30000,30001);t.finish(30002);t.begin(30016,30017);
 assert.equal(t.report().count,3);assert.equal(t.report().samples.at(-1).intervalMs,16);
});
test('trace holds bounded ordered window, retains every ordinary interval, and reports interrupted callback honestly',()=>{
 const t=new FrameAttribution();
 for(let i=0;i<FRAME_ATTRIBUTION_CAPACITY+20;i++){t.begin(i*10,i*10);if(i!==FRAME_ATTRIBUTION_CAPACITY+18)t.finish(i*10+2);}
 const r=t.report();assert.equal(r.count,FRAME_ATTRIBUTION_CAPACITY+19);assert.equal(r.samples.length,FRAME_ATTRIBUTION_CAPACITY);
 assert.equal(r.samples.at(-1).callbackMs,null);assert.equal(r.samples.at(-1).unattributedMs,null);
 assert.ok(r.samples.every(s=>s.intervalMs===10));
 r.samples[0].intervalMs=99;assert.equal(t.report().samples[0].intervalMs,10);
});
