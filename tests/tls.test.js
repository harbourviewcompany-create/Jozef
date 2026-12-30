import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes} from 'node:crypto';
import {request} from 'node:https';
import {initialize} from '../.typed-build/server/world.js';

test('trusted TLS, strict origin, one-use pairing and secure cookie',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-tls-'));
 let host;
 t.after(async()=>{
  // Close the child before removing its live SQLite files, even on assertion
  // failure. Removing an active host directory can leave its pulse running.
  try{if(host&&host.exitCode===null&&host.signalCode===null){const exit=once(host,'exit');host.kill();await exit;}}
  finally{rmSync(dir,{recursive:true,force:true});}
 });
 initialize(join(dir,'shared.sqlite'));
 const key=join(dir,'key.pem'),cert=join(dir,'cert.pem');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost','-keyout',key,'-out',cert],{stdio:'ignore'});
 const invite=randomBytes(32).toString('hex');
 host=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:'0',VALLEY_DIR:dir,VALLEY_ORIGIN:'https://localhost',VALLEY_KEY:key,VALLEY_CERT:cert,VALLEY_P1:invite,VALLEY_P2:randomBytes(32).toString('hex')}});
 const [port]=await Promise.race([once(host,'message'),once(host,'exit').then(()=>{throw Error('TLS startup failed');})]);
 function post(path,origin,cookie=''){
  return new Promise((resolve,reject)=>{
   const req=request({hostname:'127.0.0.1',servername:'localhost',port,ca:readFileSync(cert),method:'POST',path,headers:{host:'localhost',origin,cookie,'Content-Type':'application/json'}},res=>{
    res.resume();resolve({status:res.statusCode,cookie:res.headers['set-cookie']?.[0]});
   });
   req.on('error',reject);req.end(JSON.stringify(path==='/pair'?invite:null));
  });
 }
 const origin='https://localhost';
 assert.equal((await post('/pair','https://other.invalid')).status,403);
 const paired=await post('/pair',origin);
 assert.equal(paired.status,204);
 assert.match(paired.cookie,/^__Host-valley=.*HttpOnly.*Secure/);
 assert.equal((await post('/pair',origin)).status,401);
 assert.equal((await post('/sync',origin,paired.cookie.split(';')[0])).status,200);
});
