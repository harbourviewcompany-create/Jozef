// Exact-image admission only. No mutable-history cursor is a substitute.
import {createHash,sign,verify,type KeyObject} from 'node:crypto';
import {closeSync,constants,fstatSync,lstatSync,openSync,readSync,type Stats} from 'node:fs';
const hex=/^[a-f0-9]{64}$/;
export type StartupProof={payload:string;signature:string};
export type StartupAdmission={proof:StartupProof;publicKey:KeyObject;expectedPin:string};
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const stamp=(s:Stats)=>[s.dev,s.ino,s.size,s.mtimeMs,s.ctimeMs].join(':');
function noJournal(path:string){
 for(const suffix of ['-wal','-shm','-journal']){
  try{lstatSync(path+suffix);throw Error('Startup proof requires journal-free frozen image');}
  catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}
 }
}
export function fingerprintFrozenImage(path:string){
 noJournal(path);const info=lstatSync(path);
 if(!info.isFile()||info.nlink!==1||info.size<1)throw Error('Require unique regular SQLite image');
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW),buffer=Buffer.alloc(1024*1024),digest=createHash('sha256');
 try{
  if(stamp(fstatSync(fd))!==stamp(info))throw Error('SQLite image replaced');
  for(let n=readSync(fd,buffer);n>0;n=readSync(fd,buffer))digest.update(buffer.subarray(0,n));
  if(stamp(fstatSync(fd))!==stamp(info)||stamp(lstatSync(path))!==stamp(info))throw Error('SQLite image changed');
  noJournal(path);
  return {sha:digest.digest('hex'),stamp:stamp(info)};
 }finally{closeSync(fd);}
}
export function sealStartupProof(world:string,source:string,key:KeyObject){
 if(!world||!hex.test(source)||key.type!=='private'||key.asymmetricKeyType!=='ed25519')throw Error('Invalid startup proof identity or key');
 const payload=JSON.stringify({version:1,scope:'jw376-full-sqlite-image-v1',world,source});
 const proof={payload,signature:sign(null,Buffer.from(payload),key).toString('base64')};
 return {proof,pin:hash(JSON.stringify(proof))};
}
export function verifyStartupProof(path:string,world:string,admission:StartupAdmission){
 const {proof,publicKey,expectedPin}=admission;
 if(!proof||typeof proof.payload!=='string'||proof.payload.length>2048||typeof proof.signature!=='string'||proof.signature.length!==88||!hex.test(expectedPin)||
    publicKey.type!=='public'||publicKey.asymmetricKeyType!=='ed25519'||hash(JSON.stringify({payload:proof.payload,signature:proof.signature}))!==expectedPin||
    !verify(null,Buffer.from(proof.payload),publicKey,Buffer.from(proof.signature,'base64')))throw Error('Startup proof authentication failed');
 const record=JSON.parse(proof.payload);
 if(record.version!==1||record.scope!=='jw376-full-sqlite-image-v1'||record.world!==world||typeof record.source!=='string'||!hex.test(record.source))throw Error('Startup proof identity mismatch');
 const image=fingerprintFrozenImage(path);
 if(image.sha!==record.source)throw Error('Startup proof image mismatch');
 // Verify path/sidecars again after opening read-only validation under the
 // exclusive application lease. The trust boundary excludes hostile OS users.
 return ()=>{noJournal(path);if(stamp(lstatSync(path))!==image.stamp)throw Error('Startup image changed during admission');};
}
