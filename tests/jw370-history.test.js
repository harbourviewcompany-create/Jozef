import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {generateKeyPairSync} from 'node:crypto';
import {fingerprintFrozenImage} from '../.typed-build/server/startup-proof.js';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {initialize,openAuthority,attestFrozenAuthority} from '../.typed-build/server/world.js';
import {digest,root,historyPageSize} from '../.typed-build/server/history.js';
test('500,000 preserved events reopen and validate using bounded SQL pages',{timeout:120000},t=>{
 const dir=mkdtempSync(join(tmpdir(),'jw370-history-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const path=join(dir,'world'),id=initialize(path),db=new DatabaseSync(path);
 const count=500000;
 const state=JSON.parse(db.prepare('SELECT body FROM world WHERE slot=1').get().body);
 const snapshot=JSON.parse(state.raw);
 let head=state.origin=root(state),last='';
 db.exec('CREATE TABLE chronicle(revision INTEGER PRIMARY KEY,event TEXT NOT NULL); BEGIN IMMEDIATE');
 const append=db.prepare('INSERT INTO chronicle VALUES(?,?)');
 for(let revision=1;revision<=count;revision++){
  const action={type:'move',dx:revision%2?1:-1,dz:0};
  const event=JSON.stringify([id,revision,revision,'p1',revision,action,head]);
  append.run(revision,event);head=digest(event);
  if(revision>count-64){
   last=digest(JSON.stringify({id:'p1_'+revision,actor:'p1',revision:revision-1,...action}));
   snapshot.receipts['p1_'+revision]=last;
  }
 }
 snapshot.revision=count;snapshot.clock=count;snapshot.receiptFloor=count-64;
 state.raw=JSON.stringify(snapshot);state.head=head;state.p1={sequence:count,last};
 const body=JSON.stringify(state);
 db.prepare('UPDATE world SET body=?,checksum=? WHERE slot=1').run(body,digest(body));
 db.exec('COMMIT');
 const start=performance.now();
 const authority=openAuthority(path,()=>0,()=>0);
 assert.equal(authority.sync('p1').sequence,count);authority.close();
 t.diagnostic('Synthetic retained-history reopen + sync: '+Math.round(performance.now()-start)+' ms, RSS '+Math.round(process.memoryUsage().rss/1048576)+' MiB; page size '+historyPageSize);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM chronicle').get().n,count);
 const middle=db.prepare('SELECT event FROM chronicle WHERE revision=?').get(historyPageSize+1).event;
 db.prepare('UPDATE chronicle SET event=? WHERE revision=?').run(middle.replace('"p1"','"p2"'),historyPageSize+1);
 assert.throws(()=>openAuthority(path,()=>0,()=>0),/history/i);
 db.prepare('UPDATE chronicle SET event=? WHERE revision=?').run(middle,historyPageSize+1);
 const restored=openAuthority(path,()=>0,()=>0);restored.close();
 db.close();
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const {proof,pin}=attestFrozenAuthority(path,id,fingerprintFrozenImage(path).sha,privateKey);
 const fastStart=performance.now(),fast=openAuthority(path,()=>0,()=>0,undefined,{proof,publicKey,expectedPin:pin});
 assert.equal(fast.sync('p1').sequence,count);fast.close();
 t.diagnostic('Authenticated exact-image reopen + sync: '+Math.round(performance.now()-fastStart)+' ms (500k retained events; no suffix shortcut)');
});
