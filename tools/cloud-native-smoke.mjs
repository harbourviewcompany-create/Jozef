// Local workerd only. The caller starts Wrangler with --local, loopback,
// a dedicated temporary persisted state and an invented setup code.
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {publishTrustedArchive,restoreTrustedArchive} from '../.typed-build/server/trusted-archive.js';
import {acquireCloudBackup} from '../.typed-build/server/cloud-backup.js';
import {openAuthority} from '../.typed-build/server/world.js';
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
const coldStart=performance.now();
const sync=await post('/sync',null,cookie);assert.equal(sync.status,200);
const s=await sync.json(),coldSyncMs=Math.round(performance.now()-coldStart);
const count=1025,total=count+1;
const peerAction={version:2,world:s.world,expectedActor:'p2',sequence:1,revision:count,action:{type:'move',dx:0,dz:1}};
assert.equal(s.sequence,mode==='initial'?0:count);
const action=sequence=>({version:2,world:s.world,expectedActor:'p1',sequence,revision:sequence-1,action:{type:'move',dx:sequence%2?-1:1,dz:0}});
if(mode==='initial'){
 for(let sequence=1;sequence<=count;sequence++){
  const applied=await post('/sync',action(sequence),cookie);assert.equal(applied.status,200);
  if(sequence===count)await applied.body.cancel(); // discard the last receipt
  else assert.equal((await applied.json()).result,'accepted');
 }
 const applied=await post('/sync',peerAction,peer);assert.equal((await applied.json()).result,'accepted');
}
const retry=await post('/sync',action(count),cookie);assert.equal((await retry.json()).result,'duplicate');
assert.equal((await (await post('/sync',peerAction,peer)).json()).result,'duplicate');
const peerState=await (await post('/sync',null,peer)).json();assert.equal(peerState.sequence,1);assert.equal(peerState.frame.fields.revision,total);
// The real workerd export uses the same bounded operator acquisition code.
const scratch=mkdtempSync(join(tmpdir(),'jw373-native-')),vault=mkdtempSync('/dev/shm/jw373-native-'),pins=join(scratch,'pins'),spool=join(scratch,'spool');
let metrics;
try{
 mkdirSync(pins,{mode:0o700});mkdirSync(spool,{mode:0o700});
 const acquired=await acquireCloudBackup(spool,s.world,setup,16*1024*1024);
 metrics=acquired.metrics;
 assert.equal(metrics.history,total);assert.ok(metrics.pages>=Math.ceil(total/128));
 assert.ok(metrics.maxPageBytes<=4*1024*1024);
 const source=join(spool,acquired.filename);
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const trusted=publishTrustedArchive(source,vault,pins,s.world,privateKey,null);
 rmSync(source);
 const destination=join(scratch,'recovered');
 restoreTrustedArchive(vault,pins,s.world,publicKey,trusted.pin,destination);
 const authority=openAuthority(destination,()=>0,()=>0);
 try{assert.equal(authority.sync('p1',action(count)).result,'duplicate');assert.equal(authority.sync('p2',peerAction).result,'duplicate');}finally{authority.close();}
}finally{rmSync(scratch,{recursive:true,force:true});rmSync(vault,{recursive:true,force:true});}
assert.equal((await setup('revoke',{actor:'p1'})).status,204);
assert.equal((await post('/sync',null,cookie)).status,401);
assert.equal((await post('/sync',null,peer)).status,200);
console.log(JSON.stringify({mode,world:s.world,revision:total,peerReceipt:true,history:metrics.history,verified:true,independentRestore:true,coldSyncMs,exportMetrics:metrics}));
