// Local workerd only. The caller starts Wrangler with --local, loopback,
// a dedicated temporary persisted state and an invented setup code.
import assert from 'node:assert/strict';
import {portableExport} from '../.typed-build/server/world.js';
const [address,mode='initial']=process.argv.slice(2);
const origin=new URL(address);
const code=process.env.JW371_LOCAL_SETUP_CODE;
if(origin.protocol!=='http:'||origin.hostname!=='127.0.0.1'||origin.origin!==address||!code||!['initial','restart'].includes(mode))
 throw Error('Require isolated loopback HTTP runtime, synthetic setup code and initial/restart mode');
async function post(path,data,cookie){
 const response=await fetch(origin.origin+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
  headers:{origin:origin.origin,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(data)});
 return response;
}
const setup=(action,fields={})=>post('/setup',{code,action,...fields});
async function pair(actor){
 const invite=await setup('invite',{actor});assert.equal(invite.status,200);
 const token=new URL(await invite.json()).hash.slice(1);
 const paired=await post('/pair',token);assert.equal(paired.status,204);
 assert.match(paired.headers.get('set-cookie'),/HttpOnly; SameSite=Strict; Path=\/; Max-Age=15552000; Secure/);
 assert.equal((await post('/pair',token)).status,401);
 return paired.headers.get('set-cookie').split(';')[0];
}
const cookie=await pair('p1'),peer=await pair('p2');
const sync=await post('/sync',null,cookie);assert.equal(sync.status,200);
const s=await sync.json();
assert.equal(s.sequence,mode==='initial'?0:1);
const action={version:2,world:s.world,expectedActor:'p1',sequence:1,revision:0,action:{type:'move',dx:-1,dz:0}};
const applied=await post('/sync',action,cookie);assert.equal(applied.status,200);
assert.equal((await applied.json()).result,mode==='initial'?'accepted':'duplicate');
const retry=await post('/sync',action,cookie);assert.equal((await retry.json()).result,'duplicate');
assert.equal((await post('/sync',null,peer)).status,200);
const manifest=await setup('export-start');assert.equal(manifest.status,200);
const m=await manifest.json(),pin=m.row.checksum;
const hist=await (await setup('export-page',{pin,kind:'history',after:0})).json();
const terrain=await (await setup('export-page',{pin,kind:'terrain',after:''})).json();
const archive=portableExport(m.row,terrain,hist,m.terrain,m.history);
assert.equal(archive.id,s.world);assert.equal(hist.length,1);
assert.equal((await setup('revoke',{actor:'p1'})).status,204);
assert.equal((await post('/sync',null,cookie)).status,401);
assert.equal((await post('/sync',null,peer)).status,200);
console.log(JSON.stringify({mode,world:s.world,revision:1,history:hist.length,verified:true}));
