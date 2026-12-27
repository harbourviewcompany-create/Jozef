import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import http from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as wait} from 'node:timers/promises';
import {initialize} from '../.typed-build/server/world.js';

test('a locked session database does not stop the host',{timeout:60000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-lock-'));
 initialize(join(dir,'shared.sqlite'));
 const key='a'.repeat(64);
 const host=fork('.typed-build/server/host.js',[],{silent:true,env:{PORT:'0',VALLEY_DIR:dir,VALLEY_P1:key,VALLEY_P2:'b'.repeat(64)}});
 t.after(()=>{host.kill();rmSync(dir,{recursive:true,force:true});});
 const [port]=await once(host,'message');
 const origin='http://127.0.0.1:'+port;
 const send=(path,options,body)=>new Promise((resolve,reject)=>{
  const request=http.request(origin+path,options,resolve);request.on('error',reject);request.end(body);
 });
 const paired=await send('/pair',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'}},JSON.stringify(key));
 paired.resume();
 const Cookie=paired.headers['set-cookie'][0].split(';')[0];
 const updates=await send('/changes',{headers:{Cookie}});
 updates.resume();t.after(()=>updates.destroy());
 const lock=new DatabaseSync(join(dir,'devices.sqlite'));
 lock.exec('BEGIN EXCLUSIVE');
 // Longer than the 15 second heartbeat that used to crash the process.
 await wait(17000);
 assert.equal(host.exitCode,null);
 lock.exec('COMMIT');lock.close();
 const page=await send('/',{});page.resume();
 assert.equal(page.statusCode,200);
});
