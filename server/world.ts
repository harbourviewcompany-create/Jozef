import {anchor,append,digest,ownership,validateHistory,validateHistoryStream,historyRows,type Anchor} from './history.js';
import {grow} from '../packages/world-kernel/settlement.js';
import {terrain,decodeTerrainRows} from './terrain.js';
import {readFileSync,writeFileSync,statSync,existsSync,mkdirSync,linkSync,rmSync,openSync,closeSync,fsyncSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {isIntent,protocol} from '../packages/runtime/cooperation.js';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID,type KeyObject} from 'node:crypto';
import {fingerprintFrozenImage,sealStartupProof,verifyStartupProof,type StartupAdmission} from './startup-proof.js';
import {Runtime} from '../packages/runtime/index.js';
import {restore} from '../packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {allowsPeerAdvance,playerCommand,peerWindow} from './actions.js';
import type {ActorId} from '../packages/world-kernel/contracts.js';

type Cursor={sequence:number;last:string};
type RecordV1={origin?:string;head?:string;events?:string[];farmAt?:number;prior?:string;version:1;id:string;raw:string;p1:Cursor;p2:Cursor};
const hash=(raw:string)=>createHash('sha256').update(raw).digest('hex');
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
function cursor(value:unknown):value is Cursor{
 return object(value)&&typeof value['sequence']==='number'&&Number.isSafeInteger(value['sequence'])&&
  value['sequence']>=0&&typeof value['last']==='string';
}
function read(row:unknown,storage?:Pick<ReturnType<typeof terrain>,'load'>,full=false):{state:RecordV1;size:number}{
 if(!object(row)||typeof row['body']!=='string'||hash(row['body'])!==row['checksum'])throw Error('Shared checkpoint damaged');
 const data:unknown=JSON.parse(row['body']);
 if(!object(data)||data['version']!==(storage?2:1)||typeof data['id']!=='string'||typeof data['raw']!=='string'||
    !cursor(data['p1'])||!cursor(data['p2']))throw Error('Unsupported shared checkpoint');
 const size=data['size'];
 if(storage&&(typeof size!=='number'||!Number.isSafeInteger(size)||size<0))throw Error('Invalid chunk count');
 const raw=storage&&typeof size==='number'?storage.load(data['id'],data['raw'],size,full):data['raw'];
 const world=restore(raw);
 if(!('entities' in world)||world.locomotion!==undefined||world.revision!==data['p1'].sequence+data['p2'].sequence)throw Error('Invalid shared chronology');
 const farmAt=data['farmAt'];
 if(farmAt!==undefined&&(typeof farmAt!=='number'||!Number.isSafeInteger(farmAt)||farmAt<0))throw Error('Invalid farm time');
 const prior=data['prior'];
 if(prior!==undefined&&typeof prior!=='string')throw Error('Invalid concurrency record');
 const head=data['head'];
 if(head!==undefined&&(typeof head!=='string'||!/^[0-9a-f]{64}$/.test(head)))throw Error('Invalid history head');
 if(data['events']!==undefined&&storage)throw Error('Embedded history in storage');
 const origin=data['origin'];
 if((head===undefined)!==(origin===undefined)||origin!==undefined&&(typeof origin!=='string'||!/^[a-f0-9]{64}$/.test(origin)))throw Error('Invalid history origin');
 const history=head===undefined||origin===undefined?{}:{head,origin};
 if(data['events']!==undefined)validateHistory({id:data['id'],p1:data['p1'],p2:data['p2'],...history},data['events'],world.clock);
 return {size:typeof size==='number'?size:0,state:{...history,...(data['events']===undefined?{}:{events:data['events'] as string[]}),...(farmAt===undefined?{}:{farmAt}),...(prior===undefined?{}:{prior}),version:1,id:data['id'],raw,p1:data['p1'],p2:data['p2']}};
}

function submit(state:RecordV1,runtime:Runtime,actor:ActorId,input:unknown){
 if(!isIntent(input)||input.world!==state.id||input.expectedActor!==actor)return 'invalid';
 const {action,sequence,revision}=input;
 const previous=state[actor];
 try{
  const command=playerCommand(action,actor,sequence,revision);
  const fingerprint=hash(JSON.stringify(command));
  if(sequence===previous.sequence&&fingerprint===previous.last)return 'duplicate';
  const live=runtime.snapshot();
  if(sequence!==previous.sequence+1||!('entities' in live))return 'conflict';
  const stale=revision!==live.revision;
  // Keep the last entry readable by older hosts. The optional tail permits
  // independent actions to cross a short burst from the other player.
  const prior:unknown=state.prior?JSON.parse(state.prior):undefined;
  const history:unknown[]=object(prior)?[
   {actor:prior['actor'],other:prior['other'],tile:prior['tile']},
   ...(Array.isArray(prior['tail'])?prior['tail'].slice(0,peerWindow-1):[])
  ]:[];
  if(stale){
   const gap=live.revision-revision;
   if(gap<1||gap>history.length||live.entities[actor].subcell||!allowsPeerAdvance(command))return 'conflict';
   const p=live.entities[actor].position;
   for(const entry of history.slice(0,gap)){
    if(!object(entry)||entry['actor']!==(actor==='p1'?'p2':'p1')||
       entry['other']!==JSON.stringify(p))return 'conflict';
    const tile=entry['tile'];
    if(tile===null||tile==='kick')continue;
    if(command.type==='kick')return 'conflict';
    if(typeof tile!=='string'||tile==='beacon')return 'conflict';
    if('position' in command){
     if(tile===JSON.stringify(command.position))return 'conflict';
    }else{
     if(command.type!=='move')return 'conflict';
     // Movement reads support, head clearance and the destination column.
     const q:unknown=JSON.parse(tile);
     if(!object(q)||(q['x']===p.x&&q['z']===p.z)||
        (q['x']===p.x+command.dx&&q['z']===p.z+command.dz))return 'conflict';
    }
   }
  }
  try{runtime.dispatch({...command,revision:live.revision});}
  catch{return stale?'conflict':'invalid';}
  state.prior=JSON.stringify({actor,tail:history.slice(0,peerWindow-1),other:JSON.stringify(live.entities[actor==='p1'?'p2':'p1'].position),
   tile:'position' in command?JSON.stringify(command.position):command.type==='move'?null:command.type==='kick'?'kick':'beacon'});
  state[actor]={sequence,last:fingerprint};
  return 'accepted';
 }catch{return 'invalid';}
}

function storeFor(db:DatabaseSync){
 return db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='terrain'").get()?terrain(db):undefined;
}
function checked(path:string,expected?:string,readOnly=true,retainHistory=true,exactImage=false){
 const db=new DatabaseSync(path,{readOnly});
 let inTx=false;
 try{
  db.exec('PRAGMA busy_timeout=3000');
  // Autocommit statement: its read lock ends when the scan finishes instead
  // of spanning the explicit snapshot transaction and replay.
  if(!exactImage&&db.prepare('PRAGMA integrity_check').get()?.['integrity_check']!=='ok')throw Error('SQLite integrity failure');
  db.exec('BEGIN');inTx=true;
  const row=db.prepare('SELECT body,checksum FROM world WHERE slot=1').get();
  const hasTable=(name:string)=>!!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(name);
  // Read a consistent snapshot. Startup verifies in bounded pages; exports retain their portable records.
  const terrainRows=hasTable('terrain')?db.prepare('SELECT coord,body,digest FROM terrain ORDER BY coord').all():undefined;
  const hasLog=hasTable('chronicle');
  // Preserve the original short read lock for Node exports: capture raw rows
  // then verify outside the transaction. Authority startup never retains them.
  const logRows=retainHistory&&hasLog?db.prepare('SELECT revision,event FROM chronicle ORDER BY revision').all():undefined;
  if(retainHistory){db.exec('COMMIT');inTx=false;}
  const storage=terrainRows===undefined?undefined:{load:(id:string,raw:string,size:number,_full=false)=>{
   if(terrainRows.length!==size)throw Error('Missing terrain records');
   return decodeTerrainRows(id,raw,terrainRows);
  }};
  const {state}=read(row,storage,true);
  if(!state.id||(expected!==undefined&&state.id!==expected))throw Error('Wrong world identity');
  if(retainHistory){
   const log:string[]=[];
   for(const entry of logRows??[]){
    const event=entry['event'];
    if(typeof event!=='string')throw Error('Damaged history');
    const parsed:unknown=JSON.parse(event);
    if(!Array.isArray(parsed)||parsed[1]!==entry['revision'])throw Error('History revision key mismatch');
    log.push(event);
   }
   if(state.head||log.length)state.events=validateHistory(state,log,JSON.parse(state.raw).clock);
  }else{
   const count=hasLog?db.prepare('SELECT COUNT(*) AS n FROM chronicle').get()?.['n']:0;
   if(typeof count!=='number')throw Error('Invalid history count');
   if(state.head||count){
    if(!hasLog||count===0)throw Error('Missing history');
    if(!exactImage)validateHistoryStream(state,historyRows(db),count,JSON.parse(state.raw).clock);
   }
   db.exec('COMMIT');inTx=false;
  }
  const body=JSON.stringify(state);
  return {state,row:{body,checksum:hash(body)}};
 }catch(error){if(inTx){try{db.exec('ROLLBACK');}catch{}}throw error;}
 finally{db.close();}
}
function install(path:string,body:string,id:string){
 if(existsSync(path))throw Error('Destination already exists');
 writeFileSync(path+'.id',id,{flag:'wx',mode:0o600,flush:true});
 writeFileSync(path,'',{flag:'wx',mode:0o600});
 const db=new DatabaseSync(path);
 try{
  db.exec('PRAGMA synchronous=FULL; BEGIN IMMEDIATE; CREATE TABLE world(slot INTEGER PRIMARY KEY,body TEXT NOT NULL,checksum TEXT NOT NULL)');
  const {state}=read({body,checksum:hash(body)});
  if(state.head){
   const log=validateHistory(state,state.events,JSON.parse(state.raw).clock);
   let rev=state.p1.sequence+state.p2.sequence-log.length;
   for(const event of log)append(db,++rev,event);
   delete state.events;
   body=JSON.stringify(state);
  }
  if(restore(state.raw).version===2){
   db.exec('CREATE TABLE terrain(coord TEXT PRIMARY KEY,body TEXT NOT NULL,digest TEXT NOT NULL) WITHOUT ROWID');
   const header=terrain(db).save(id,state.raw,{},0);
   body=JSON.stringify({...state,version:2,...header});
  }
  db.prepare('INSERT INTO world VALUES(1,?,?)').run(body,hash(body));
  db.exec('COMMIT');
 }finally{db.close();}
 checked(path,id);
 return id;
}
// Cloud disaster recovery: the caller clears the old world inside one transaction.
export function installArchive(path:string,row:unknown){
 if(!object(row)||typeof row['body']!=='string'||hash(row['body'])!==row['checksum'])throw Error('Archive damaged');
 const {state}=read(row);
 if(state.head&&!state.events)throw Error('Missing archive history');
 return install(path,row['body'],state.id);
}
export function initialize(path:string){
 const id=randomUUID();
 return install(path,JSON.stringify({version:1,id,raw:new Runtime(createPhysicalWorld(17)).save(),
  p1:{sequence:0,last:''},p2:{sequence:0,last:''}}),id);
}
export function identify(path:string){return checked(path,undefined,true,false).state.id;}
export function pinLegacy(path:string,id:string){
 checked(path,id,true,false);
 writeFileSync(path+'.id',id,{flag:'wx',mode:0o600,flush:true});
}
function archive(path:string,id:string){
 const row:unknown=JSON.parse(readFileSync(path,'utf8'));
 const {state}=read(row);
 if(state.id!==id||!object(row)||typeof row['body']!=='string')throw Error('Wrong backup identity');
 // A live database stores events in a separate table. A portable record must
 // carry the entire chain before the installer reserves either destination.
 if(state.head&&!state.events)throw Error('Missing archive history');
 return {body:row['body'],state};
}
export function verifiedRecord(path:string,id:string){
 const {state}=archive(path,id);
 const raw=restore(state.raw);
 if(!('entities' in raw))throw Error('Physical world required');
 return {...state,raw};
}
// Reconstitute the existing portable archive format from pinned Cloudflare pages.
// Nothing is written or restored until the complete snapshot and chronicle verify.
export function portableExport(row:unknown,terrainRows:readonly Record<string,unknown>[],logRows:readonly Record<string,unknown>[],terrainCount:number,historyCount:number){
 if(terrainRows.length!==terrainCount||logRows.length!==historyCount)throw Error('Incomplete export');
 if(!object(row)||typeof row['body']!=='string')throw Error('Invalid export');
 const header:unknown=JSON.parse(row['body']);
 if(!object(header))throw Error('Invalid export header');
 const storage=header['version']===2?{load:(id:string,raw:string,size:number)=>{
  if(size!==terrainRows.length||new Set(terrainRows.map(r=>r['coord'])).size!==size)throw Error('Missing or duplicate terrain');
  return decodeTerrainRows(id,raw,terrainRows);
 }}:undefined;
 if(!storage&&terrainRows.length)throw Error('Unexpected terrain');
 const {state}=read(row,storage,true);
 const events=logRows.map(r=>{
  if(typeof r['event']!=='string')throw Error('Damaged history');
  const parsed:unknown=JSON.parse(r['event']);
  if(!Array.isArray(parsed)||parsed[1]!==r['revision'])throw Error('History revision key mismatch');
  return r['event'];
 });
 if(state.head||events.length)state.events=validateHistory(state,events,JSON.parse(state.raw).clock);
 const body=JSON.stringify(state);
 return {id:state.id,body,checksum:hash(body)};
}
export function backup(path:string,destination:string){
 const id=readFileSync(path+'.id','utf8');
 const {row}=checked(path,id);
 writeFileSync(destination,JSON.stringify(row),{flag:'wx',mode:0o600,flush:true});
 if(archive(destination,id).body!==row?.['body'])throw Error('Backup verification failed');
 return id;
}
function syncDirectory(path:string){
 const fd=openSync(path,'r');
 try{fsyncSync(fd);}finally{closeSync(fd);}
}
export function recover(source:string,destination:string,id:string){
 const {body}=archive(source,id);
 const stage=destination+'.restore-'+hash(body);
 const staged=join(stage,'world');
 const pin=destination+'.id';
 const lock=new DatabaseSync(destination+'.restore-lock');
 try{
  lock.exec('BEGIN EXCLUSIVE');
  // A hard link proves ownership of an interrupted publication. A matching
  // world ID alone cannot distinguish it from a previously installed world.
  const sameFile=(a:string,b:string)=>{
   if(!existsSync(a)||!existsSync(b))return false;
   const left=statSync(a),right=statSync(b);
   return left.dev===right.dev&&left.ino===right.ino;
  };
  const pinned=sameFile(pin,staged+'.id');
  const published=sameFile(destination,staged);
  if(existsSync(destination)&&!published){
   // A crash during staging cleanup can leave the pin witness after the
   // database has only its public link. Accept only the exact restored record.
   if(pinned&&!existsSync(staged)&&checked(destination,id).row.body===body){
    rmSync(stage,{recursive:true});
    return id;
   }
   throw Error('Destination already exists');
  }
  if(published&&!pinned)throw Error('Destination identity mismatch');
  if(existsSync(pin)&&!pinned)throw Error('Destination identity already exists');
  if(!pinned){
   // No published file refers to this archive-specific staging directory.
   if(existsSync(stage))rmSync(stage,{recursive:true});
   mkdirSync(stage,{mode:0o700});
   install(staged,body,id);
   syncDirectory(stage);
   syncDirectory(dirname(destination));
   linkSync(staged+'.id',pin);
   syncDirectory(dirname(destination));
  }
  if(!published)linkSync(staged,destination);
  syncDirectory(dirname(destination));
  // Drop the database's staging link first: authority startup requires a
  // single-link database. Both public entries are already durable.
  rmSync(staged);
  rmSync(stage,{recursive:true});
  return id;
 }finally{lock.close();}
}
// Offline only: a full validation of exact, independently identified bytes
// before signing. The signer operates on a frozen copy, never the live host.
export function attestFrozenAuthority(path:string,id:string,expectedSource:string,key:KeyObject){
 if(readFileSync(path+'.id','utf8')!==id)throw Error('Wrong world identity');
 const lease=ownership(path);
 try{
  const before=fingerprintFrozenImage(path);
  if(before.sha!==expectedSource)throw Error('Independent source checksum mismatch');
  checked(path,id,true,false);
  const after=fingerprintFrozenImage(path);
  if(after.sha!==before.sha||after.stamp!==before.stamp)throw Error('Frozen source changed during audit');
  return sealStartupProof(id,before.sha,key);
 }finally{lease.close();}
}
export function openAuthority(path:string,nowMs=()=>performance.now(),wallMs=()=>Date.now(),remember?:(id:string,p1:number,p2:number,point:Anchor)=>void,admission?:StartupAdmission){
 const id=readFileSync(path+'.id','utf8');
 const file=statSync(path);
 const lease=ownership(path);
 let opened:DatabaseSync|undefined;
 try{
 // SQLite must roll back a hot journal before the first integrity read.
 // Only the host holding the world ownership lock opens this check writable.
 const confirm=admission?verifyStartupProof(path,id,admission):undefined;
 const current=checked(path,id,!!confirm,false,!!confirm).state;
 confirm?.();
 const db=opened=new DatabaseSync(path);
 remember?.(id,current.p1.sequence,current.p2.sequence,anchor(db,current,JSON.parse(current.raw).clock));
 db.exec('PRAGMA busy_timeout=3000; PRAGMA synchronous=FULL');
 const storage=storeFor(db);
 let last=nowMs(),resuming=true;
 function sync(actor:ActorId,input?:unknown){
  lease.check();
  const nowFile=statSync(path);
  if(file.dev!==nowFile.dev||file.ino!==nowFile.ino)throw Error('Database replaced');
  let committed=false;
  db.exec('BEGIN IMMEDIATE');
  try{
   const row=db.prepare('SELECT * FROM world WHERE slot=1').get();
   const {state,size}=read(row,storage);
   if(state.id!==id)throw Error('World identity changed');
   let initial=restore(state.raw);
   if(!('entities' in initial))throw Error('Physical state required');
   const before=anchor(db,state,initial.clock);
   remember?.(id,state.p1.sequence,state.p2.sequence,before);
   const wall=wallMs();
   if(!Number.isSafeInteger(wall)||wall<0)throw Error('Invalid host clock');
   // Only the farm advances during host downtime. Never replay movement or
   // mint actions for disconnected players. Consume the gap atomically.
   const catchUp=resuming&&state.farmAt!==undefined&&'entities' in initial;
   if(catchUp&&'entities' in initial){
    const gap=Math.min(86400000,Math.max(0,wall-(state.farmAt??wall)));
    initial=grow(initial,Math.floor(gap/50));
   }
   const runtime=new Runtime(initial);
   runtime.start();
   const now=nowMs();
   // Pulses and commands draw from the same elapsed time, never one clock per client.
   const elapsed=catchUp?0:Math.min(1000,Math.floor((now-last)/50)*50);
   for(let ms=elapsed;ms>0;ms-=250)runtime.advance(Math.min(ms,250));
   const result=input===undefined?'sync':submit(state,runtime,actor,input);
   if(result==='accepted'&&isIntent(input)){
    const revision=state.p1.sequence+state.p2.sequence;
    const event=JSON.stringify([id,revision,runtime.tick,actor,input.sequence,input.action,before.head]);
    append(db,revision,event);
    state.origin??=before.head;
    state.head=digest(event);
   }
   let raw=runtime.save();
   if(raw!==state.raw||catchUp){
    if(('entities' in initial&&initial.settlement)||result==='accepted'&&object(input)&&object(input['action'])&&input['action']['type']==='settle'){
     state.farmAt=Math.max(state.farmAt??0,wall);
    }
    state.raw=raw;
    let body:string;
    if(storage&&initial.version===2){
     const header=storage.save(id,raw,initial.chunks,size);
     body=JSON.stringify({...state,version:2,...header});
     // A boundary crossing may have brought previously distant edits into view.
     raw=storage.load(id,header.raw,header.size);
    }else{
     body=JSON.stringify(state);
     db.exec('INSERT OR REPLACE INTO world SELECT 2,body,checksum FROM world WHERE slot=1');
    }
    db.prepare('UPDATE world SET body=?,checksum=? WHERE slot=1').run(body,hash(body));
   }
   db.exec('COMMIT');
   committed=true;
   last=catchUp||now-last>1000?now:last+elapsed;resuming=false;
   if(result==='accepted'||runtime.tick!==before.clock)remember?.(id,state.p1.sequence,state.p2.sequence,anchor(db,state,runtime.tick));
   return {version:protocol,world:state.id,actor,sequence:state[actor].sequence,result,raw};
  }catch(e){if(!committed)db.exec('ROLLBACK');throw e;}
 }
 function pulse(){
  if(nowMs()-last<50)return;
  sync('p1');
 }
 return {sync,pulse,close(){try{db.close();}finally{lease.close();}}};
 }catch(error){opened?.close();lease.close();throw error;}
}

