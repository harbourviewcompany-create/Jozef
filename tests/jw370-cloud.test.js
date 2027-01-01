import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {register} from 'node:module';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHmac} from 'node:crypto';
register('./fixtures/cloud-loader.mjs',import.meta.url);
const {Valley}=await import('../cloud/worker.js');
const {portableExport}=await import('../.typed-build/server/world.js');
const origin='https://valley.invalid',code='test-only-setup-code-strong';
function fixture(t){
 const db=new DatabaseSync(':memory:');
 let interrupt=false,wroteEvent=false;
 const sql={exec(query,...params){
  if(query.startsWith('INSERT INTO chronicle '))wroteEvent=true;
  const statement=db.prepare(query);
  const rows=statement.columns().length?statement.all(...params):(statement.run(...params),[]);
  return {toArray:()=>rows,one:()=>{assert.equal(rows.length,1);return rows[0];}};
 }};
 const ctx={storage:{sql,transactionSync(fn){
  db.exec('BEGIN IMMEDIATE');wroteEvent=false;
  try{const result=fn();if(interrupt&&wroteEvent){interrupt=false;throw Error('Simulated interruption before durable commit');}db.exec('COMMIT');return result;}
  catch(error){db.exec('ROLLBACK');throw error;}
 }}};
 let worker=new Valley(ctx,{SETUP_CODE:code});
 t.after(()=>{worker.sleep();db.close();});
 const post=(path,data,cookie,requestOrigin=origin)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{origin:requestOrigin,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(data)}));
 const setup=(actor,action='invite',secret=code)=>post('/setup',{actor,action,code:secret});
 const invite=async actor=>{
  const response=await setup(actor);assert.equal(response.status,200);
  return new URL(await response.json()).hash.slice(1);
 };
 const pair=async token=>{
  const response=await post('/pair',token);assert.equal(response.status,204);
  assert.match(response.headers.get('set-cookie'),/Max-Age=15552000; Secure/);
  return response.headers.get('set-cookie').split(';')[0];
 };
 const route=(archive,secret)=>worker.fetch(new Request(origin+'/restore',{method:'POST',headers:{origin,'content-type':'application/json','x-setup-code':secret},body:JSON.stringify(archive)}));
 return {db,post,route,setup,invite,pair,interruptNextCommand(){interrupt=true;},restart(){worker.sleep();worker=new Valley(ctx,{SETUP_CODE:code});}};
}
test('Cloud route model: expired player recovers independently, old links remain unusable',async t=>{
 const f=fixture(t);
 const legacy=createHmac('sha256',code).update('p1').digest('hex');
 const original=await f.pair(legacy);
 const second=await f.pair(await f.invite('p2'));
 assert.equal((await f.post('/sync',null,original)).status,200);
 const before=await (await f.post('/sync',null,second)).json();
 const command={version:2,world:before.world,expectedActor:'p1',revision:0,sequence:1,action:{type:'move',dx:-1,dz:0}};
 f.interruptNextCommand();
 assert.equal((await f.post('/sync',command,original)).status,503);
 assert.equal((await (await f.post('/sync',null,original)).json()).sequence,0);
 assert.equal((await (await f.post('/sync',command,original)).json()).result,'accepted');
 f.db.prepare('UPDATE devices SET expires=0 WHERE actor=?').run('p1');
 f.restart();
 assert.equal((await f.post('/sync',null,original)).status,401);
 assert.equal((await f.post('/pair',legacy)).status,401);
 const superseded=await f.invite('p1'),fresh=await f.invite('p1');
 assert.notEqual(superseded,fresh);
 assert.equal((await f.post('/pair',superseded)).status,401);
 const replacement=await f.pair(fresh);
 assert.equal((await f.post('/pair',fresh)).status,401);
 const after=await (await f.post('/sync',null,replacement)).json();
 assert.equal(after.world,before.world);
 assert.equal(after.sequence,1);
 assert.equal((await (await f.post('/sync',command,replacement)).json()).result,'duplicate');
 assert.equal((await f.post('/sync',null,second)).status,200);
 const outstanding=await f.invite('p1');
 assert.equal((await f.setup('p1','revoke')).status,204);
 assert.equal((await f.post('/pair',outstanding)).status,401);
 assert.equal((await f.post('/sync',null,replacement)).status,401);
 assert.equal((await f.post('/sync',null,second)).status,200);
});
test('Cloud route model: guess limit persists through restart and expires; origin and invite expiry enforced',async t=>{
 const f=fixture(t);
 assert.equal((await f.post('/setup',{actor:'p1',action:'invite',code},undefined,'https://other.invalid')).status,403);
 for(let i=0;i<6;i++)assert.equal((await f.setup('p1','invite','bad')).status,401);
 f.restart();
 assert.equal((await f.setup('p1')).status,429);
 f.db.exec('UPDATE setup_failures SET until=0');
 const link=await f.invite('p1');
 f.db.exec('UPDATE recovery_invites SET expires=0');
 assert.equal((await f.post('/pair',link)).status,401);
 const session=await f.pair(await f.invite('p1'));
 f.db.exec('UPDATE devices SET expires=expires-172800000');
 assert.match((await f.post('/sync',null,session)).headers.get('set-cookie'),/Max-Age=15552000/);
});

test('owner export is revision-pinned, complete, and restores to an independent Node world',async t=>{
 const f=fixture(t),cookie=await f.pair(await f.invite('p1'));
 const request=(action,fields={})=>f.post('/setup',{code,action,...fields});
 const initial=await (await request('export-start')).json();
 const status=await (await f.post('/sync',null,cookie)).json();
 const action={version:2,world:status.world,expectedActor:'p1',revision:0,sequence:1,action:{type:'move',dx:-1,dz:0}};
 assert.equal((await (await f.post('/sync',action,cookie)).json()).result,'accepted');
 assert.equal((await request('export-page',{pin:initial.row.checksum,kind:'history',after:0})).status,409);
 assert.equal((await f.post('/setup',{code:'bad',action:'export-start'})).status,401);
 for(let sequence=2;sequence<=130;sequence++){
  const next={...action,revision:sequence-1,sequence,action:{type:'move',dx:sequence%2?-1:1,dz:0}};
  assert.equal((await (await f.post('/sync',next,cookie)).json()).result,'accepted');
 }
 const latest={...action,revision:129,sequence:130,action:{type:'move',dx:1,dz:0}};
 const manifest=await (await request('export-start')).json();
 const pin=manifest.row.checksum;
 const first=await (await request('export-page',{pin,kind:'history',after:0})).json();
 assert.equal(first.length,128);
 const last=await (await request('export-page',{pin,kind:'history',after:128})).json();
 assert.equal(last.length,2);
 const history=[...first,...last];
 const terrain=await (await request('export-page',{pin,kind:'terrain',after:''})).json();
 assert.equal(history.length,130);
 assert.throws(()=>portableExport(manifest.row,terrain,[],manifest.terrain,manifest.history),/Incomplete/);
 const corrupt=history.map(row=>({...row,event:row.event.replace('"p1"','"p2"')}));
 assert.throws(()=>portableExport(manifest.row,terrain,corrupt,manifest.terrain,manifest.history),/history/i);
 const {id,body,checksum}=portableExport(manifest.row,terrain,history,manifest.terrain,manifest.history);
 const dir=mkdtempSync(join(tmpdir(),'jw370-export-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const archive=join(dir,'archive'),destination=join(dir,'restored');
 writeFileSync(archive,JSON.stringify({body,checksum}));
 const child=spawnSync(process.execPath,['--input-type=module','-e',`
  import assert from 'node:assert/strict';
  import {recover,openAuthority} from './.typed-build/server/world.js';
  const [archive,dest,id,action]=process.argv.slice(1);
  recover(archive,dest,id);
  const host=openAuthority(dest,()=>0,()=>0);
  try{assert.equal(host.sync('p1',JSON.parse(action)).result,'duplicate');}
  finally{host.close();}
 `,archive,destination,id,JSON.stringify(latest)],{encoding:'utf8'});
 assert.equal(child.status,0,child.stderr);
});

test('Cloud route model: discarded acknowledgement, peer progress, restart and both actor receipts',async t=>{
 const f=fixture(t),p1=await f.pair(await f.invite('p1')),p2=await f.pair(await f.invite('p2'));
 const s=await (await f.post('/sync',null,p1)).json(),count=1025;
 const intent=sequence=>({version:2,world:s.world,expectedActor:'p1',sequence,revision:sequence-1,action:{type:'move',dx:sequence%2?-1:1,dz:0}});
 for(let sequence=1;sequence<=count;sequence++){
  const reply=await f.post('/sync',intent(sequence),p1);assert.equal(reply.status,200);
  if(sequence===count)await reply.body.cancel();else assert.equal((await reply.json()).result,'accepted');
 }
 const peer={version:2,world:s.world,expectedActor:'p2',sequence:1,revision:count,action:{type:'move',dx:0,dz:1}};
 assert.equal((await (await f.post('/sync',peer,p2)).json()).result,'accepted');
 f.restart();
 for(const [action,cookie] of [[intent(count),p1],[peer,p2]]){
  const result=await (await f.post('/sync',action,cookie)).json();assert.equal(result.result,'duplicate');
  assert.equal(result.frame.fields.revision,count+1);
 }
 assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM chronicle').get().n,count+1);
});

test('a backup restores over the live cloud world; a damaged one changes nothing',async t=>{
 const f=fixture(t),cookie=await f.pair(await f.invite('p1'));
 const start=await (await f.post('/sync',null,cookie)).json();
 const command={version:2,world:start.world,expectedActor:'p1',revision:0,sequence:1,action:{type:'move',dx:-1,dz:0}};
 const {portableExport}=await import('../.typed-build/server/world.js');
 const exported=async()=>{
  const call=async fields=>(await f.post('/setup',{code,...fields})).json();
  const first=await call({action:'export-start'}),pin=first.row.checksum;
  const rows=await call({action:'export-page',pin,kind:'terrain',after:''});
  const log=first.history?await call({action:'export-page',pin,kind:'history',after:0}):[];
  return portableExport(first.row,rows,log,first.terrain,first.history);
 };
 const {body,checksum}=await exported();
 assert.equal((await (await f.post('/sync',command,cookie)).json()).result,'accepted');
 const restore=(archive,secret=code)=>f.route(archive,secret);
 assert.equal((await restore({body,checksum},'bad')).status,401);
 assert.equal((await restore({body,checksum:'0'.repeat(64)})).status,422);
 assert.equal((await (await f.post('/sync',null,cookie)).json()).sequence,1);
 assert.equal((await restore({body,checksum})).status,200);
 const after=await (await f.post('/sync',null,cookie)).json();
 assert.equal(after.world,start.world);
 assert.equal(after.sequence,0);
});
