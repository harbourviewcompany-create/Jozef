import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {Runtime} from '../packages/runtime/index.js';
import {restore} from '../packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {decodeCommand} from '../packages/world-kernel/commands.js';
import type {ActorId} from '../packages/world-kernel/contracts.js';

type Cursor={sequence:number;last:string};
type RecordV1={version:1;id:string;raw:string;p1:Cursor;p2:Cursor};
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
 return {version:1,id:data['id'],raw:data['raw'],p1:data['p1'],p2:data['p2']};
}

function submit(state:RecordV1,runtime:Runtime,actor:ActorId,input:unknown){
 if(!object(input)||input['version']!==1||input['world']!==state.id||!object(input['action']))return 'invalid';
 const action=input['action'],sequence=input['sequence'],revision=input['revision'];
 if(typeof sequence!=='number'||!Number.isSafeInteger(sequence)||sequence<1||
    Object.keys(input).sort().join('|')!=='action|revision|sequence|version|world')return 'invalid';
 const expected=action['type']==='move'?'dx|dz|type':action['type']==='build'?'material|position|type':'position|type';
 if(Object.keys(action).sort().join('|')!==expected)return 'invalid';
 const previous=state[actor];
 try{
  const command=decodeCommand({...action,id:actor+'_'+sequence,actor,revision});
  const fingerprint=hash(JSON.stringify(command));
  if(sequence===previous.sequence&&fingerprint===previous.last)return 'duplicate';
  if(sequence!==previous.sequence+1||revision!==runtime.snapshot().revision)return 'conflict';
  runtime.dispatch(command);
  state[actor]={sequence,last:fingerprint};
  return 'accepted';
 }catch{return 'invalid';}
}

// Exactly one writer transaction contains simulation, cursor and receipt changes.
// Never initialize an existing database whose authoritative row has disappeared.
export function openAuthority(path:string){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA busy_timeout=3000; PRAGMA synchronous=FULL; BEGIN IMMEDIATE');
 try{
  if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='world'").get()){
   if(db.prepare("SELECT name FROM sqlite_master LIMIT 1").get())throw Error('Unexpected database');
   const body=JSON.stringify({version:1,id:randomUUID(),raw:new Runtime(createPhysicalWorld(17)).save(),
    p1:{sequence:0,last:''},p2:{sequence:0,last:''}});
   db.exec('CREATE TABLE world(slot INTEGER PRIMARY KEY,body TEXT NOT NULL,checksum TEXT NOT NULL)');
   db.prepare('INSERT INTO world VALUES(1,?,?)').run(body,hash(body));
  }
  read(db.prepare('SELECT * FROM world WHERE slot=1').get());
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');db.close();throw e;}
 let last=performance.now();
 function sync(actor:ActorId,input?:unknown){
  db.exec('BEGIN IMMEDIATE');
  try{
   const state=read(db.prepare('SELECT * FROM world WHERE slot=1').get());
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
   return {version:1,world:state.id,actor,sequence:state[actor].sequence,result,raw};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 return {sync,close:()=>db.close()};
}
