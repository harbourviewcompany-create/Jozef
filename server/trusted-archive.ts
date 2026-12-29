// Independent, offline portable-save custody. No dependency on the live host.
import {createHash,createPublicKey,sign,verify,type KeyObject} from 'node:crypto';
import {chmodSync,closeSync,copyFileSync,fsyncSync,linkSync,lstatSync,mkdtempSync,openSync,readFileSync,readSync,readdirSync,rmSync,writeFileSync,constants} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {isDeepStrictEqual} from 'node:util';
import {root,digest} from './history.js';
import {recover,verifiedRecord} from './world.js';
import {drill} from './vault.js';

const hex=/^[a-f0-9]{64}$/;
const pinPattern=/^([0-9]{16})\.pin$/;
type Record=ReturnType<typeof verifiedRecord>;
type Manifest={version:1;world:string;key:string;generation:number;parent:string|null;archive:string;
 p1:number;p2:number;clock:number;farmAt:number;head:string;count:number};
type Sealed={payload:string;signature:string};
function requireHash(value:string){if(typeof value!=='string'||!hex.test(value))throw Error('Invalid archive digest');return value;}
function flush(path:string){const fd=openSync(path,'r');try{fsyncSync(fd);}finally{closeSync(fd);}}
function regular(path:string){if(!lstatSync(path).isFile())throw Error('Expected regular archive file');}
function hashFile(path:string){
 regular(path);
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW),buffer=Buffer.alloc(65536),hash=createHash('sha256');
 try{for(let n=readSync(fd,buffer);n>0;n=readSync(fd,buffer))hash.update(buffer.subarray(0,n));return hash.digest('hex');}
 finally{closeSync(fd);}
}
function keyId(pub:KeyObject){
 if(pub.type!=='public'||pub.asymmetricKeyType!=='ed25519')throw Error('Require Ed25519 public key');
 return createHash('sha256').update(pub.export({type:'spki',format:'der'})).digest('hex');
}
function privateDirectory(path:string){
 const info=lstatSync(path);
 if(!info.isDirectory()||(info.mode&0o077)!==0)throw Error('Require private archive and pin directories');
 return info;
}
function location(vault:string,pins:string){
 const a=privateDirectory(vault),b=privateDirectory(pins);
 if(a.dev===b.dev)throw Error('Require separate archive and trusted pin filesystems');
 return ()=>{const x=privateDirectory(vault),y=privateDirectory(pins);
  if(x.dev!==a.dev||x.ino!==a.ino||y.dev!==b.dev||y.ino!==b.ino)throw Error('Archive or pin directory replaced');
 };
}
function writeImmutable(source:string,destination:string,expected:string){
 try{linkSync(source,destination);}catch(error){
  if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;
  if(hashFile(destination)!==expected)throw Error('Conflicting immutable publication');
 }
 if(hashFile(destination)!==expected)throw Error('Publication verification failed');
}
function progress(r:Record){
 return {p1:r.p1.sequence,p2:r.p2.sequence,clock:r.raw.clock,farmAt:r.farmAt??0,head:r.head??root(r),count:r.events?.length??0};
}
function ancestry(previous:Record,next:Record){
 const a=progress(previous),b=progress(next);
 if(next.id!==previous.id||b.p1<a.p1||b.p2<a.p2||b.clock<a.clock||b.farmAt<a.farmAt)throw Error('Archive rollback');
 const before=a.p1+a.p2,total=b.p1+b.p2,index=before-(total-b.count);
 // Legacy saves can begin their chronicle at a nonzero revision, but once
 // independently retained, that exact prefix may never disappear.
 if(a.count>0&&(previous.origin!==next.origin||before-a.count!==total-b.count||b.count<a.count))
  throw Error('Archive history prefix removed');
 const at=before===total?b.head:index===0?next.origin: index>0&&next.events?.[index-1]?digest(next.events[index-1]!):undefined;
 if(at!==a.head)throw Error('Divergent archive ancestry');
 if(before===total&&a.clock===b.clock&&a.farmAt===b.farmAt&&!isDeepStrictEqual(previous,next))throw Error('Divergent same-checkpoint archive');
}
function readManifest(vault:string,id:string,pub:KeyObject,world:string):Manifest{
 const path=join(vault,requireHash(id)+'.manifest');
 regular(path);if(lstatSync(path).size>8192)throw Error('Oversized manifest');
 const raw=readFileSync(path,'utf8');
 if(digest(raw)!==id)throw Error('Manifest digest mismatch');
 const sealed=JSON.parse(raw) as Sealed;
 if(typeof sealed.payload!=='string'||typeof sealed.signature!=='string'||!verify(null,Buffer.from(sealed.payload),pub,Buffer.from(sealed.signature,'base64')))
  throw Error('Manifest signature invalid');
 const m=JSON.parse(sealed.payload) as Manifest;
 if(m.version!==1||m.world!==world||m.key!==keyId(pub)||!Number.isSafeInteger(m.generation)||m.generation<1||
  ![m.p1,m.p2,m.clock,m.farmAt,m.count].every(n=>Number.isSafeInteger(n)&&n>=0)||!Number.isSafeInteger(m.p1+m.p2)||m.count>m.p1+m.p2)
  throw Error('Invalid manifest identity or progress');
 requireHash(m.archive);requireHash(m.head);if(m.parent!==null)requireHash(m.parent);
 return m;
}
function pinFile(generation:number){return String(generation).padStart(16,'0')+'.pin';}
function chain(vault:string,pins:string,pub:KeyObject,world:string,expected:string|null){
 const files=readdirSync(pins).filter(x=>pinPattern.test(x)).sort();
 let previous:string|null=null,latest:Manifest|undefined;
 for(let i=0;i<files.length;i++){
  const name=files[i]!;
  if(name!==pinFile(i+1))throw Error('Missing trusted pin generation');
  const path=join(pins,name);regular(path);if(lstatSync(path).size!==64)throw Error('Invalid trusted pin');
  const id=requireHash(readFileSync(path,'utf8')),m=readManifest(vault,id,pub,world);
  if(m.generation!==i+1||m.parent!==previous)throw Error('Broken trusted pin ancestry');
  previous=id;latest=m;
 }
 if(previous!==expected)throw Error('Trusted pin mismatch or rollback');
 return latest;
}
function record(vault:string,m:Manifest){
 const path=join(vault,m.archive+'.valley');
 if(hashFile(path)!==m.archive)throw Error('Archive bytes changed');
 const r=verifiedRecord(path,m.world);
 if(!isDeepStrictEqual(progress(r),{p1:m.p1,p2:m.p2,clock:m.clock,farmAt:m.farmAt,head:m.head,count:m.count}))
  throw Error('Manifest progress mismatch');
 return r;
}
// The pin is the commit point. Orphan data/manifest after interruption is safe;
// retry reuses matching content, never overwrites it. Concurrent forks cannot
// both publish the same numbered pin. An external expected pin remains mandatory.
export function publishTrustedArchive(source:string,vault:string,pins:string,world:string,secret:KeyObject,expected:string|null){
 if(secret.type!=='private'||secret.asymmetricKeyType!=='ed25519')throw Error('Require offline Ed25519 private key');
 const pub=createPublicKey(secret),check=location(vault,pins);
 regular(source);if(lstatSync(source).dev===lstatSync(vault).dev)throw Error('Archive must be on a separate source filesystem');
 const prior=chain(vault,pins,pub,world,expected);
 // Never extend a signed chain with a missing or corrupted retained generation.
 if(prior&&expected)auditTrustedArchive(vault,pins,world,pub,expected);
 const stage=mkdtempSync(join(vault,'.pending-')),pinStage=mkdtempSync(join(pins,'.pending-'));
 try{
  const path=join(stage,'source.valley');copyFileSync(source,path,constants.COPYFILE_EXCL);chmodSync(path,0o600);flush(path);
  const archive=hashFile(path),next=verifiedRecord(path,world);
  if(prior){ancestry(record(vault,prior),next);
   if(prior.archive===archive)return {pin:expected!,generation:prior.generation,created:false};
  }
  drill(path,world);
  const generation=(prior?.generation??0)+1;
  const m:Manifest={version:1,world,key:keyId(pub),generation,parent:expected,archive,...progress(next)};
  const payload=JSON.stringify(m),raw=JSON.stringify({payload,signature:sign(null,Buffer.from(payload),secret).toString('base64')});
  const pin=digest(raw),manifest=join(stage,'manifest'),pinPath=join(pinStage,'pin');
  writeFileSync(manifest,raw,{flag:'wx',mode:0o600,flush:true});
  writeFileSync(pinPath,pin,{flag:'wx',mode:0o600,flush:true});
  check();writeImmutable(path,join(vault,archive+'.valley'),archive);
  writeImmutable(manifest,join(vault,pin+'.manifest'),pin);flush(vault);
  // Verify prior again before publishing, then atomically admit exactly one
  // generation. If a different writer wins after this check, link fails closed.
  check();chain(vault,pins,pub,world,expected);
  writeImmutable(pinPath,join(pins,pinFile(generation)),digest(pin));flush(pins);
  return {pin,generation,created:true};
 }finally{rmSync(stage,{recursive:true,force:true});rmSync(pinStage,{recursive:true,force:true});}
}
export function auditTrustedArchive(vault:string,pins:string,world:string,pub:KeyObject,expected:string){
 const check=location(vault,pins),latest=chain(vault,pins,pub,world,requireHash(expected));
 if(!latest)throw Error('Missing trusted archive');
 let previous:Record|undefined;
 // Audit every retained generation, not just the latest.
 for(let i=1;i<=latest.generation;i++){
  const pin=readFileSync(join(pins,pinFile(i)),'utf8'),m=readManifest(vault,pin,pub,world),r=record(vault,m);
  if(previous)ancestry(previous,r);
  previous=r;
 }
 check();chain(vault,pins,pub,world,expected);
 const archive=join(vault,latest.archive+'.valley');drill(archive,world);
 return {pin:expected,generation:latest.generation,archive,revision:latest.p1+latest.p2};
}
// Recover a lost publication acknowledgement using the independently retained
// previous pin. Only one authenticated successor may be proposed; no pin is
// written and no caller trust state is changed. Operator retains returned pin.
export function reconcileTrustedPin(vault:string,pins:string,world:string,pub:KeyObject,expected:string|null){
 const check=location(vault,pins);
 if(expected!==null)requireHash(expected);
 const files=readdirSync(pins).filter(x=>pinPattern.test(x)).sort();
 if(!files.length){
  if(expected!==null)throw Error('Trusted pin missing or rolled back');
  return {pin:null,generation:0,advanced:false};
 }
 const last=join(pins,files[files.length-1]!);regular(last);
 if(lstatSync(last).size!==64)throw Error('Invalid trusted pin');
 const candidate=requireHash(readFileSync(last,'utf8'));
 const latest=chain(vault,pins,pub,world,candidate);
 if(!latest)throw Error('Missing trusted archive');
 if(candidate!==expected&&latest.parent!==expected)throw Error('Not a single successor of independently retained pin');
 const audit=auditTrustedArchive(vault,pins,world,pub,candidate);
 // A killed writer may have linked the pin but not synced its directory.
 // Confirm durability before returning the acknowledged candidate.
 check();flush(vault);flush(pins);check();chain(vault,pins,pub,world,candidate);
 return {pin:audit.pin,generation:audit.generation,advanced:candidate!==expected};
}
export function restoreTrustedArchive(vault:string,pins:string,world:string,pub:KeyObject,expected:string,destination:string){
 const audit=auditTrustedArchive(vault,pins,world,pub,expected),m=readManifest(vault,expected,pub,world);
 const folder=mkdtempSync(join(tmpdir(),'jw372-restore-'));
 try{
  const source=join(folder,'copy.valley');copyFileSync(audit.archive,source,constants.COPYFILE_EXCL);
  if(hashFile(source)!==m.archive)throw Error('Archive changed before restoration');
  return recover(source,destination,world);
 }finally{rmSync(folder,{recursive:true,force:true});}
}
