import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import http from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {signed} from '../tools/offsite.mjs';

const key='a'.repeat(64);
function start(env){
 const child=spawn(process.execPath,['tools/hosted.mjs'],{env:{VALLEY_P1:key,VALLEY_P2:'b'.repeat(64),...env}});
 let output='';child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
 return {child,output:()=>output,exit:new Promise(r=>child.on('exit',r)),
  async ready(){for(let i=0;i<200;i++){if(output.includes('Valley host ready'))return;await new Promise(r=>setTimeout(r,50));}assert.fail(output);}};
}
const request=(port,path,options={},body)=>new Promise((resolve,reject)=>{
 const r=http.request({host:'127.0.0.1',port,path,...options},res=>{res.resume();resolve(res);});r.on('error',reject);r.end(body);
});

test('hosted entry creates a world once, pairs through a TLS proxy and survives restart',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-hosted-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const port=20000+Math.floor(Math.random()*20000),origin='https://valley.example';
 const env={VALLEY_DIR:join(dir,'valley'),PORT:String(port),VALLEY_BIND:'127.0.0.1',VALLEY_ORIGIN:origin,VALLEY_TLS_PROXY:'1'};
 const first=start({...env,VALLEY_INIT:'1'});t.after(()=>first.child.kill('SIGKILL'));await first.ready();
 assert.match(first.output(),/Created world/);
 const paired=await request(port,'/pair',{method:'POST',headers:{Host:'valley.example',Origin:origin,'Content-Type':'application/json'}},JSON.stringify(key));
 assert.equal(paired.statusCode,204);
 assert.match(paired.headers['set-cookie'][0],/^__Host-valley=.*Secure/);
 assert.equal(paired.headers['x-frame-options'],'DENY');
 assert.equal((await request(port,'/',{headers:{Host:'wrong.example'}})).statusCode,403);
 first.child.kill('SIGKILL');await first.exit;
 const second=start(env);t.after(()=>second.child.kill('SIGKILL'));await second.ready();
 assert.doesNotMatch(second.output(),/Created world/);
});

test('hosted entry refuses to run outside the volume and never invents a world',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-hosted-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const unsafe=start({VALLEY_DIR:join(dir,'valley'),RAILWAY_ENVIRONMENT:'production'});
 assert.notEqual(await unsafe.exit,0);
 assert.match(unsafe.output(),/inside the attached volume/);
 const empty=start({VALLEY_DIR:join(dir,'valley'),PORT:'0'});
 assert.notEqual(await empty.exit,0);
});

test('off-site requests are signed for a virtual-hosted bucket',()=>{
 const r=signed({endpoint:'https://s3.example',bucket:'b',region:'auto',accessKey:'AK',secretKey:'SK'},'PUT','id/a.valley','x',new Date('2026-01-02T03:04:05Z'));
 assert.equal(r.url,'https://b.s3.example/id/a.valley');
 assert.match(r.headers.Authorization,/^AWS4-HMAC-SHA256 Credential=AK\/20260102\/auto\/s3\/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=[0-9a-f]{64}$/);
});
