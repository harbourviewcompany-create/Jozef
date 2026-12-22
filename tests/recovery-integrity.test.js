import test from 'node:test';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {initialize,openAuthority,backup,recover,verifiedRecord} from '../.typed-build/server/world.js';
import {digest} from '../.typed-build/server/history.js';

import {Runtime} from '../.typed-build/packages/runtime/index.js';
import {restore} from '../.typed-build/packages/runtime/snapshot.js';
import {playerCommand} from '../.typed-build/server/actions.js';

function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'valley-verification-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const db=join(dir,'world'),archive=join(dir,'archive'),dest=join(dir,'recovered');
 const world=initialize(db);
 const genesis=join(dir,'genesis');
 backup(db,genesis);
 let now=0;
 const a=openAuthority(db,()=>now,()=>0);
 const move=(actor,dx)=>({version:2,world,expectedActor:actor,revision:0,sequence:1,action:{type:'move',dx,dz:0}});
 try{
  assert.equal(a.sync('p1',move('p1',-1)).result,'accepted');
  now=150;
  assert.equal(a.sync('p2',move('p2',1)).result,'accepted');
 }finally{a.close();}
 backup(db,archive);
 function change(edit){
  const row=JSON.parse(readFileSync(archive,'utf8')),record=JSON.parse(row.body);
  edit(record);
  const body=JSON.stringify(record);
  writeFileSync(archive,JSON.stringify({body,checksum:digest(body)}));
 }
 return {archive,genesis,world,dest,move,change};
}

test('truncated archive is rejected by verification and leaves restore path reusable',t=>{
 const {archive,world,dest,change}=fixture(t);
 const saved=readFileSync(archive);
 change(record=>{delete record.events;});
 assert.throws(()=>recover(archive,dest,world),/history/i);
 assert.equal(existsSync(dest),false);
 assert.equal(existsSync(dest+'.id'),false);
 assert.throws(()=>verifiedRecord(archive,world),/history/i);
 writeFileSync(archive,saved);
 recover(archive,dest,world);
});

test('a well-linked but invalid movement cannot become permanent history',t=>{
 const {archive,world,change}=fixture(t);
 change(record=>{
  const last=JSON.parse(record.events.pop());
  last[5].dx=9;
  record.events.push(JSON.stringify(last));
  record.head=digest(record.events.at(-1));
 });
 assert.throws(()=>verifiedRecord(archive,world),/movement/i);
});

test('a checkpoint cannot silently change the fingerprint used to acknowledge a retry',t=>{
 const {archive,world,change}=fixture(t);
 change(record=>{record.p2.last=record.p1.last;});
 assert.throws(()=>verifiedRecord(archive,world),/fingerprint/i);
});

test('independent commands accepted at a stale revision still retry after restore',t=>{
 const {archive,world,dest,move}=fixture(t);
 recover(archive,dest,world);
 const host=openAuthority(dest,()=>0,()=>0);
 try{assert.equal(host.sync('p2',move('p2',1)).result,'duplicate');}
 finally{host.close();}
});

test('replay from the original checkpoint reconstructs the full two-player snapshot',t=>{
 const {archive,genesis,world}=fixture(t);
 const start=verifiedRecord(genesis,world);
 const end=verifiedRecord(archive,world);
 const replay=new Runtime(start.raw);
 replay.start();
 for(const entry of end.events){
  const [,revision,tick,actor,sequence,action]=JSON.parse(entry);
  while(replay.tick<tick)replay.advance(50);
  replay.dispatch(playerCommand(action,actor,sequence,revision-1));
 }
 assert.deepEqual(restore(replay.save()),end.raw);
});


function runChild(script,args){
 return spawnSync(process.execPath,['--input-type=module','-e',script,...args],{encoding:'utf8'});
}

for(const boundary of ['before pin','after pin','after database','during cleanup']){
 test('interrupted restore retries at the same path: '+boundary,t=>{
  const {archive,world,dest,move}=fixture(t);
  const child=runChild(`
   import fs from 'node:fs';
   import {syncBuiltinESMExports} from 'node:module';
   const [archive,dest,id,boundary]=process.argv.slice(1);
   const link=fs.linkSync;
   fs.linkSync=(src,target)=>{
    if(target===dest+'.id'&&boundary==='before pin')process.kill(process.pid,'SIGKILL');
    link(src,target);
    if((target===dest+'.id'&&boundary==='after pin')||(target===dest&&boundary==='after database'))
     process.kill(process.pid,'SIGKILL');
   };
   const remove=fs.rmSync;
   fs.rmSync=(target,options)=>{
    remove(target,options);
    if(boundary==='during cleanup'&&target.endsWith('/world')&&target.startsWith(dest+'.restore-'))
     process.kill(process.pid,'SIGKILL');
   };
   syncBuiltinESMExports();
   const {recover}=await import('./.typed-build/server/world.js');
   recover(archive,dest,id);
  `,[archive,dest,world,boundary]);
  assert.equal(child.signal,'SIGKILL',child.stderr);
  recover(archive,dest,world);
  backup(dest,dest+'.verified');
  assert.deepEqual(verifiedRecord(dest+'.verified',world),verifiedRecord(archive,world));
  const host=openAuthority(dest,()=>0,()=>0);
  try{
   assert.equal(host.sync('p1',move('p1',-1)).result,'duplicate');
   assert.equal(host.sync('p2',move('p2',1)).result,'duplicate');
  }finally{host.close();}
  assert.throws(()=>recover(archive,dest,world),/already exists/);
 });
}

test('an interrupted SQLite write rolls back before authority validation',t=>{
 const {archive,world,dest}=fixture(t);
 recover(archive,dest,world);
 const child=runChild(`
  import {DatabaseSync} from 'node:sqlite';
  const db=new DatabaseSync(process.argv[1]);
  db.exec("PRAGMA cache_size=5;BEGIN IMMEDIATE;UPDATE world SET body='unfinished';CREATE TABLE spill(data);INSERT INTO spill VALUES(zeroblob(2097152))");
  process.kill(process.pid,'SIGKILL');
 `,[dest]);
 assert.equal(child.signal,'SIGKILL',child.stderr);
 const host=openAuthority(dest,()=>0,()=>0);
 try{assert.equal(host.sync('p1').world,world);}finally{host.close();}
 backup(dest,dest+'.verified');
 assert.deepEqual(verifiedRecord(dest+'.verified',world),verifiedRecord(archive,world));
});

test('a full destination volume during database publication can be retried',t=>{
 const {archive,world,dest}=fixture(t);
 const child=runChild(`
  import fs from 'node:fs';
  import {syncBuiltinESMExports} from 'node:module';
  const [archive,dest,id]=process.argv.slice(1);
  const link=fs.linkSync;
  fs.linkSync=(src,target)=>{
   if(target===dest)throw Object.assign(Error('simulated full volume'),{code:'ENOSPC'});
   link(src,target);
  };
  syncBuiltinESMExports();
  const {recover}=await import('./.typed-build/server/world.js');
  try{recover(archive,dest,id);}catch(e){if(e.code==='ENOSPC')process.exit(42);throw e;}
 `,[archive,dest,world]);
 assert.equal(child.status,42,child.stderr);
 recover(archive,dest,world);
 backup(dest,dest+'.verified');
 assert.deepEqual(verifiedRecord(dest+'.verified',world),verifiedRecord(archive,world));
});

test('a pre-existing pin for the same world cannot authorize installing an older backup',t=>{
 const {archive,world,dest}=fixture(t);
 writeFileSync(dest+'.id',world);
 assert.throws(()=>recover(archive,dest,world),/already exists/);
 assert.equal(existsSync(dest),false);
 assert.equal(readFileSync(dest+'.id','utf8'),world);
});
