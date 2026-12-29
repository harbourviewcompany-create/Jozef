import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import http from 'node:http';
import {initialize} from '../.typed-build/server/world.js';

test('graceful shutdown drains SSE, fences incomplete commands, then hard crash preserves exact receipts',{timeout:20000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'jw375-drain-')),world=initialize(join(dir,'shared.sqlite'));
 let child;
 async function start(port){
  child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:String(port),VALLEY_DIR:dir,VALLEY_P1:'a'.repeat(64),VALLEY_P2:'b'.repeat(64)}});
  const [bound]=await Promise.race([once(child,'message'),once(child,'exit').then(()=>{throw Error('host failed');})]);return bound;
 }
 async function stop(signal='SIGTERM'){const exited=once(child,'exit');child.kill(signal);return exited;}
 t.after(async()=>{if(child&&child.exitCode===null&&child.signalCode===null)await stop('SIGKILL');rmSync(dir,{recursive:true,force:true});});
 const port=await start(0),origin='http://127.0.0.1:'+port;
 const send=(data,Cookie,path='/sync')=>fetch(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(Cookie?{Cookie}:{})},body:JSON.stringify(data)});
 const device=async secret=>{const res=await send(secret,null,'/pair');assert.equal(res.status,204);return res.headers.get('set-cookie').split(';')[0];};
 const p1=await device('a'.repeat(64)),p2=await device('b'.repeat(64));
 const action=(actor,sequence,revision,dx,dz)=>({version:2,world,expectedActor:actor,sequence,revision,action:{type:'move',dx,dz}});
 const a=action('p1',1,0,-1,0),b=action('p2',1,1,0,1),blocked=action('p1',2,2,1,0);
 assert.equal((await (await send(a,p1)).json()).result,'accepted');
 assert.equal((await (await send(b,p2)).json()).result,'accepted');
 const sse=await new Promise((resolve,reject)=>{const req=http.get(origin+'/changes',{headers:{Cookie:p2}},resolve);req.on('error',reject);});
 assert.equal(sse.statusCode,200);sse.resume();const ended=once(sse,'end');
 const raw=JSON.stringify(blocked);let response;
 const result=new Promise(resolve=>{const req=http.request(origin+'/sync',{method:'POST',headers:{Origin:origin,Cookie:p1,'Content-Type':'application/json','Content-Length':Buffer.byteLength(raw)}},res=>{res.resume();resolve(res.statusCode);});req.on('error',()=>resolve('closed'));req.write(raw.slice(0,-1));response=req;});
 await once(response,'socket');
 const graceful=stop();await ended;response.end(raw.slice(-1));
 assert.ok([503,'closed'].includes(await result));
 assert.deepEqual(await graceful,[0,null]);
 await start(port);
 const p1state=await (await send(null,p1)).json();assert.equal(p1state.sequence,1);assert.equal(p1state.frame.fields.revision,2);
 assert.equal((await (await send(a,p1)).json()).result,'duplicate');
 assert.equal((await (await send(b,p2)).json()).result,'duplicate');
 assert.equal((await (await send(blocked,p1)).json()).result,'accepted');
 assert.deepEqual(await stop('SIGKILL'),[null,'SIGKILL']);await start(port);
 const recovered=await (await send(blocked,p1)).json();assert.equal(recovered.result,'duplicate');assert.equal(recovered.frame.fields.revision,3);
});

test('drain deadline closes an admitted incomplete HTTP body without waiting indefinitely',{timeout:20000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'jw375-deadline-'));initialize(join(dir,'shared.sqlite'));
 const child=fork('.typed-build/server/host.js',[],{env:{...process.env,PORT:'0',VALLEY_DIR:dir,VALLEY_P1:'a'.repeat(64),VALLEY_P2:'b'.repeat(64)}});
 t.after(async()=>{if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGKILL');await exited;}rmSync(dir,{recursive:true,force:true});});
 const [port]=await Promise.race([once(child,'message'),once(child,'exit').then(()=>{throw Error('host failed');})]);
 const origin='http://127.0.0.1:'+port;
 // The 100 response confirms the actual host received headers, not merely
 // that the local client allocated a socket. Never complete the body.
 const request=http.request(origin+'/pair',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','Content-Length':66,Expect:'100-continue'}});
 const disconnected=new Promise(resolve=>request.on('error',resolve));
 const continued=once(request,'continue');request.flushHeaders();await continued;request.write('"a');
 const begin=performance.now(),exited=once(child,'exit');child.kill('SIGTERM');
 const error=await disconnected;assert.equal(error.code,'ECONNRESET');
 assert.deepEqual(await exited,[0,null]);
 const elapsed=performance.now()-begin;assert.ok(elapsed>=1500&&elapsed<8000,`drain duration ${elapsed}`);
});
