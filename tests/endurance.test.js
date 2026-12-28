import test from 'node:test';import assert from 'node:assert/strict';
import {EnduranceCapture,ENDURANCE_DURATION_MS} from '../.typed-build/game/endurance.js';
test('endurance capture preserves exact samples, gates, resource views and rejects short or interrupted runs',()=>{
 const c=new EnduranceCapture();c.start(0);for(let t=0;t<=ENDURANCE_DURATION_MS;t+=20){c.frame(t);c.simulation(1);if(t%1000===0)c.resources(1024,2,'frontier');}
 const r=c.stop(ENDURANCE_DURATION_MS,2048);assert.equal(r.complete,true);assert.equal(r.frame.samples,90000);assert.equal(r.frame.p95,20);assert.equal(r.budgets.frameP95.status,'pass');assert.equal(r.resources.status,'pass');assert.equal(r.resources.views.frontier.lastAllocations,2);
 const interrupted=new EnduranceCapture();interrupted.start(0);interrupted.frame(16);interrupted.interrupt();interrupted.frame(1800000);assert.equal(interrupted.stop(1800000,2048).complete,false);
 const short=new EnduranceCapture();short.start(0);short.frame(16);assert.equal(short.stop(100,2048).complete,false);
});
test('endurance captures slow frames without rounding or hiding them',()=>{
 const c=new EnduranceCapture();c.start(0);let t=0;for(let i=0;i<121;i++){c.frame(t);t+=34.01;c.simulation(5);}c.resources(4096,7,'classic');c.error();const r=c.stop(t,2048);
 assert.equal(r.budgets.frameP95.status,'fail');assert.equal(r.budgets.simulationP95.status,'fail');assert.equal(r.resources.status,'fail');assert.equal(r.errors,1);
});
test('JW354 endurance retains production failures even if preview passes',()=>{
 const c=new EnduranceCapture();c.start(0);let t=0;for(let i=0;i<=45000;i++){c.frame(t);t+=40;c.simulation(1);}
 const r=c.stop(ENDURANCE_DURATION_MS,2048);
 assert.equal(r.complete,true);assert.equal(r.previewBudgets.frameP95.status,'pass');assert.equal(r.budgets.frameP95.status,'fail');
 assert.equal(r.budgets.frameP95.observed,r.previewBudgets.frameP95.observed);
 assert.equal(r.budgets.frameP95.samples,r.previewBudgets.frameP95.samples);
});
