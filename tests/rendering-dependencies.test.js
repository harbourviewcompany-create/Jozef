import test from 'node:test';
import assert from 'node:assert/strict';
import {RenderingDependencies} from '../.typed-build/packages/presentation/dependencies.js';

test('dependency graph rejects cycles and missing parents',()=>{
 assert.throws(()=>new RenderingDependencies({a:['b'],b:['a']}),/cycle/);
 assert.throws(()=>new RenderingDependencies({a:['missing']}),/Unknown/);
});
test('diamond invalidation is deterministic, monotonic and isolated',()=>{
 const g=new RenderingDependencies({root:[],left:['root'],right:['root'],output:['left','right'],unrelated:[]});
 const calls=[];
 g.execute(['output','unrelated'],id=>calls.push(id));
 assert.deepEqual(calls,['root','left','right','output','unrelated']);
 const token={};
 assert.equal(g.observe('root',[token]),true);
 const revision=g.revision('root');
 for(const id of ['left','right','output'])assert.equal(g.revision(id),revision);
 assert.equal(g.isDirty('unrelated'),false);
 assert.equal(g.observe('root',[token]),false);
 calls.length=0;g.execute(['output'],id=>calls.push(id));
 assert.deepEqual(calls,['root','left','right','output']);
 assert.equal(g.observe('root',[{}]),true);
 assert.ok(g.revision('root')>revision);
});
test('failed rebuild remains dirty and retries in dependency order',()=>{
 const g=new RenderingDependencies({source:[],surface:['source']});
 assert.throws(()=>g.execute(['surface'],id=>{if(id==='source')throw Error('failure');}),/failure/);
 assert.equal(g.isDirty('source'),true);assert.equal(g.isDirty('surface'),true);
 const calls=[];g.execute(['surface'],id=>calls.push(id));
 assert.deepEqual(calls,['source','surface']);
 assert.equal(g.isDirty('surface'),false);
});
test('mid-rebuild invalidation cannot certify stale output',()=>{
 const g=new RenderingDependencies({source:[],surface:['source']});
 assert.throws(()=>g.execute(['surface'],id=>{if(id==='surface')g.invalidate('source');}),/changed during/);
 assert.equal(g.isDirty('source'),true);assert.equal(g.isDirty('surface'),true);
});

test('terminal dependency disposal is idempotent and rejects stale use and mid-build disposal',()=>{
 const g=new RenderingDependencies({source:[],surface:['source']});
 assert.throws(()=>g.execute(['surface'],()=>g.dispose()),/during execution/);
 g.execute(['surface'],()=>{});g.dispose();g.dispose();
 assert.throws(()=>g.observe('source',[{}]),/disposed/);assert.throws(()=>g.execute(['surface'],()=>{}),/disposed/);assert.throws(()=>g.order(),/disposed/);
});
