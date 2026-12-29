import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {fork,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {initialize,openAuthority,attestFrozenAuthority} from '../.typed-build/server/world.js';
import {fingerprintFrozenImage} from '../.typed-build/server/startup-proof.js';

test('signed exact image accelerates admission without trusting changed history or a stale pin',t=>{
 const dir=mkdtempSync(join(tmpdir(),'jw376-proof-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const path=join(dir,'world'),world=initialize(path),h=openAuthority(path,()=>0,()=>0);
 const intent={version:2,world,expectedActor:'p1',sequence:1,revision:0,action:{type:'move',dx:-1,dz:0}};
 assert.equal(h.sync('p1',intent).result,'accepted');h.close();
 const {privateKey,publicKey}=generateKeyPairSync('ed25519'),source=fingerprintFrozenImage(path).sha;
 assert.throws(()=>attestFrozenAuthority(path,world,'0'.repeat(64),privateKey),/source checksum/);
 const {proof,pin}=attestFrozenAuthority(path,world,source,privateKey),admission={proof,publicKey,expectedPin:pin};
 const fast=()=>openAuthority(path,()=>0,()=>0,undefined,admission);
 const reopened=fast();assert.equal(reopened.sync('p1',intent).result,'duplicate');reopened.close();
 assert.throws(()=>openAuthority(path,()=>0,()=>0,undefined,{...admission,expectedPin:'0'.repeat(64)}),/authentication/);
 assert.throws(()=>openAuthority(path,()=>0,()=>0,undefined,{...admission,publicKey:generateKeyPairSync('ed25519').publicKey}),/authentication/);
 writeFileSync(path+'-journal','untrusted');assert.throws(fast,/journal-free/);rmSync(path+'-journal');
 const db=new DatabaseSync(path);const row=db.prepare('SELECT event FROM chronicle WHERE revision=1').get();
 db.prepare('UPDATE chronicle SET event=? WHERE revision=1').run(row.event.replace('"p1"','"p2"'));db.close();
 assert.throws(fast,/image mismatch/);
 assert.throws(()=>attestFrozenAuthority(path,world,fingerprintFrozenImage(path).sha,privateKey),/history/i);
 assert.throws(()=>openAuthority(path,()=>0,()=>0),/history/i);
});

test('operator CLI proof is admitted by actual Node host with independently supplied public key and pin',{timeout:20000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'jw376-host-')),path=join(dir,'shared.sqlite'),world=initialize(path);
 const key=join(dir,'offline.pem'),pub=join(dir,'public.pem'),proof=join(dir,'proof.json'),{privateKey,publicKey}=generateKeyPairSync('ed25519');
 writeFileSync(key,privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600});writeFileSync(pub,publicKey.export({type:'spki',format:'pem'}));
 const cli=spawnSync(process.execPath,['tools/attest-authority-image.mjs',path,world,fingerprintFrozenImage(path).sha,key,proof],{encoding:'utf8'});
 assert.equal(cli.status,0,cli.stderr);const {pin}=JSON.parse(cli.stdout);
 const child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:'0',VALLEY_DIR:dir,VALLEY_P1:'a'.repeat(64),VALLEY_P2:'b'.repeat(64),VALLEY_STARTUP_PROOF:proof,VALLEY_STARTUP_PUBLIC_KEY:pub,VALLEY_STARTUP_PIN:pin}});
 t.after(async()=>{if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGTERM');await exited;}rmSync(dir,{recursive:true,force:true});});
 const [port]=await Promise.race([once(child,'message'),once(child,'exit').then(()=>{throw Error('Proof host failed to start');})]);
 const origin='http://127.0.0.1:'+port,response=await fetch(origin+'/pair',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify('a'.repeat(64))});
 assert.equal(response.status,204);const cookie=response.headers.get('set-cookie').split(';')[0];
 const state=await (await fetch(origin+'/sync',{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:'null'})).json();assert.equal(state.world,world);assert.equal(state.sequence,0);
});
