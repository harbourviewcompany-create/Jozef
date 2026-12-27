import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {EventEmitter} from 'node:events';
import {initialize} from '../.typed-build/server/world.js';
import {archiver} from '../.typed-build/server/archiver.js';

async function until(check){
 for(let i=0;i<200;i++){if(check())return;await wait(25);}
 assert.fail('Timed out');
}

test('background archiver writes a backup without blocking the caller',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-archive-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const db=join(dir,'shared.sqlite'),root=join(dir,'backups'),id=initialize(db),errors=[];
 const archive=archiver(db,root,m=>errors.push(m));
 archive();archive();
 const folder=join(root,id);
 assert.equal(existsSync(folder),false);
 await until(()=>existsSync(folder)&&readdirSync(folder).some(n=>/^slot-\d+\.valley$/.test(n)));
 await wait(500);
 assert.deepEqual(errors,[]);
});

test('background archiver reports failure',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-archive-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const errors=[];
 archiver(join(dir,'missing.sqlite'),join(dir,'backups'),m=>errors.push(m))();
 await until(()=>errors.length===1);
});

test('synchronous worker creation failure releases running state and reports once',async()=>{
 const errors=[];let attempts=0;
 class FakeWorker extends EventEmitter{unref(){}}
 const archive=archiver('/unused/db','/unused/root',m=>errors.push(m),()=>{
  attempts++;
  if(attempts===1)throw Error('ERR_WORKER_LIMIT');
  const worker=new FakeWorker();
  queueMicrotask(()=>worker.emit('exit',0));
  return worker;
 });
 assert.doesNotThrow(()=>archive());
 assert.equal(attempts,1);assert.equal(errors.length,1);
 // A later scheduled run is not wedged in the running state.
 assert.doesNotThrow(()=>archive());
 await until(()=>attempts===2);
 await wait(20);
 assert.equal(errors.length,1);
});

test('overlapping backup requests coalesce into at most one follow-up run',async()=>{
 class FakeWorker extends EventEmitter{unref(){}}
 const workers=[];
 const archive=archiver('/unused/db','/unused/root',undefined,()=>{const w=new FakeWorker();workers.push(w);return w;});
 archive();archive();archive();
 assert.equal(workers.length,1);
 workers[0].emit('exit',0);
 assert.equal(workers.length,2);
 workers[1].emit('exit',0);
 assert.equal(workers.length,2);
});
