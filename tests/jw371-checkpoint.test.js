import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {historyCheckpoint} from '../.typed-build/server/history-checkpoint.js';
import {digest,root,validateHistoryStream} from '../.typed-build/server/history.js';
function fixture(count=520){
 const p={id:'test-world',p1:{sequence:0,last:''},p2:{sequence:0,last:''}};
 p.origin=root(p);let previous=p.origin;
 const events=[];
 for(let revision=1;revision<=count;revision++){
  const actor=revision%2?'p1':'p2',sequence=++p[actor].sequence,action={type:'move',dx:revision%2?1:-1,dz:0};
  const event=JSON.stringify([p.id,revision,revision,actor,sequence,action,previous]);
  p[actor].last=digest(JSON.stringify({id:actor+'_'+sequence,actor,revision:revision-1,...action}));
  previous=digest(event);events.push(event);
 }
 p.head=previous;
 return {events,target:{source:'a'.repeat(64),bodyChecksum:'b'.repeat(64),progress:p,count,clock:count}};
}
test('authenticated checkpoints resume exact two-player history across page boundaries',()=>{
 const {events,target}=fixture(),key=randomBytes(32);
 const initial=historyCheckpoint(target,key);
 const first=initial.page(events.slice(0,256));
 assert.equal(initial.revision,256);
 const resumed=historyCheckpoint(target,key,first,256);
 const second=resumed.page(events.slice(256,512));
 const last=historyCheckpoint(target,key,second,512);
 last.page(events.slice(512));assert.ok(last.complete);last.finish();
 validateHistoryStream(target.progress,events,events.length,target.clock);
});
test('wrong key, modified MAC/body, stale cursor and foreign snapshot fail closed',()=>{
 const {events,target}=fixture(),key=randomBytes(32);
 const checkpoint=historyCheckpoint(target,key).page(events.slice(0,256));
 assert.throws(()=>historyCheckpoint(target,randomBytes(32),checkpoint),/authentication/);
 assert.throws(()=>historyCheckpoint(target,key,{...checkpoint,payload:checkpoint.payload.replace('256','257')}),/authentication/);
 assert.throws(()=>historyCheckpoint(target,key,{...checkpoint,mac:'0'.repeat(64)}),/authentication/);
 assert.throws(()=>historyCheckpoint(target,key,checkpoint,257),/rollback/);
 assert.throws(()=>historyCheckpoint({...target,source:'c'.repeat(64)},key,checkpoint),/target changed/);
 assert.throws(()=>historyCheckpoint({...target,bodyChecksum:'d'.repeat(64)},key,checkpoint),/target changed/);
 assert.throws(()=>historyCheckpoint({...target,progress:{...target.progress,p2:{sequence:-1,last:''}}},key),/Invalid checkpoint progress/);
});
test('rejected or interrupted pages leave the prior durable cursor reusable',()=>{
 const {events,target}=fixture(),key=randomBytes(32);
 const initial=historyCheckpoint(target,key),prior=initial.page(events.slice(0,256));
 const step=historyCheckpoint(target,key,prior);
 const corrupt=events.slice(256,512);
 // Mutate a guaranteed field regardless of actor.
 corrupt[80]=JSON.stringify([...JSON.parse(events[336]).slice(0,6),'f'.repeat(64)]);
 assert.throws(()=>step.page(corrupt),/history link/);
 assert.equal(step.revision,256);assert.deepEqual(step.seal(),prior);
 assert.throws(()=>step.finish(),/history/i);
 assert.throws(()=>step.page(events.slice(0,257)),/page size/);
 step.page(events.slice(256,512));
 assert.equal(historyCheckpoint(target,key,prior).revision,256);
});

test('offline CLI publishes immutable resumable checkpoints and rejects modified snapshots',async t=>{
 const {DatabaseSync}=await import('node:sqlite');
 const {mkdtempSync,rmSync,readFileSync,existsSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {spawnSync}=await import('node:child_process');
 const {events,target}=fixture(),dir=mkdtempSync(join(tmpdir(),'jw371-cli-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const path=join(dir,'frozen.sqlite'),db=new DatabaseSync(path);
 db.exec('CREATE TABLE world(slot INTEGER PRIMARY KEY,body TEXT,checksum TEXT); CREATE TABLE chronicle(revision INTEGER PRIMARY KEY,event TEXT); BEGIN');
 const body=JSON.stringify({...target.progress,raw:JSON.stringify({clock:target.clock})});
 db.prepare('INSERT INTO world VALUES(1,?,?)').run(body,digest(body));
 const insert=db.prepare('INSERT INTO chronicle VALUES(?,?)');
 events.forEach((event,i)=>insert.run(i+1,event));
 db.exec('COMMIT');db.close();
 const {createHash}=await import('node:crypto');
 const pin=createHash('sha256').update(readFileSync(path)).digest('hex');
 const env={...process.env,JW371_CHECKPOINT_KEY:randomBytes(32).toString('hex')};
 const run=(out,prior,min)=>spawnSync(process.execPath,['tools/verify-history-checkpoint.mjs',path,pin,out,prior,String(min),'1'],{env,encoding:'utf8'});
 const a=join(dir,'a'),b=join(dir,'b'),c=join(dir,'c');
 let result=run(a,'-',0);assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(result.stdout).revision,256);
 const original=readFileSync(a);
 result=run(a,'-',0);assert.notEqual(result.status,0);assert.deepEqual(readFileSync(a),original);
 result=run(b,a,256);assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(result.stdout).revision,512);
 result=run(c,b,512);assert.equal(result.status,0,result.stderr);assert.equal(JSON.parse(result.stdout).complete,true);
 const changed=new DatabaseSync(path);changed.exec("UPDATE chronicle SET event='damaged' WHERE revision=1");changed.close();
 const rejected=join(dir,'rejected');result=run(rejected,b,512);
 assert.notEqual(result.status,0);assert.match(result.stderr,/checksum mismatch/);assert.equal(existsSync(rejected),false);
});
