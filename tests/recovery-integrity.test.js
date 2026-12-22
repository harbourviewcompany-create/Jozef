import test from 'node:test';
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
