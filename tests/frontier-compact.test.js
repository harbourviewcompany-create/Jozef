import test from 'node:test';
import assert from 'node:assert/strict';
import {FrontierCompact} from '../.typed-build/game/frontier-compact.js';
import {RenderingResources} from '../.typed-build/game/render-resources.js';
class GL{
 ELEMENT_ARRAY_BUFFER=4; COPY_READ_BUFFER=1; COPY_WRITE_BUFFER=2; STATIC_DRAW=3; NO_ERROR=0;
 bound=new Map(); buffers=[]; deleted=[]; error=0; fail=false;
 createBuffer(){const b={bytes:undefined};this.buffers.push(b);return b;}
 deleteBuffer(b){assert.ok(!this.deleted.includes(b));this.deleted.push(b);}
 bindBuffer(t,b){this.bound.set(t,b);}
 bufferData(t,n){this.bound.get(t).bytes=new Uint8Array(n);}
 copyBufferSubData(r,w,from,to,n){if(this.fail){this.error=1;return;}this.bound.get(w).bytes.set(this.bound.get(r).bytes.subarray(from,from+n),to);}
 getError(){const e=this.error;this.error=0;return e;}
}
const spans=[{first:0,count:3},{first:6,count:3},{first:15,count:6}];
test('JW353 copies exact source index bytes in order, one build per frame, and retires on generation change',()=>{
 const gl=new GL(),owner=new RenderingResources(),c=new FrontierCompact(gl,owner),source={bytes:Uint8Array.from({length:64},(_,i)=>i)};
 c.begin(1);const entry=c.build('terrain',source,2,spans,9);
 assert.ok(entry);assert.equal(gl.bound.get(gl.ELEMENT_ARRAY_BUFFER),source);assert.equal(entry.count,12);assert.equal(entry.omitted,9);
 assert.deepEqual([...entry.buffer.bytes],[...source.bytes.slice(0,6),...source.bytes.slice(12,18),...source.bytes.slice(30,42)]);
 assert.equal(c.build('decor',source,2,spans,9),undefined);assert.equal(owner.report().bytes,24);
 assert.equal(c.lookup('terrain'),entry);c.hit();assert.equal(c.report().hits,1);assert.equal(c.report().savedDraws,2);
 c.begin(2);assert.equal(c.lookup('terrain'),undefined);assert.equal(owner.report().bytes,0);assert.equal(gl.deleted.length,1);
 c.dispose();c.dispose();assert.equal(owner.report().allocations,0);
});
test('JW353 insufficient memory, unprofitable, invalid or failing copy preserves original fallback and ownership',()=>{
 const gl=new GL(),source={bytes:new Uint8Array(64)},owner=new RenderingResources(24),c=new FrontierCompact(gl,owner);
 c.begin(1);assert.equal(c.build('tiny',source,2,spans.slice(0,2),0),undefined);
 assert.equal(c.build('unordered',source,2,[...spans].reverse(),0),undefined);
 gl.fail=true;assert.equal(c.build('fault',source,2,spans,9),undefined);assert.equal(owner.report().bytes,0);
 c.begin(1);gl.fail=false;assert.equal(c.build('fault',source,2,spans,9),undefined);
 assert.ok(c.build('ok',source,2,spans,9));c.begin(1);
 assert.equal(c.build('denied',source,2,spans,9),undefined);
 c.dispose();assert.equal(owner.report().bytes,0);assert.equal(gl.buffers.length,gl.deleted.length);
});
