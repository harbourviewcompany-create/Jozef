import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,readdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {initialize,openAuthority,verifiedRecord} from '../.typed-build/server/world.js';
import {acquireCloudBackup,collectCloudExport,httpsExportTransport} from '../.typed-build/server/cloud-backup.js';

function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'jw373-')),spool=join(dir,'spool');mkdirSync(spool,{mode:0o700});
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const path=join(dir,'world'),world=initialize(path),host=openAuthority(path,()=>0,()=>0);
 for(let sequence=1;sequence<=130;sequence++)
  assert.equal(host.sync('p1',{version:2,world,expectedActor:'p1',sequence,revision:sequence-1,action:{type:'move',dx:sequence%2?-1:1,dz:0}}).result,'accepted');
 host.close();
 const db=new DatabaseSync(path,{readOnly:true}),row=db.prepare('SELECT body,checksum FROM world WHERE slot=1').get(),
 history=db.prepare('SELECT revision,event FROM chronicle ORDER BY revision').all(),terrain=db.prepare('SELECT coord,body,digest FROM terrain ORDER BY coord').all();db.close();
 const manifest={row,history:history.length,terrain:terrain.length};
 const response=value=>Response.json(value);
 const transport=async(action,fields)=>action==='export-start'?response(manifest):fields.kind==='history'?
  response(history.filter(r=>r.revision>fields.after).slice(0,128)):response(terrain.filter(r=>r.coord>fields.after).slice(0,16));
 return {world,spool,manifest,transport,response,history};
}
test('bounded acquisition verifies multi-page history and deduplicates without pruning at capacity',async t=>{
 const f=fixture(t);
 await assert.rejects(acquireCloudBackup(f.spool,f.world,f.transport,1),/capacity/);
 assert.deepEqual(readdirSync(f.spool),[]);
 const r=await acquireCloudBackup(f.spool,f.world,f.transport,10*1024*1024);
 assert.equal(r.created,true);assert.equal(r.metrics.history,130);assert.equal(r.metrics.pages,2);
 const file=join(f.spool,r.filename),saved=readFileSync(file);
 assert.equal(verifiedRecord(file,f.world).p1.sequence,130);
 const repeat=await acquireCloudBackup(f.spool,f.world,f.transport,statSync(file).size);
 assert.equal(repeat.created,false);assert.equal(repeat.filename,r.filename);assert.deepEqual(readFileSync(file),saved);
 assert.deepEqual(readdirSync(f.spool),[r.filename]);
 await assert.rejects(acquireCloudBackup(f.spool,f.world,f.transport,1),/capacity/);
 assert.deepEqual(readFileSync(file),saved);
 writeFileSync(file,'corrupt');
 await assert.rejects(acquireCloudBackup(f.spool,f.world,f.transport,10*1024*1024),/changed/);
});
test('remote mismatch, oversized response, malformed pages and changed snapshot never publish',async t=>{
 const f=fixture(t),run=(transport,world=f.world,budget=128*1024*1024)=>acquireCloudBackup(f.spool,world,transport,10*1024*1024,budget);
 await assert.rejects(run(f.transport,'wrong'),/Wrong export world/);
 await assert.rejects(run(f.transport,f.world,10),/byte budget/);
 await assert.rejects(run(async(action,fields)=>action==='export-page'?Response.json([]):f.transport(action,fields)),/Incomplete/);
 await assert.rejects(run(async(action,fields)=>action==='export-page'?Response.json([...f.history.slice(0,127),f.history[0]]):f.transport(action,fields)),/cursor/);
 let calls=0;
 await assert.rejects(run(async(action,fields)=>action==='export-start'&&++calls===2?Response.json({...f.manifest,history:131}):f.transport(action,fields)),/World changed/);
 assert.deepEqual(readdirSync(f.spool),[]);
});
test('spool rejects overlap and crash residue, no acquisition keys or remote writes',async t=>{
 const f=fixture(t);let release;
 const wait=new Promise(resolve=>{release=resolve;});
 const pending=acquireCloudBackup(f.spool,f.world,async(action,fields)=>{await wait;return f.transport(action,fields);},10*1024*1024);
 await assert.rejects(acquireCloudBackup(f.spool,f.world,f.transport,10*1024*1024),/EEXIST/);release();await pending;
 writeFileSync(join(f.spool,'abandoned.pending'),'left');
 await assert.rejects(acquireCloudBackup(f.spool,f.world,f.transport,10*1024*1024),/unreviewed/);
 assert.throws(()=>httpsExportTransport('http://example.invalid','secret'),/HTTPS/);
 assert.throws(()=>httpsExportTransport('https://example.invalid/path','secret'),/exact/);
});
test('stream budget aborts an oversized chunk without publishing',async t=>{
 const f=fixture(t);let cancelled=false;
 const huge=()=>Promise.resolve(new Response(new ReadableStream({start(controller){controller.enqueue(new Uint8Array(1200));},cancel(){cancelled=true;}})));
 await assert.rejects(collectCloudExport(huge,f.world,1024),/byte budget/);
 assert.equal(cancelled,true);
});

test('acquisition refuses unrelated corrupt retained exports before contacting remote',async t=>{
 const f=fixture(t),name='a'.repeat(64)+'.valley';writeFileSync(join(f.spool,name),'corrupt');
 let called=false;
 await assert.rejects(acquireCloudBackup(f.spool,f.world,async(...args)=>{called=true;return f.transport(...args);},1024*1024),/changed/);
 assert.equal(called,false);assert.deepEqual(readdirSync(f.spool),[name]);
});
