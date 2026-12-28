import test from 'node:test';
import assert from 'node:assert/strict';
import {MovementLatency} from '../.typed-build/game/movement-latency.js';
const p=(x,z=0)=>({x,y:0,z});
function record(t,i,start,delay=50,dir=1){
 t.accept('m'+i,i,start,dir,0);t.commit('m'+i,i,start+10,p(dir));
 assert.equal(t.frame(i,start+11,p(0)),undefined);
 assert.equal(t.frame(i,start+delay,p(dir*.2)),i);
}
test('does not count admission, durable receipt, zero-motion interpolated frame or wrong-direction pose as submission',()=>{
 const t=new MovementLatency();
 t.accept('a',1,10,1,0);t.commit('a',1,20,p(1));
 assert.equal(t.frame(0,25,p(0)),undefined);
 assert.equal(t.frame(1,26,p(0)),undefined);
 assert.equal(t.frame(1,27,p(-.1)),undefined);
 assert.equal(t.report().samples,0);
 assert.equal(t.frame(1,70,p(.1)),1);
 assert.equal(t.report().p95,60);assert.equal(t.report().durableP95,10);assert.equal(t.report().pending,0);
 assert.equal(t.frame(1,75,p(1)),undefined);
});
test('120 actual matching directed submissions enforce unchanged 100ms limit',()=>{
 const pass=new MovementLatency(),fail=new MovementLatency();
 for(let i=1;i<=120;i++){record(pass,i,i*200,50,i%2?1:-1);record(fail,i,i*200,101);}
 assert.equal(pass.report().budget.status,'pass');assert.equal(fail.report().budget.status,'fail');
 assert.equal(pass.report().samples,120);assert.equal(pass.report().budget.limit,100);
});
test('coalesced, interrupted, capacity overflow and invalid clocks remain explicit, never a passing sample set',()=>{
 const t=new MovementLatency();for(let i=1;i<=120;i++)record(t,i,i*200);
 t.accept('a',121,24500,1,0);t.commit('a',121,24510,p(1));
 assert.equal(t.frame(122,24520,p(1)),undefined);
 t.accept('b',123,24700,1,0);t.interrupt();
 t.accept('c',124,24800,1,0);t.commit('c',124,24790,p(1));
 for(let i=0;i<65;i++)t.accept('q'+i,125+i,25000+i,1,0);
 t.reject();t.forward();
 const a=t.report();assert.equal(a.coalesced,1);assert.equal(a.interrupted,1);assert.equal(a.invalid,1);
 assert.equal(a.overflow,1);assert.equal(a.pending,64);assert.equal(a.rejected,1);assert.equal(a.forwarded,1);assert.equal(a.budget.status,'incomplete');
 assert.equal(a.accepted,a.submitted+a.pending+a.coalesced+a.interrupted+a.overflow+a.invalid);
});
test('sample storage stays bounded and loss of a committed frame is not hidden',()=>{
 const t=new MovementLatency();
 for(let i=1;i<=600;i++)record(t,i,i*200,50);
 assert.equal(t.report().samples,512);assert.equal(t.report().submitted,600);
 t.accept('last',601,121000,1,0);t.commit('last',601,121010,p(1));t.interrupt();
 assert.equal(t.report().budget.status,'incomplete');assert.equal(t.report().interrupted,1);
});
test('reversal requires new progress relative to the last submitted pose, not merely a pose short of the origin',()=>{
 const t=new MovementLatency();
 t.frame(1,20,p(.7)); // previous step toward x=1 has not finished
 t.accept('reverse',2,30,-1,0);t.commit('reverse',2,40,p(0));
 assert.equal(t.frame(2,50,p(.7)),undefined);
 assert.equal(t.frame(2,60,p(.71)),undefined);
 assert.equal(t.frame(2,70,p(.69)),2);
 assert.equal(t.report().p95,40);
});
