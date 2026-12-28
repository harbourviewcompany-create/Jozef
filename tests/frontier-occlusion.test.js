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
