import {restore} from '../runtime/snapshot.js';
export function openWorldDB(factory:IDBFactory=globalThis.indexedDB):Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=factory.open('jozef-reborn',1);let blocked=false;req.onupgradeneeded=()=>req.result.createObjectStore('worlds');req.onerror=()=>reject(req.error);req.onblocked=()=>{blocked=true;reject(Error('Database upgrade blocked'));};req.onsuccess=()=>{if(blocked)req.result.close();else{req.result.onversionchange=()=>req.result.close();resolve(req.result);}};});}
import {event,replay,segmentLimit,tickLimit} from '../runtime/replay.js';
import type {Event} from '../runtime/replay.js';

export type StorageFailureKind='transient'|'capacity'|'conflict'|'connection'|'integrity'|'unknown';
export function classifyStorageFailure(error:unknown):StorageFailureKind{
 const name=error instanceof Error?error.name:'';
 const message=error instanceof Error?error.message:'';
 if(message.includes('World changed in another session'))return 'conflict';
 if(name==='QuotaExceededError')return 'capacity';
 if(name==='AbortError')return 'transient';
 if(name==='InvalidStateError'||name==='NotFoundError')return 'connection';
 if(/checksum|replay|journal|format|encoding/i.test(message))return 'integrity';
 return 'unknown';
}
type Pair={head:unknown; journal:unknown; format:unknown; pending?:unknown};
type Segment={version:1;base:string;events:Event[];hash:string};
type Mutation={expected:Pair;next:Pair;repair:boolean;stage?:boolean};

// Read and compare both records in the same serialized transaction. No
// asynchronous hashing or application callbacks while IndexedDB owns the lock.
function transact(db:IDBDatabase,key:string,mutation?:Mutation):Promise<Pair>{
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('worlds',mutation?'readwrite':'readonly');
  const store=tx.objectStore('worlds');
  const current=store.get(key),log=store.get(key+':journal'),format=store.get(key+':format'),pending=store.get(key+':pending');
  let reason:unknown;
  pending.onsuccess=()=>{
   if(!mutation)return;
   try{
    if(current.result!==mutation.expected.head||log.result!==mutation.expected.journal||format.result!==mutation.expected.format||pending.result!==mutation.expected.pending)
     throw Error('World changed in another session. Reload to continue.');
    if(mutation.stage){store.put(mutation.next.pending,key+':pending');return;}
    if(current.result!==undefined)store.put(current.result,key+(mutation.repair?':damaged':':previous'));
    store.put(mutation.next.head,key);
    store.put(mutation.next.journal,key+':journal');
    store.put(mutation.next.format,key+':format');
    if(mutation.next.pending===undefined)store.delete(key+':pending');
    else store.put(mutation.next.pending,key+':pending');
   }catch(error){reason=error;try{tx.abort();}catch{/* transaction already aborted */}}
  };
  tx.onabort=()=>reject(reason??tx.error??new DOMException('Save aborted','AbortError'));
  tx.oncomplete=()=>resolve(mutation?.next??{head:current.result,journal:log.result,format:format.result,pending:pending.result});
 });
}

async function digest(raw:string):Promise<string>{
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
 return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}

async function pack(base:string,events:Event[],head:string):Promise<Pair>{
 const segment:Segment={version:1,base,events,hash:await digest(head)};
 const payload=JSON.stringify(segment);
 return {head,format:1,journal:JSON.stringify([payload,await digest(payload)])};
}

async function unpack(raw:unknown):Promise<Segment>{
 if(typeof raw!=='string')throw Error('Invalid journal');
 const pair:unknown=JSON.parse(raw);
 if(!Array.isArray(pair)||typeof pair[0]!=='string'||await digest(pair[0])!==pair[1])
  throw Error('Journal checksum mismatch');
 const data:unknown=JSON.parse(pair[0]);
 if(!data||typeof data!=='object'||!('version' in data)||data.version!==1||
    !('base' in data)||typeof data.base!=='string'||!('hash' in data)||typeof data.hash!=='string'||
    !('events' in data)||!Array.isArray(data.events)||data.events.length>segmentLimit)
  throw Error('Incompatible journal');
 return {version:1,base:data.base,hash:data.hash,events:data.events.map(e=>event(e.clock,e.command))};
}

function clock(raw:string):number{
 const state=restore(raw);
 if(!('clock' in state))throw Error('Physical world required');
 return state.clock;
}

export async function openSession(db:IDBDatabase,key:string,initial:()=>string){
 let pair=await transact(db,key);
 let head:string,base:string,events:Event[]=[],recovered=false;
 if(pair.format!==undefined&&pair.format!==1)throw Error('Unsupported storage format');
 if(pair.format===1&&pair.journal===undefined)throw Error('Journal missing. Data preserved.');
 if(pair.journal!==undefined){
  const segment=await unpack(pair.journal);
  base=segment.base;
  events=segment.events;
  head=replay(base,events);
  if(await digest(head)!==segment.hash)throw Error('World replay mismatch. Data preserved.');
  if(pair.head!==head){
   pair=await transact(db,key,{expected:pair,next:{head,journal:pair.journal,format:1,pending:pair.pending},repair:true});
   recovered=true;
  }
 }else{
  if(pair.head===undefined){
   const previous=await transact(db,key+':previous');
   if(previous.head!==undefined)throw Error('Missing world with existing backup');
   head=initial();
  }else if(typeof pair.head==='string')head=pair.head;
  else throw Error('Invalid checkpoint encoding');
  clock(head);
  // Normalize legacy snapshots only after validation. Keep the original
  // checkpoint in the previous slot during migration.
  base=head=replay(head,[]);
  pair=await transact(db,key,{expected:pair,next:await pack(base,[],head),repair:false});
 }
 if(pair.pending!==undefined){
  if(typeof pair.pending!=='string')throw Error('Invalid pending journal');
  const envelope:unknown=JSON.parse(pair.pending);
  if(!Array.isArray(envelope)||typeof envelope[0]!=='string'||await digest(envelope[0])!==envelope[1])throw Error('Pending journal checksum mismatch');
  const staged=await unpack(envelope[0]);
  const candidate=replay(staged.base,staged.events);
  if(await digest(candidate)!==staged.hash||staged.events.length!==1||staged.base!==head)throw Error('Pending journal replay mismatch');
  const step=staged.events[0];
  if(!step)throw Error('Pending journal missing event');
  const rotate=events.length>=segmentLimit||step.clock-clock(base)>tickLimit;
  const nextBase=rotate?head:base,nextEvents=rotate?[step]:[...events,step];
  pair=await transact(db,key,{expected:pair,next:await pack(nextBase,nextEvents,candidate),repair:false});
  base=nextBase;events=nextEvents;head=candidate;recovered=true;
 }
 const world=restore(head);
 let busy=false;
 async function commit(raw:string,input:unknown=null,onStaged?:()=>void):Promise<void>{
  if(busy)throw Error('Concurrent session commit');
  busy=true;
  try{
   if(raw===head&&input===null)return;
   const step=event(clock(raw),input);
   if(replay(head,[step])!==raw)throw Error('Save does not match command replay');
   const rotate=events.length>=segmentLimit||step.clock-clock(base)>tickLimit;
   const nextBase=rotate?head:base;
   const nextEvents=rotate?[step]:[...events,step];
   const next=await pack(nextBase,nextEvents,raw);
   const staged=await pack(head,[step],raw);
   if(typeof staged.journal!=='string')throw Error('Invalid pending journal encoding');
   const pending=JSON.stringify([staged.journal,await digest(staged.journal)]);
   if(pair.pending!==undefined&&pair.pending!==pending)throw Error('Conflicting pending journal');
   if(pair.pending===undefined)pair=await transact(db,key,{expected:pair,next:{...pair,pending},repair:false,stage:true});
   onStaged?.();
   try{pair=await transact(db,key,{expected:pair,next,repair:false});}
   catch(error){
    // A lost completion notification is not proof of a failed write.
    const observed=await transact(db,key);
    if(observed.head!==next.head||observed.journal!==next.journal||observed.format!==next.format||observed.pending!==undefined)throw error;
    pair=observed;
   }
   base=nextBase;
   events=nextEvents;
   head=raw;
  }finally{busy=false;}
 }
 return {world,recovered,commit};
}

export async function readCheckpoint(db:IDBDatabase,key:string){
 const {head}=await transact(db,key);
 if(head===undefined)return null;
 if(typeof head!=='string')throw Error('Invalid checkpoint encoding');
 return restore(head);
}
