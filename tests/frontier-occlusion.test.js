import test from 'node:test';
import assert from 'node:assert/strict';
import {FrontierOcclusion} from '../.typed-build/game/frontier-occlusion.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
const S=1536;
class GL {
 ANY_SAMPLES_PASSED_CONSERVATIVE=1;QUERY_RESULT_AVAILABLE=2;QUERY_RESULT=3;
 created=[];deleted=[];active=null;ready=false;result=false;fail=false;
 createQuery(){const q={id:this.created.length,ready:this.ready,result:this.result};this.created.push(q);return q;}
 deleteQuery(q){assert.ok(!this.deleted.includes(q));this.deleted.push(q);}
 beginQuery(t,q){assert.equal(t,1);assert.equal(this.active,null);this.active=q;}
 endQuery(t){assert.equal(t,1);assert.ok(this.active);this.active=null;}
 getQueryParameter(q,p){if(this.fail)throw Error('query failure');return p===2?q.ready:q.result;}
}
const paint=(o,key='near',size=S*6)=>{const out=[];o.paint(key,0,size,(first,count)=>out.push([first,count]));return out;};
test('nonblocking bounded probes coalesce ordered proven-visible runs and invalidate every changed generation',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner);
 o.begin(['a',10,20]);assert.deepEqual(paint(o),[[0,S*6]]);o.begin(['a',10,20]);assert.deepEqual(paint(o),[[0,S*6]]);
 o.begin(['a',10,20]);assert.equal(paint(o).length,5);assert.equal(o.report().pending,4);assert.equal(owner.report().bytes,1024);
 o.begin(['a',10,20]);assert.deepEqual(paint(o),[[0,S*6]]);assert.equal(gl.created.length,4);
 gl.created.forEach((q,i)=>{q.ready=true;q.result=i%2===1;});
 o.begin(['a',10,20]);assert.deepEqual(paint(o),[[S,S],[3*S,S],[4*S,S],[5*S,S]]);assert.equal(o.report().omitted,2*S);assert.equal(o.report().pending,2);
 o.begin(['a',10,21]);assert.deepEqual(paint(o),[[0,S*6]]);assert.equal(o.report().omitted,0);assert.equal(owner.report().bytes,0);assert.equal(gl.deleted.length,6);
 o.dispose();o.dispose();assert.equal(owner.report().allocations,0);
});
test('malformed result, pending timeout, admission refusal and query error remain visible',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner);
 o.begin([1]);o.begin([1]);o.begin([1]);paint(o);
 for(const q of gl.created){q.ready=true;q.result='0';}
 o.begin([1]);paint(o);assert.equal(o.report().omitted,0);
 gl.fail=true;assert.throws(()=>o.begin([1]),/query failure/);o.invalidate();assert.equal(owner.report().bytes,0);
 gl.fail=false;o.begin([2]);o.begin([2]);o.begin([2]);paint(o);const initial=gl.created.length;
 for(let i=0;i<13;i++){o.begin([2]);paint(o);}
 assert.ok(gl.created.length<=initial+2);assert.equal(o.report().omitted,0);o.dispose();assert.equal(owner.report().bytes,0);
 const tiny=new RenderingResources(255),t=new FrontierOcclusion(gl,tiny);t.begin([1]);t.begin([1]);t.begin([1]);assert.deepEqual(paint(t),[[0,S*6]]);t.dispose();assert.equal(tiny.report().bytes,0);
});
test('a failed draw ends and retires query, preserves resource accounting and never marks hidden',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner);o.begin([1]);o.begin([1]);o.begin([1]);
 assert.throws(()=>o.paint('near',0,S*6,()=>{throw Error('draw fault');}),/draw fault/);
 assert.equal(gl.active,null);assert.equal(owner.report().bytes,0);assert.equal(o.report().omitted,0);o.dispose();
});

test('observed numeric query result zero is a proof without coercing other result types',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner);o.begin([1]);o.begin([1]);o.begin([1]);paint(o);
 [0,1,null,false].forEach((result,i)=>{gl.created[i].ready=true;gl.created[i].result=result;});
 o.begin([1]);paint(o);assert.equal(o.report().omitted,2*S);o.dispose();assert.equal(owner.report().bytes,0);
});

test('JW352 positive coarse queries refine in place only after coarse discovery, omit only proved zero children',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner,true),generation=['stable',1],size=S*3;
 const frame=()=>{o.begin(generation);return paint(o,'near',size);};
 assert.deepEqual(frame(),[[0,size]]);assert.deepEqual(frame(),[[0,size]]);
 assert.deepEqual(frame(),[[0,S],[S,S],[2*S,S]]);
 // Parent 0 has positive conservative result, parent 1 is fully hidden,
 // parent 2 has a malformed result and must never be subdivided.
 [1,0,null].forEach((result,i)=>{gl.created[i].ready=true;gl.created[i].result=result;});
 assert.deepEqual(frame(),[[0,S/2],[S/2,S/2],[2*S,S]]);
 assert.equal(o.report().refinements,1);assert.equal(o.report().omitted,S);
 assert.equal(o.report().pending,2);assert.equal(o.report().segments,4);
 assert.equal(owner.report().bytes,512);
 // Even with one child unresolved, all its input triangles stay drawable.
 gl.created[3].ready=true;gl.created[3].result=0;
 assert.deepEqual(frame(),[[S/2,S/2],[2*S,S]]);
 assert.equal(o.report().omitted,S+S/2);assert.equal(o.report().pending,1);
 gl.created[4].ready=true;gl.created[4].result=1;
 assert.deepEqual(frame(),[[S/2,S/2],[2*S,S]]);
 assert.equal(o.report().pending,0);assert.equal(owner.report().bytes,0);
 assert.equal(o.report().refinements,1);
 o.begin(['changed',1]);assert.deepEqual(paint(o,'near',size),[[0,size]]);assert.equal(o.report().omitted,0);
 o.dispose();assert.equal(owner.report().allocations,0);
});

test('JW352 bounded refinement never exceeds existing segment, in-flight or ownership budgets',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner,true);
 gl.ready=true;gl.result=1;
 const size=S*100,gen=['a'];
 for(let frame=0;frame<90;frame++){
  o.begin(gen);const pieces=paint(o,'near',size);
  assert.equal(pieces.reduce((n,[,count])=>n+count,0),size);
  let offset=0;for(const [first,count] of pieces){assert.equal(first,offset);offset+=count;}
  const report=o.report();
  assert.ok(report.segments<=128);assert.ok(report.pending<=4);assert.ok(owner.report().bytes<=1024);
 }
 assert.equal(o.report().segments,128);assert.equal(o.report().refinements,28);
 assert.equal(o.report().probes,156);assert.equal(o.report().pending,0);assert.equal(owner.report().bytes,0);
 o.dispose();assert.equal(gl.deleted.length,gl.created.length);
});

test('JW352 refinement pending queries retire on resize, failed child draw and disposal, without omissions',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner,true);
 gl.ready=true;gl.result=true;const size=S*2,gen=['view',390];
 for(let i=0;i<3;i++){o.begin(gen);paint(o,'near',size);}
 o.begin(gen);assert.throws(()=>o.paint('near',0,size,()=>{throw Error('child fault');}),/child fault/);
 assert.equal(o.report().omitted,0);assert.equal(gl.active,null);
 o.invalidate();assert.equal(owner.report().bytes,0);
 for(let i=0;i<4;i++){o.begin(gen);paint(o,'near',size);}
 assert.equal(o.report().pending,4);o.begin(['view',844]);assert.equal(owner.report().bytes,0);
 assert.deepEqual(paint(o,'near',size),[[0,size]]);o.dispose();assert.equal(gl.created.length,gl.deleted.length);
});

test('JW352 deterministic mixed coarse/child query oracle never drops any visible leaf across generations',()=>{
 let seed=123456789;const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner,true);
 for(let gen=0;gen<128;gen++){
  const n=2+next()%118,visible=Array.from({length:n*2},()=>next()%7<3),size=n*S;
  for(let frame=0;frame<48;frame++){
   for(const q of gl.created)if(!q.ready&&!gl.deleted.includes(q)&&next()%3!==0)q.ready=true;
   o.begin([gen]);
   const coverage=new Uint8Array(n*2);
   o.paint('near',0,size,(first,count)=>{
    assert.equal(first%(S/2),0);assert.equal(count%(S/2),0);
    const lo=first/(S/2),hi=(first+count)/(S/2);
    for(let k=lo;k<hi;k++){assert.equal(coverage[k],0);coverage[k]=1;}
    if(gl.active){const v=visible.slice(lo,hi).some(Boolean);gl.active.result=next()%9===0?null:v?1:0;}
   });
   for(let k=0;k<visible.length;k++)if(visible[k])assert.equal(coverage[k],1);
   const r=o.report();assert.equal(r.omitted,coverage.reduce((n,v)=>n+(v?0:S/2),0));assert.ok(r.segments<=128&&r.pending<=4&&owner.report().bytes<=1024);
  }
  o.invalidate();assert.equal(owner.report().bytes,0);
  gl.created=[];gl.deleted=[];
 }
 o.dispose();assert.equal(owner.report().allocations,0);
});

test('JW353 settled plans admit only exact resolved ordered ranges and invalidate stale proofs',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner,true),size=S*3;
 const step=()=>{o.begin(['stable']);return paint(o,'near',size);};
 step();step();step();assert.equal(o.settled('near',0,size),undefined);
 [1,0,1].forEach((r,i)=>{gl.created[i].ready=true;gl.created[i].result=r;});
 step();assert.equal(o.settled('near',0,size),undefined);
 gl.created.slice(3).forEach((q,i)=>{q.ready=true;q.result=i%2===0?1:0;});
 step();const plan=o.settled('near',0,size);
 assert.deepEqual(plan,{spans:[{first:0,count:S/2},{first:2*S,count:S/2}],omitted:2*S});
 assert.equal(o.settled('near',0,size-3),undefined);
 const epoch=o.epoch;o.begin(['changed']);assert.ok(o.epoch>epoch);assert.equal(o.settled('near',0,size),undefined);o.dispose();assert.equal(owner.report().bytes,0);
});

test('JW423 compact planning is bypassed before discovery and immediately after invalidation',()=>{
 const gl=new GL(),owner=new RenderingResources(),o=new FrontierOcclusion(gl,owner);
 for(let i=0;i<3;i++){o.begin([1]);assert.equal(o.canCompact,false);if(i<2)paint(o);}
 paint(o);assert.equal(o.canCompact,true);
 o.begin([2]);assert.equal(o.canCompact,false);assert.equal(owner.report().bytes,0);
 o.dispose();assert.equal(o.canCompact,false);
});
