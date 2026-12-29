import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join as pathJoin} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {initialize,openAuthority} from '../.typed-build/server/world.js';
import {stream} from '../.typed-build/server/stream.js';
import {join} from '../.typed-build/game/shared.js';

// Deterministic asynchronous IDB/XHR boundary model. Real queue implementation,
// real authority, real reply decoder, controlled transaction completion only.
test('suspension during verified receipt finalization cannot reconnect a stale poll',async t=>{
 const dir=mkdtempSync(pathJoin(tmpdir(),'jw375-client-')),dbPath=pathJoin(dir,'world');initialize(dbPath);
 const host=openAuthority(dbPath,()=>0,()=>0);const frame=stream();
 const doc=new EventTarget();doc.hidden=false;const win=new EventTarget();
 const nav={onLine:true};const timers=new Map();let nextTimer=0;
 win.setTimeout=fn=>{const id=++nextTimer;timers.set(id,fn);return id;};
 const originalClear=globalThis.clearTimeout;const originals=new Map();
 function set(name,value){originals.set(name,Object.getOwnPropertyDescriptor(globalThis,name));Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});}
 const views=[],states=[],calls=[];let raw,holdFinish=false,releaseFinish;
 const database={transaction(_table,mode){
  const tx={objectStore(){return {get(){const req={};queueMicrotask(()=>{
   req.result=raw;req.onsuccess();
   if(holdFinish&&mode==='readwrite'){holdFinish=false;releaseFinish=()=>tx.oncomplete();}
   else queueMicrotask(()=>tx.oncomplete());
  });return req;},put(value){raw=value;},delete(){raw=undefined;}};},abort(){tx.onabort();}};return tx;
 }};
 const factory={open(){const req={result:database};queueMicrotask(()=>req.onsuccess());return req;}};
 class XHR{
  open(_method,path){this.responseURL='http://127.0.0.1:9876'+path;}
  setRequestHeader(name,value){if(name==='X-Valley-View')this.cursor=value;}
  send(body){const action=JSON.parse(body);calls.push(action);const {raw,...meta}=host.sync('p1',action??undefined);this.status=200;this.responseText=JSON.stringify({...meta,frame:frame(raw,'p1',this.cursor)});if(action)holdFinish=true;queueMicrotask(()=>this.onload?.());}
  abort(){this.onabort?.();}
 }
 let opened=0,closed=0,source;
 class SSE{constructor(){opened++;source=this;}close(){closed++;}}
 win.EventSource=SSE;
 set('window',win);set('document',doc);set('navigator',nav);set('indexedDB',factory);set('XMLHttpRequest',XHR);set('EventSource',SSE);
 set('location',{origin:'http://127.0.0.1:9876',hash:'',pathname:'/shared',search:''});set('sessionStorage',{getItem:()=>null,removeItem(){}});
 set('clearTimeout',id=>{if(timers.has(id))timers.delete(id);else if(typeof id==='object')originalClear(id);});
 t.after(()=>{for(const [k,v] of originals){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k];}host.close();rmSync(dir,{recursive:true,force:true});});
 async function until(predicate){for(let n=0;n<100&&!predicate();n++)await wait(1);assert.ok(predicate());}
 const submit=await join((_actor,state)=>views.push(state.revision),s=>states.push(s));
 assert.equal(opened,1);assert.deepEqual(views,[0]);
 submit({type:'move',dx:-1,dz:0});await until(()=>releaseFinish!==undefined);
 assert.equal(calls.filter(Boolean).length,1);assert.equal(raw,undefined); // durable queue mutation completed, callback delayed
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(closed,1);
 const count=views.length,statusCount=states.length;releaseFinish();await wait(5);
 assert.equal(views.length,count);assert.equal(states.length,statusCount);assert.equal(opened,1);
 doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
 await until(()=>opened===2);assert.equal(views.at(-1),1);assert.equal(states.at(-1),'Connected · Player 1');
 assert.equal(calls.filter(Boolean).length,1);assert.equal(raw,undefined);
 // A failed event stream is closed, stale messages ignored, and the existing
 // HTTP polling loop alone reconnects it.
 const stale=source.onmessage;source.onerror();assert.equal(closed,2);assert.equal(source.onerror,null);
 const beforeCalls=calls.length;stale();assert.equal(calls.length,beforeCalls);
 const [id,run]=timers.entries().next().value;timers.delete(id);run();await until(()=>opened===3);
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
});
