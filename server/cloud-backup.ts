// Operator-side, bounded acquisition. Signing stays in the independent vault.
import {createHash,randomUUID} from 'node:crypto';
import {closeSync,constants,fsyncSync,linkSync,lstatSync,mkdirSync,openSync,readSync,readdirSync,rmdirSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {portableExport,verifiedRecord} from './world.js';

type Fields=Record<string,unknown>;
export type ExportTransport=(action:'export-start'|'export-page',fields:Fields)=>Promise<Response>;
const hex=/^[a-f0-9]{64}$/;
const hash=(value:string|Uint8Array)=>createHash('sha256').update(value).digest('hex');
const obj=(x:unknown):x is Fields=>!!x&&typeof x==='object'&&!Array.isArray(x);
const pageLimit=4*1024*1024;
const totalLimit=128*1024*1024;
const maxHistory=1000000,maxTerrain=100000;
export function httpsExportTransport(address:string,code:string):ExportTransport{
 const url=new URL(address);
 if(url.protocol!=='https:'||url.origin!==address||!code)throw Error('Require exact HTTPS origin and setup code');
 return (action,fields)=>fetch(url.origin+'/setup',{method:'POST',headers:{Origin:url.origin,'Content-Type':'application/json'},
  redirect:'error',signal:AbortSignal.timeout(30000),body:JSON.stringify({action,code,...fields})});
}
function manifest(value:unknown){
 if(!obj(value)||!obj(value['row']))throw Error('Invalid export manifest');
 const row=value['row'],terrain=value['terrain'],history=value['history'];
 if(typeof row['body']!=='string'||typeof row['checksum']!=='string'||!hex.test(row['checksum'])||hash(row['body'])!==row['checksum']||
    typeof terrain!=='number'||!Number.isSafeInteger(terrain)||terrain<0||terrain>maxTerrain||
    typeof history!=='number'||!Number.isSafeInteger(history)||history<0||history>maxHistory)throw Error('Invalid export manifest or limits');
 const header:unknown=JSON.parse(row['body']);
 if(!obj(header)||typeof header['id']!=='string'||!header['id'])throw Error('Invalid export world identity');
 return {row:{body:row['body'],checksum:row['checksum']},terrain,history,world:header['id']};
}
export async function collectCloudExport(transport:ExportTransport,world?:string,byteBudget=totalLimit){
 if(!Number.isSafeInteger(byteBudget)||byteBudget<1||byteBudget>totalLimit)throw Error('Invalid export byte budget');
 let bytes=0,pages=0,maxPageBytes=0;const start=performance.now();
 async function call(action:'export-start'|'export-page',fields:Fields={}):Promise<unknown>{
  const reply=await transport(action,fields);
  if(!reply.ok||!reply.body){await reply.body?.cancel();throw Error('Export request failed: '+reply.status);}
  const declared=reply.headers.get('content-length');
  const limit=Math.min(pageLimit,byteBudget-bytes);
  if(limit<1||(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>limit))){await reply.body.cancel();throw Error('Export byte budget exceeded');}
  const reader=reply.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  try{
   while(true){const {done,value}=await reader.read();if(done)break;
    size+=value.byteLength;if(size>limit)throw Error('Export byte budget exceeded');chunks.push(value);
   }
  }catch(error){await reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}
  bytes+=size;maxPageBytes=Math.max(maxPageBytes,size);
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,size)));
 }
 const initial=manifest(await call('export-start')),pin=initial.row.checksum;
 if(world!==undefined&&initial.world!==world)throw Error('Wrong export world');
 const terrain:Fields[]=[],history:Fields[]=[];
 async function collect(kind:'terrain'|'history',expected:number,out:Fields[],key:'coord'|'revision',after:string|number,pageSize:number){
  while(out.length<expected){
   const rows=await call('export-page',{pin,kind,after});pages++;
   if(!Array.isArray(rows)||rows.length!==Math.min(pageSize,expected-out.length))throw Error('Incomplete export page');
   for(const row of rows){
    if(!obj(row))throw Error('Invalid export row');
    const next=row[key];
    if(typeof after==='number'){
     if(typeof next!=='number'||!Number.isSafeInteger(next)||next<=after)throw Error('Export cursor out of order');
     after=next;
    }else{
     if(typeof next!=='string'||next<=after||next.length>64)throw Error('Export cursor out of order');
     after=next;
    }
    out.push(row);
   }
  }
 }
 await collect('terrain',initial.terrain,terrain,'coord','',16);
 await collect('history',initial.history,history,'revision',0,128);
 const final=manifest(await call('export-start'));
 if(final.row.body!==initial.row.body||final.row.checksum!==pin||final.terrain!==initial.terrain||final.history!==initial.history)
  throw Error('World changed during export; retry when idle');
 const archive=portableExport(initial.row,terrain,history,initial.terrain,initial.history);
 return {archive,metrics:{bytes,pages,maxPageBytes,history:initial.history,terrain:initial.terrain,elapsedMs:Math.round(performance.now()-start)}};
}
function hashFile(path:string){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW),buffer=Buffer.alloc(65536),h=createHash('sha256');
 try{for(let n=readSync(fd,buffer);n>0;n=readSync(fd,buffer))h.update(buffer.subarray(0,n));return h.digest('hex');}
 finally{closeSync(fd);}
}
function flush(folder:string){const fd=openSync(folder,'r');try{fsyncSync(fd);}finally{closeSync(fd);}}
const archiveName=/^[a-f0-9]{64}\.valley$/;
// Intended for a private, dedicated operator spool. Never prunes or signs.
export async function acquireCloudBackup(folder:string,world:string,transport:ExportTransport,capacity:number,byteBudget=totalLimit){
 if(!world||!Number.isSafeInteger(capacity)||capacity<1)throw Error('Require explicit world and spool capacity');
 const info=lstatSync(folder);
 if(!info.isDirectory()||(info.mode&0o077)!==0)throw Error('Require private dedicated spool directory');
 const lock=join(folder,'.acquiring');mkdirSync(lock,{mode:0o700});
 const lockInfo=lstatSync(lock);let ownPending=false;
 const pending=join(folder,randomUUID()+'.pending');
 try{
  let used=0;
  for(const name of readdirSync(folder)){
   if(name==='.acquiring')continue;
   if(!archiveName.test(name))throw Error('Spool contains unreviewed files');
   const entry=join(folder,name),stat=lstatSync(entry);if(!stat.isFile())throw Error('Invalid spool entry');
   used+=stat.size;if(!Number.isSafeInteger(used)||used>capacity)throw Error('Spool capacity exceeded');
   if(hashFile(entry)!==name.slice(0,-7))throw Error('Existing spool archive changed');
  }
  const {archive,metrics}=await collectCloudExport(transport,world,byteBudget);
  const content=JSON.stringify({body:archive.body,checksum:archive.checksum}),id=hash(content),filename=id+'.valley',dest=join(folder,filename);
  const current=lstatSync(folder);if(current.dev!==info.dev||current.ino!==info.ino)throw Error('Spool replaced');
  // Existing exact bytes are an idempotent acquisition, even at capacity.
  if(readdirSync(folder).includes(filename)){
   if(!lstatSync(dest).isFile()||hashFile(dest)!==id)throw Error('Existing spool archive changed');
   return {filename,created:false,metrics};
  }
  if(used+Buffer.byteLength(content)>capacity)throw Error('Spool capacity exceeded; preserve and transfer existing exports');
  const fd=openSync(pending,'wx',0o600);ownPending=true;
  try{writeFileSync(fd,content);fsyncSync(fd);}finally{closeSync(fd);}
  verifiedRecord(pending,world);
  linkSync(pending,dest);flush(folder);
  return {filename,created:true,metrics};
 }finally{
  // Never delete a replacement directory or another process's lock.
  const here=lstatSync(folder),owned=lstatSync(lock);
  if(here.dev!==info.dev||here.ino!==info.ino||owned.dev!==lockInfo.dev||owned.ino!==lockInfo.ino)throw Error('Spool ownership lost');
  if(ownPending)rmSync(pending,{force:true});rmdirSync(lock);flush(folder);
 }
}
