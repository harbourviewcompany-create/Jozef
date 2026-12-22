import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openAuthority,initialize,backup,recover,identify} from '../.typed-build/server/world.js';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'valley-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'world.sqlite');initialize(file);return file;
}

test('one authority serializes competing player mines and persist acknowledgements',t=>{
 const file=fixture(t),a=openAuthority(file);
 assert.throws(()=>openAuthority(file),/authority unavailable/);
 const start=a.sync('p1'),p=JSON.parse(start.raw).entities.p1.position;
 const request={version:2,expectedActor:'p1',world:start.world,sequence:1,revision:0,action:{type:'mine',position:{...p,y:p.y-1}}};
 assert.equal(a.sync('p1',{...request,actor:'p2'}).result,'invalid');
 assert.equal(a.sync('p1',{...request,action:{...request.action,inventory:99}}).result,'invalid');
 assert.equal(a.sync('p1',request).result,'accepted');
 assert.equal(a.sync('p2',request).result,'invalid');
 assert.equal(a.sync('p2',{...request,expectedActor:'p2'}).result,'conflict');
 assert.equal(a.sync('p2',{...request,expectedActor:'p2',revision:1}).result,'invalid');
 a.close();
 const reboot=openAuthority(file);
 const retry=reboot.sync('p1',request);
 assert.equal(retry.result,'duplicate');
 assert.equal(retry.sequence,1);
 assert.equal(JSON.parse(retry.raw).players.p1.dirt,1);
 assert.equal(JSON.parse(retry.raw).players.p2.dirt,0);
 assert.equal(reboot.sync('p2',{...request,expectedActor:'p2',revision:1,action:{type:'move',dx:1,dz:0}}).result,'accepted');
 reboot.close();
});
test('durable actor sequence blocks reuse after receipt eviction and restart',t=>{
 const file=fixture(t),a=openAuthority(file),{world}=a.sync('p1');
 const move=i=>({version:2,expectedActor:'p1',world,sequence:i+1,revision:i,action:{type:'move',dx:i%2?1:-1,dz:0}});
 for(let i=0;i<140;i++)assert.equal(a.sync('p1',move(i)).result,'accepted');
 a.close();
 const b=openAuthority(file);
 assert.equal(b.sync('p1',{...move(0),revision:140}).result,'conflict');
 assert.equal(b.sync('p1',{...move(140),sequence:142}).result,'conflict');
 assert.equal(b.sync('p1',move(139)).result,'duplicate');
 assert.equal(b.sync('p1').sequence,140);
 b.close();
});
test('failed SQLite write rolls back both world and cursor, damaged state stops startup',t=>{
 const file=fixture(t),a=openAuthority(file),{world}=a.sync('p1');
 const db=new DatabaseSync(file);
 db.exec("CREATE TRIGGER interrupt BEFORE UPDATE ON world BEGIN SELECT RAISE(ABORT,'interrupted'); END;");
 const request={version:2,expectedActor:'p1',world,revision:0,sequence:1,action:{type:'move',dx:-1,dz:0}};
 assert.throws(()=>a.sync('p1',request),/interrupted/);
 db.exec('DROP TRIGGER interrupt');
 assert.equal(a.sync('p1').sequence,0);
 assert.equal(a.sync('p1',request).result,'accepted');
 a.close();
 db.exec("UPDATE world SET body='broken' WHERE slot=1");
 assert.throws(()=>openAuthority(file),/damaged/);
 assert.equal(db.prepare('SELECT body FROM world WHERE slot=1').get().body,'broken');
 db.close();
});

test('client requires an acknowledgement for this player, sequence and world',async t=>{
 const {decodeReply}=await import('../.typed-build/packages/runtime/cooperation.js');
 const a=openAuthority(fixture(t));
 const {world}=a.sync('p1');
 const intent={version:2,expectedActor:'p1',world,revision:0,sequence:1,action:{type:'move',dx:-1,dz:0}};
 const reply=a.sync('p1',intent);
 assert.equal(decodeReply(reply,intent).state.revision,1);
 for(const bad of [{sequence:0},{actor:'p2'},{world:'other'},{result:'sync'},{version:1}]){
  assert.throws(()=>decodeReply({...reply,...bad},intent));
 }
 a.close();
});

test('missing, substituted and corrupted worlds stop safely; verified restore retains retries',async t=>{
 const {renameSync,writeFileSync}=await import('node:fs');
 const file=fixture(t),a=openAuthority(file),world=identify(file);
 const input={version:2,expectedActor:'p1',world,sequence:1,revision:0,action:{type:'move',dx:-1,dz:0}};
 const first=a.sync('p1',input);
 backup(file,file+'.backup');
 a.close();
 renameSync(file,file+'.held');
 assert.throws(()=>openAuthority(file));
 assert.throws(()=>initialize(file));
 const other=fixture(t);
 renameSync(other,file);
 assert.throws(()=>openAuthority(file),/identity/);
 assert.throws(()=>recover(file+'.backup',file,world));
 assert.throws(()=>recover(file+'.backup',file+'.wrong','other'));
 recover(file+'.backup',file+'.restored',world);
 const b=openAuthority(file+'.restored');
 const reply=b.sync('p1',input);
 assert.equal(reply.result,'duplicate');
 assert.deepEqual(JSON.parse(reply.raw).entities,JSON.parse(first.raw).entities);
 b.close();
 writeFileSync(file+'.backup','{}');
 assert.throws(()=>recover(file+'.backup',file+'.bad',world));
});

test('independent same-revision movement commits twice, contested occupancy only once',t=>{
 for(const together of [false,true]){
  const a=openAuthority(fixture(t)),world=identifyWorld(a);
  function identifyWorld(host){return host.sync('p1').world;}
  const move=(actor,dx)=>({version:2,expectedActor:actor,world,revision:0,sequence:1,action:{type:'move',dx,dz:0}});
  const second=move('p2',together?-1:1);
  assert.equal(a.sync('p1',move('p1',together?1:-1)).result,'accepted');
  const reply=a.sync('p2',second);
  assert.equal(reply.result,together?'conflict':'accepted');
  assert.equal(JSON.parse(reply.raw).revision,together?1:2);
  if(!together)assert.equal(a.sync('p2',second).result,'duplicate');
  a.close();
 }
});

test('one-use pairing survives restart and revokes one player independently',async t=>{
 const {devices}=await import('../.typed-build/server/devices.js');
 const path=fixture(t)+'.devices';
 const auth=devices(path);
 const token=auth.pair('p1','a'),other=auth.pair('p2','b');
 auth.close();
 const b=devices(path);
 assert.equal(b.pair('p1','a'),null);
 assert.equal(b.authenticate(token),'p1');
 b.revoke('p1');
 assert.equal(b.authenticate(token),undefined);
 assert.equal(b.authenticate(other),'p2');
 b.close();
});

test('automatic rotation bounds archives and recovers the latest slot',async t=>{
 const {rotate,interval}=await import('../.typed-build/server/rotation.js');
 const {readdirSync}=await import('node:fs');
 const file=fixture(t),root=file+'.backups',world=identify(file);
 let slot;
 for(let i=0;i<15;i++)slot=rotate(file,root,i*interval);
 assert.equal(readdirSync(join(root,world)).length,12);
 recover(slot,file+'.fresh',world);
 assert.equal(identify(file+'.fresh'),world);
});

test('shared climbing is decided by the host and survives reopen',async t=>{
 const file=fixture(t),host=openAuthority(file),world=identify(file);
 const act=(revision,action)=>host.sync('p1',{version:2,expectedActor:'p1',world,revision,sequence:revision+1,action});
 assert.equal(act(0,{type:'climb'}).result,'invalid');
 for(let i=0;i<4;i++){
  assert.equal(act(i,{type:'mine',position:{x:0,y:-1-i,z:0}}).result,'accepted');
  await new Promise(resolve=>setTimeout(resolve,110));
 }
 assert.equal(act(4,{type:'climb',position:{x:100,y:0,z:0}}).result,'invalid');
 const reply=act(4,{type:'climb'});
 assert.equal(reply.result,'accepted');
 assert.equal(act(4,{type:'climb'}).result,'duplicate');
 host.close();
 const next=openAuthority(file);
 const state=JSON.parse(next.sync('p2').raw);
 assert.equal(state.entities.p1.position.y,1);
 assert.deepEqual(state.players.p1,{stone:1,dirt:3});
 next.close();
});

test('independent movement tolerates a bounded peer burst across restart',t=>{
 for(const count of [2,8,9]){
  const file=fixture(t),a=openAuthority(file,()=>0),world=a.sync('p1').world;
  for(let i=0;i<count;i++){
   const action={type:'move',dx:i%2?1:-1,dz:0};
   assert.equal(a.sync('p1',{version:2,world,revision:i,sequence:i+1,expectedActor:'p1',action}).result,'accepted');
  }
  a.close();
  const b=openAuthority(file,()=>0);
  const request={version:2,world,revision:0,sequence:1,expectedActor:'p2',action:{type:'move',dx:1,dz:0}};
  const result=b.sync('p2',request);
  assert.equal(result.result,count<=8?'accepted':'conflict');
  if(count<=8)assert.equal(b.sync('p2',request).result,'duplicate');
  b.close();
 }
});

test('mining conflicts with movement through the edited column and allows unrelated steps',t=>{
 for(const dx of [1,-1]){
  const host=openAuthority(fixture(t),()=>0),world=host.sync('p1').world;
  const base={version:2,world,revision:0,sequence:1};
  const action={type:'mine',position:{x:1,y:0,z:0}};
  assert.equal(host.sync('p1',{...base,expectedActor:'p1',action}).result,'accepted');
  const reply=host.sync('p2',{...base,expectedActor:'p2',action:{type:'move',dx,dz:0}});
  assert.equal(reply.result,dx===1?'accepted':'conflict');
  host.close();
 }
});

test('device ledger refuses a valid but older copy of the same world',async t=>{
 const {devices}=await import('../.typed-build/server/devices.js');
 const {copyFileSync}=await import('node:fs');
 const file=fixture(t),access=devices(file+'.devices');
 const open=()=>openAuthority(file,()=>0,()=>0,access.remember);
 const host=open(),world=identify(file);
 copyFileSync(file,file+'.old');
 assert.equal(host.sync('p2',{version:2,world,expectedActor:'p2',revision:0,sequence:1,action:{type:'move',dx:1,dz:0}}).result,'accepted');
 host.close();
 copyFileSync(file,file+'.good');
 copyFileSync(file+'.old',file);
 assert.equal(identify(file),world);
 assert.throws(open,/rollback/);
 copyFileSync(file+'.good',file);
 const recovered=open();
 assert.equal(recovered.sync('p2').sequence,1);
 recovered.close();access.close();
});

test('ledger failure after commit withholds acknowledgement and retry settles once',t=>{
 const file=fixture(t),world=identify(file);
 let fail=true;
 const a=openAuthority(file,()=>0,()=>0,(_,p1)=>{if(fail&&p1===1)throw Error('ledger unavailable');});
 const request={version:2,world,expectedActor:'p1',revision:0,sequence:1,action:{type:'move',dx:-1,dz:0}};
 assert.throws(()=>a.sync('p1',request),/ledger unavailable/);
 fail=false;
 const reply=a.sync('p1',request);
 assert.equal(reply.result,'duplicate');
 assert.equal(JSON.parse(reply.raw).entities.p1.position.x,-1);
 a.close();
});

test('one clock advances, authority may transfer only after closure',t=>{
 const file=fixture(t);let ms=0;
 const open=()=>openAuthority(file,()=>ms,()=>ms);
 const a=open();
 assert.throws(open,/authority unavailable/);
 ms=500;a.pulse();
 assert.equal(JSON.parse(a.sync('p1').raw).clock,10);
 a.close();
 const b=open();ms+=500;b.pulse();
 assert.equal(JSON.parse(b.sync('p2').raw).clock,20);
 b.close();
});

test('equal or longer forks with a common last action fail the independent ledger',async t=>{
 const {copyFileSync}=await import('node:fs');
 const {devices}=await import('../.typed-build/server/devices.js');
 const file=fixture(t),world=identify(file),d=devices(file+'.devices');
 const open=()=>openAuthority(file,()=>0,()=>0,d.remember);
 copyFileSync(file,file+'.fork');
 function step(host,revision,dx){
  const action={type:'move',dx,dz:0};
  assert.equal(host.sync('p1',{world,sequence:revision+1,version:2,expectedActor:'p1',revision,action}).result,'accepted');
 }
 const a=open();step(a,0,-1);step(a,1,-1);a.close();
 backup(file,file+'.archive');
 copyFileSync(file+'.fork',file);
 const b=openAuthority(file,()=>0,()=>0);step(b,0,1);step(b,1,-1);b.close();
 assert.throws(open,/diverged/);
 const c=openAuthority(file,()=>0,()=>0);step(c,2,-1);c.close();
 assert.throws(open,/diverged/);
 recover(file+'.archive',file+'.copy',world);
 const ok=openAuthority(file+'.copy',()=>0,()=>0,d.remember);ok.close();d.close();
 const db=new DatabaseSync(file+'.copy');
 db.exec('DELETE FROM chronicle WHERE revision=1');db.close();
 assert.throws(()=>identify(file+'.copy'),/history/);
});

test('active devices renew in the last week, expired and revoked tokens never renew',async t=>{
 const {devices}=await import('../.typed-build/server/devices.js');
 let day=0;
 const auth=devices(fixture(t)+'.tokens',()=>day*86400000);
 const first=auth.pair('p1','first'),other=auth.pair('p2','second');
 assert.equal(auth.renew(first),false);
 day=24;assert.equal(auth.renew(first),true);
 day=31;assert.equal(auth.authenticate(first),'p1');
 assert.equal(auth.renew(other),false);
 assert.equal(auth.authenticate(other),undefined);
 auth.revoke('p1');assert.equal(auth.renew(first),false);
 auth.close();
});
