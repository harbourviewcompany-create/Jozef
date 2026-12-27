import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {initialize,openAuthority,backup,recover} from '../.typed-build/server/world.js';

test('co-op host serves explicit diagnostic page and provenance JSON with strict allowlist',{timeout:30000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-static-'));
 initialize(join(dir,'shared.sqlite'));
 const host=fork('.typed-build/server/host.js',[],{env:{PORT:'0',VALLEY_DIR:dir,VALLEY_P1:'a'.repeat(64),VALLEY_P2:'b'.repeat(64)}});
 t.after(()=>{host.kill();rmSync(dir,{recursive:true,force:true});});
 const [port]=await once(host,'message'),origin='http://127.0.0.1:'+port;

 const page=await fetch(origin+'/gpu-certification.html');
 assert.equal(page.status,200);assert.match(page.headers.get('content-type')??'',/text\/html/);
 assert.match(await page.text(),/\/game\/frontier-certification-page\.js/);

 const meta=await fetch(origin+'/gpu-certification-build.json');
 assert.equal(meta.status,200);assert.match(meta.headers.get('content-type')??'',/^application\/json/);
 assert.equal(typeof (await meta.json()).source,'string');

 assert.equal((await fetch(origin+'/shared?frontier=1')).status,200);
 for(const missing of ['/other.json','/package.json','/.env','/server/world.js'])assert.equal((await fetch(origin+missing)).status,404,missing);
});

test('backup export stays exact and consistent after short-lock snapshot read',t=>{
 const dir=mkdtempSync(join(tmpdir(),'valley-snapshot-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const db=join(dir,'shared.sqlite'),copy=join(dir,'export.valley'),restored=join(dir,'restored.sqlite');
 const id=initialize(db),authority=openAuthority(db);
 const start=authority.sync('p1'),p=JSON.parse(start.raw).entities.p1.position;
 const request={version:2,expectedActor:'p1',world:start.world,sequence:1,revision:0,action:{type:'mine',position:{x:p.x,y:p.y-1,z:p.z}}};
 assert.equal(authority.sync('p1',request).result,'accepted');
 authority.close();
 assert.equal(backup(db,copy),id);
 assert.equal(recover(copy,restored,id),id);
});
