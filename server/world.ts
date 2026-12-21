import {readFileSync,writeFileSync,statSync,existsSync} from 'node:fs';
import {isIntent,protocol} from '../packages/runtime/cooperation.js';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {Runtime} from '../packages/runtime/index.js';
import {restore} from '../packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {decodeCommand} from '../packages/world-kernel/commands.js';
import type {ActorId} from '../packages/world-kernel/contracts.js';

type Cursor={sequence:number;last:string};
type RecordV1={prior?:string;version:1;id:string;raw:string;p1:Cursor;p2:Cursor};
const hash=(raw:string)=>createHash('sha256').update(raw).digest('hex');
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
function cursor(value:unknown):value is Cursor{
 return object(value)&&typeof value['sequence']==='number'&&Number.isSafeInteger(value['sequence'])&&
  value['sequence']>=0&&typeof value['last']==='string';
}
function read(row:unknown):RecordV1{
 if(!object(row)||typeof row['body']!=='string'||hash(row['body'])!==row['checksum'])throw Error('Shared checkpoint damaged');
 const data:unknown=JSON.parse(row['body']);
 if(!object(data)||data['version']!==1||typeof data['id']!=='string'||typeof data['raw']!=='string'||
    !cursor(data['p1'])||!cursor(data['p2']))throw Error('Unsupported shared checkpoint');
 const world=restore(data['raw']);
 if(!('entities' in world)||world.revision!==data['p1'].sequence+data['p2'].sequence)throw Error('Invalid shared chronology');
 const prior=data['prior'];
 if(prior!==undefined&&typeof prior!=='string')throw Error('Invalid concurrency record');
 return {...(prior===undefined?{}:{prior}),version:1,id:data['id'],raw:data['raw'],p1:data['p1'],p2:data['p2']};
}

function submit(state:RecordV1,runtime:Runtime,actor:ActorId,input:unknown){
 if(!isIntent(input)||input.world!==state.id||input.expectedActor!==actor)return 'invalid';
 const {action,sequence,revision}=input;
 const expected=['found','light','home','climb'].includes(String(action['type']))?'type':action['type']==='move'?'dx|dz|type':action['type']==='build'?'material|position|type':'position|type';
 if(Object.keys(action).sort().join('|')!==expected)return 'invalid';
 const previous=state[actor];
 try{
  const command=decodeCommand({...action,id:actor+'_'+sequence,actor,revision});
  const fingerprint=hash(JSON.stringify(command));
  if(sequence===previous.sequence&&fingerprint===previous.last)return 'duplicate';
  const live=runtime.snapshot();
  if(sequence!==previous.sequence+1||!('entities' in live))return 'conflict';
  const stale=revision!==live.revision;
  if(stale){
   // Only the immediately preceding independent edit may be crossed.
   if(revision+1!==live.revision||!state.prior)return 'conflict';
   const prior:unknown=JSON.parse(state.prior);
   if(!object(prior)||prior['actor']===actor||
      prior['other']!==JSON.stringify(live.entities[actor].position))return 'conflict';
   if(command.type==='move'&&prior['tile']!==null)return 'conflict';
   if(!('position' in command)&&command.type!=='move')return 'conflict';
   if('position' in command&&prior['tile']===JSON.stringify(command.position))return 'conflict';
  }
  try{runtime.dispatch({...command,revision:live.revision});}
  catch{return stale?'conflict':'invalid';}
  state.prior=JSON.stringify({actor,other:JSON.stringify(live.entities[actor==='p1'?'p2':'p1'].position),
   tile:'position' in command?JSON.stringify(command.position):command.type==='move'?null:'beacon'});
  state[actor]={sequence,last:fingerprint};
  return 'accepted';
 }catch{return 'invalid';}
}

function checked(path:string,expected?:string){
 const db=new DatabaseSync(path,{readOnly:true});
 try{
  if(db.prepare('PRAGMA integrity_check').get()?.['integrity_check']!=='ok')throw Error('SQLite integrity failure');
  const row=db.prepare('SELECT body,checksum FROM world WHERE slot=1').get();
  const state=read(row);
  if(!state.id||(expected!==undefined&&state.id!==expected))throw Error('Wrong world identity');
  return {state,row};
 }finally{db.close();}
}
function install(path:string,body:string,id:string){
 if(existsSync(path))throw Error('Destination already exists');
 writeFileSync(path+'.id',id,{flag:'wx',mode:0o600,flush:true});
 writeFileSync(path,'',{flag:'wx',mode:0o600});
 const db=new DatabaseSync(path);
 try{
  db.exec('PRAGMA synchronous=FULL; BEGIN IMMEDIATE; CREATE TABLE world(slot INTEGER PRIMARY KEY,body TEXT NOT NULL,checksum TEXT NOT NULL)');
  db.prepare('INSERT INTO world VALUES(1,?,?)').run(body,hash(body));
  db.exec('COMMIT');
 }finally{db.close();}
 checked(path,id);
 return id;
}
export function initialize(path:string){
 const id=randomUUID();
 return install(path,JSON.stringify({version:1,id,raw:new Runtime(createPhysicalWorld(17)).save(),
  p1:{sequence:0,last:''},p2:{sequence:0,last:''}}),id);
}
export function identify(path:string){return checked(path).state.id;}
export function pinLegacy(path:string,id:string){
 checked(path,id);
 writeFileSync(path+'.id',id,{flag:'wx',mode:0o600,flush:true});
}
function archive(path:string,id:string){
 const raw=readFileSync(path,'utf8');
 const row:unknown=JSON.parse(raw);
 const state=read(row);
 if(state.id!==id||!object(row)||typeof row['body']!=='string')throw Error('Wrong backup identity');
 return row['body'];
}
export function backup(path:string,destination:string){
 const id=readFileSync(path+'.id','utf8');
 const {row}=checked(path,id);
 writeFileSync(destination,JSON.stringify(row),{flag:'wx',mode:0o600,flush:true});
 if(archive(destination,id)!==row?.['body'])throw Error('Backup verification failed');
 return id;
}
export function recover(source:string,destination:string,id:string){
 return install(destination,archive(source,id),id);
}
export function openAuthority(path:string){
 const id=readFileSync(path+'.id','utf8');
 const file=statSync(path);
 checked(path,id);
 const db=new DatabaseSync(path);
 db.exec('PRAGMA busy_timeout=3000; PRAGMA synchronous=FULL');
 let last=performance.now();
 function sync(actor:ActorId,input?:unknown){
  const nowFile=statSync(path);
  if(file.dev!==nowFile.dev||file.ino!==nowFile.ino)throw Error('Database replaced');
  db.exec('BEGIN IMMEDIATE');
  try{
   const state=read(db.prepare('SELECT * FROM world WHERE slot=1').get());
   if(state.id!==id)throw Error('World identity changed');
   const runtime=new Runtime(restore(state.raw));
   runtime.start();
   const now=performance.now();
   // Pause during absence. Only authenticated activity advances the shared clock.
   const elapsed=Math.min(1000,Math.floor((now-last)/50)*50);
   for(let ms=elapsed;ms>0;ms-=250)runtime.advance(Math.min(ms,250));
   const result=input===undefined?'sync':submit(state,runtime,actor,input);
   const raw=runtime.save();
   if(raw!==state.raw){
    state.raw=raw;
    const body=JSON.stringify(state);
    db.exec('INSERT OR REPLACE INTO world SELECT 2,body,checksum FROM world WHERE slot=1');
    db.prepare('UPDATE world SET body=?,checksum=? WHERE slot=1').run(body,hash(body));
   }
   db.exec('COMMIT');
   last=now-last>1000?now:last+elapsed;
   return {version:protocol,world:state.id,actor,sequence:state[actor].sequence,result,raw};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 return {sync,close:()=>db.close()};
}
