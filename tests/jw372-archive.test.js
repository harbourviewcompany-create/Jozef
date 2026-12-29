import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {initialize,openAuthority,backup,recover} from '../.typed-build/server/world.js';
import {publishTrustedArchive,auditTrustedArchive,reconcileTrustedPin,restoreTrustedArchive} from '../.typed-build/server/trusted-archive.js';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'jw372-')),vault=mkdtempSync('/dev/shm/jw372-'),pins=join(dir,'pins');
 mkdirSync(pins,{mode:0o700});
 t.after(()=>{rmSync(dir,{recursive:true,force:true});rmSync(vault,{recursive:true,force:true});});
 const {privateKey,publicKey}=generateKeyPairSync('ed25519'),db=join(dir,'world'),world=initialize(db);
 const genesis=join(dir,'genesis.valley');backup(db,genesis);
 const authority=openAuthority(db,()=>0,()=>0);
 const intent={world,revision:0,sequence:1,version:2,expectedActor:'p1',action:{type:'move',dx:1,dz:0}};
 assert.equal(authority.sync('p1',intent).result,'accepted');authority.close();
 const newer=join(dir,'newer.valley');backup(db,newer);
 const publish=(source,previous=null)=>publishTrustedArchive(source,vault,pins,world,privateKey,previous);
 const audit=pin=>auditTrustedArchive(vault,pins,world,publicKey,pin);
 return {dir,vault,pins,world,db,genesis,newer,privateKey,publicKey,publish,audit,intent};
}
test('authenticated generations restore after source loss, preserve commands and reject stale pins',{skip:process.platform!=='linux'},t=>{
 const f=fixture(t),first=f.publish(f.genesis),next=f.publish(f.newer,first.pin);
 assert.equal(next.generation,2);assert.equal(f.publish(f.newer,next.pin).created,false);
 assert.throws(()=>f.publish(f.genesis,next.pin),/rollback/i);
 assert.throws(()=>f.audit(first.pin),/pin mismatch/i);
 assert.throws(()=>f.publish(f.newer,first.pin),/pin mismatch/i);
 const other=generateKeyPairSync('ed25519');
 assert.throws(()=>auditTrustedArchive(f.vault,f.pins,f.world,other.publicKey,next.pin),/signature/i);
 assert.equal(f.audit(next.pin).revision,1);
 rmSync(f.db);rmSync(f.db+'.id');rmSync(f.genesis);rmSync(f.newer);
 const dest=join(f.dir,'restored');
 restoreTrustedArchive(f.vault,f.pins,f.world,f.publicKey,next.pin,dest);
 const authority=openAuthority(dest,()=>0,()=>0);
 assert.equal(authority.sync('p1',f.intent).result,'duplicate');authority.close();
 const archives=readdirSync(f.vault).filter(x=>x.endsWith('.valley'));
 assert.equal(archives.length,2);
 assert.equal(readdirSync(f.pins).filter(x=>x.endsWith('.pin')).length,2);
});
test('valid divergent branch, archive mutation and deleted intermediate pin fail closed',{skip:process.platform!=='linux'},t=>{
 const f=fixture(t),first=f.publish(f.genesis),next=f.publish(f.newer,first.pin);
 const fork=join(f.dir,'fork'),forkArchive=join(f.dir,'fork.valley');recover(f.genesis,fork,f.world);
 const h=openAuthority(fork,()=>0,()=>0);
 assert.equal(h.sync('p1',{...f.intent,action:{type:'move',dx:-1,dz:0}}).result,'accepted');h.close();backup(fork,forkArchive);
 assert.throws(()=>f.publish(forkArchive,next.pin),/Divergent/);
 const path=f.audit(next.pin).archive,bytes=readFileSync(path);writeFileSync(path,'tampered');
 assert.throws(()=>f.audit(next.pin),/Archive bytes changed/);writeFileSync(path,bytes);
 const manifest=join(f.vault,next.pin+'.manifest'),m=readFileSync(manifest);writeFileSync(manifest,'tampered');
 assert.throws(()=>f.audit(next.pin),/Manifest digest/);writeFileSync(manifest,m);
 rmSync(join(f.pins,'0000000000000001.pin'));
 assert.throws(()=>f.audit(next.pin),/Missing trusted pin/);
});
test('publication interruption before and after pin link is recoverable without overwriting',{skip:process.platform!=='linux'},t=>{
 const f=fixture(t),key=join(f.dir,'key.pem');writeFileSync(key,f.privateKey.export({type:'pkcs8',format:'pem'}),{mode:0o600});
 function interrupted(source,expected,after){
  return spawnSync(process.execPath,['--input-type=module','-e',`
   import fs from 'node:fs';import {syncBuiltinESMExports} from 'node:module';import {createPrivateKey} from 'node:crypto';
   const [source,vault,pins,world,key,expected,after]=process.argv.slice(1);
   const link=fs.linkSync;fs.linkSync=(src,dst)=>{if(dst.endsWith('.pin')){if(after==='true')link(src,dst);process.kill(process.pid,'SIGKILL');}return link(src,dst);};syncBuiltinESMExports();
   const {publishTrustedArchive}=await import('./.typed-build/server/trusted-archive.js');
   publishTrustedArchive(source,vault,pins,world,createPrivateKey(fs.readFileSync(key)),expected==='-'?null:expected);
  `,source,f.vault,f.pins,f.world,key,expected??'-',String(after)],{encoding:'utf8'});
 }
 let run=interrupted(f.genesis,null,false);assert.equal(run.signal,'SIGKILL');
 assert.equal(readdirSync(f.pins).filter(x=>x.endsWith('.pin')).length,0);
 assert.equal(readdirSync(f.vault).filter(x=>x.endsWith('.manifest')).length,1);
 const first=f.publish(f.genesis);assert.equal(first.generation,1);
 run=interrupted(f.newer,first.pin,true);assert.equal(run.signal,'SIGKILL');
 const recovered=reconcileTrustedPin(f.vault,f.pins,f.world,f.publicKey,first.pin);
 assert.equal(recovered.advanced,true);assert.equal(recovered.generation,2);
 const next=recovered.pin;assert.equal(next,readFileSync(join(f.pins,'0000000000000002.pin'),'utf8'));
 assert.deepEqual(reconcileTrustedPin(f.vault,f.pins,f.world,f.publicKey,next),{pin:next,generation:2,advanced:false});
 assert.throws(()=>reconcileTrustedPin(f.vault,f.pins,f.world,f.publicKey,null),/single successor/);
 assert.equal(f.audit(next).revision,1);
 assert.throws(()=>f.publish(f.newer,first.pin),/pin mismatch/i);
 assert.equal(f.publish(f.newer,next).created,false);
});
test('refuses colocated custody and wrong world',{skip:process.platform!=='linux'},t=>{
 const f=fixture(t),same=join(f.dir,'same');mkdirSync(same,{mode:0o700});
 assert.throws(()=>publishTrustedArchive(f.genesis,same,f.pins,f.world,f.privateKey,null),/separate/);
 assert.throws(()=>publishTrustedArchive(f.genesis,f.vault,f.pins,'wrong',f.privateKey,null),/identity/i);
});

test('a valid shortened legacy-style chronicle cannot discard independently pinned history',{skip:process.platform!=='linux'},t=>{
 const f=fixture(t),first=f.publish(f.newer);
 const h=openAuthority(f.db,()=>0,()=>0);
 assert.equal(h.sync('p1',{...f.intent,sequence:2,revision:1,action:{type:'move',dx:-1,dz:0}}).result,'accepted');h.close();
 const full=join(f.dir,'full.valley');backup(f.db,full);
 const raw=JSON.parse(readFileSync(full,'utf8')),state=JSON.parse(raw.body);
 const hash=s=>createHash('sha256').update(s).digest('hex');
 state.origin=hash(state.events[0]);state.events=state.events.slice(1);
 const body=JSON.stringify(state),short=join(f.dir,'short.valley');
 writeFileSync(short,JSON.stringify({body,checksum:hash(body)}),{mode:0o600});
 assert.throws(()=>f.publish(short,first.pin),/prefix removed/);
 assert.equal(f.publish(full,first.pin).generation,2);
});

test('lost pin acknowledgement recovery refuses wrong anchors, missing pins and corrupt historical bytes',{skip:process.platform!=='linux'},t=>{
 const f=fixture(t),reconcile=expected=>reconcileTrustedPin(f.vault,f.pins,f.world,f.publicKey,expected);
 assert.deepEqual(reconcile(null),{pin:null,generation:0,advanced:false});
 assert.throws(()=>reconcile('a'.repeat(64)),/missing/);
 const first=f.publish(f.genesis);assert.equal(reconcile(null).pin,first.pin);
 const old=f.audit(first.pin).archive,bytes=readFileSync(old);
 const next=f.publish(f.newer,first.pin);
 assert.throws(()=>reconcile('a'.repeat(64)),/single successor/);
 const wrong=generateKeyPairSync('ed25519');
 assert.throws(()=>reconcileTrustedPin(f.vault,f.pins,f.world,wrong.publicKey,first.pin),/signature/);
 writeFileSync(old,'corruption');
 assert.throws(()=>reconcile(first.pin),/Archive bytes changed/);
 assert.throws(()=>f.publish(f.newer,next.pin),/Archive bytes changed/);
 writeFileSync(old,bytes);
 rmSync(join(f.pins,'0000000000000002.pin'));
 assert.throws(()=>reconcile(next.pin),/single successor/);
});
