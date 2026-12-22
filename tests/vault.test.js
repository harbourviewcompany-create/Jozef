import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,copyFileSync,rmSync,readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {initialize,openAuthority,recover} from '../.typed-build/server/world.js';
import {enroll,replicate,drill} from '../.typed-build/server/vault.js';

function setup(t){
 const local=mkdtempSync(join(tmpdir(),'world-'));
 t.after(()=>rmSync(local,{recursive:true,force:true}));
 const db=join(local,'world'),id=initialize(db);
 return {db,id,local};
}
test('reject missing and same-filesystem destinations',t=>{
 const {db,id,local}=setup(t);
 assert.throws(()=>enroll(db,local,id),/separate/);
 assert.throws(()=>replicate(db,local+'/missing',id),/ENOENT/);
});

test('second filesystem survives source loss, refuses rollback, and preserves earlier copies', {skip:process.platform!=='linux'},t=>{
 const {db,id}=setup(t);
 const folder=mkdtempSync('/dev/shm/valley-');
 t.after(()=>rmSync(folder,{recursive:true,force:true}));
 const run=()=>replicate(db,folder,id);
 assert.throws(run);
 enroll(db,folder,id);
 assert.throws(()=>enroll(db,folder,id));
 assert.throws(()=>replicate(db,folder,'other'));
 mkdirSync(join(folder,'.writing'));assert.throws(run,/EEXIST/);rmSync(join(folder,'.writing'),{recursive:true});
 const first=run();
 assert.equal(first.created,true);
 assert.equal(run().created,false);
 copyFileSync(db,db+'.old');
 const host=openAuthority(db,()=>0,()=>0);
 const action={type:'mine',position:{x:1,y:0,z:0}};
 const intent={action,version:2,world:id,expectedActor:'p1',sequence:1,revision:0};
 assert.equal(host.sync('p1',intent).result,'accepted');
 host.close();
 const second=run();
 assert.equal(second.p1,1);
 const file=join(folder,second.name),bytes=readFileSync(file);
 copyFileSync(db+'.old',db);
 assert.throws(run,/Rollback/);
 assert.deepEqual(readFileSync(file),bytes);
 rmSync(db);rmSync(db+'.id');rmSync(db+'.old');
 recover(file,db,id);
 const next=openAuthority(db,()=>0,()=>0);
 const reply=next.sync('p1',intent);
 assert.equal(reply.result,'duplicate');
 assert.equal(JSON.parse(reply.raw).players.p1.dirt,1);next.close();
 writeFileSync(file,'broken');
 assert.throws(run);
 assert.throws(()=>drill(file,id));
 assert.equal(drill(join(folder,first.name),id).p1,0);
 assert.equal(readdirSync(folder).length,3);
});

test('retention leaves 32 verified generations and unrelated files alone',{skip:process.platform!=='linux'},t=>{
 const {db,id}=setup(t);
 const folder=mkdtempSync('/dev/shm/retention-');
 t.after(()=>rmSync(folder,{recursive:true,force:true}));
 enroll(db,folder,id);
 writeFileSync(join(folder,'notes'),'keep');
 const host=openAuthority(db,()=>0,()=>0);
 t.after(()=>host.close());
 for(let n=0;n<34;n++){
  const action={type:'move',dx:n%2?1:-1,dz:0};
  assert.equal(host.sync('p1',{world:id,revision:n,sequence:n+1,version:2,expectedActor:'p1',action}).result,'accepted');
  replicate(db,folder,id);
 }
 const entries=readdirSync(folder).filter(x=>x.endsWith('.valley')).sort();
 assert.equal(entries.length,32);
 assert.equal(drill(join(folder,entries[0]),id).p1,3);
 assert.equal(drill(join(folder,entries.at(-1)),id).p1,34);
 assert.equal(readFileSync(join(folder,'notes'),'utf8'),'keep');
});
