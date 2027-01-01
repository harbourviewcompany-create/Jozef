import {restore} from '../runtime/snapshot.js';
type TerrainGenerator=NonNullable<ReturnType<typeof restore>['generator']>;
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
type Pair={head:unknown; journal:unknown; format:unknown; pending?:unknown; sequence?:unknown};
type Segment={version:1|2;base:string;events:Event[];hash:string;sequence?:number};
type Mutation={expected:Pair;next:Pair;repair:boolean;stage?:boolean;preserveImport?:string};
type PreparedEntry=Readonly<{journal:string;step:Event;raw:string}>;

// Read and compare both records in the same serialized transaction. No
// asynchronous hashing or application callbacks while IndexedDB owns the lock.
function transact(db:IDBDatabase,key:string,mutation?:Mutation):Promise<Pair>{
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('worlds',mutation?'readwrite':'readonly');
  const store=tx.objectStore('worlds');
  const current=store.get(key),log=store.get(key+':journal'),format=store.get(key+':format'),pending=store.get(key+':pending'),sequence=store.get(key+':sequence');
  let reason:unknown;
  sequence.onsuccess=()=>{
   if(!mutation)return;
   try{
    if(current.result!==mutation.expected.head||log.result!==mutation.expected.journal||format.result!==mutation.expected.format||pending.result!==mutation.expected.pending||sequence.result!==mutation.expected.sequence)
     throw Error('World changed in another session. Reload to continue.');
    if(mutation.stage){store.put(mutation.next.pending,key+':pending');return;}
    if(current.result!==undefined){
     store.put(current.result,key+(mutation.repair?':damaged':':previous'));
     // Separate from the rotating previous slot, so subsequent saves and
     // openSession normalization cannot overwrite the prior import recovery.
     if(mutation.preserveImport!==undefined)store.put(mutation.preserveImport,key+':import-previous');
    }
    store.put(mutation.next.head,key);
    store.put(mutation.next.journal,key+':journal');
    store.put(mutation.next.format,key+':format');
    if(mutation.next.sequence!==undefined)store.put(mutation.next.sequence,key+':sequence');
    if(mutation.next.pending===undefined)store.delete(key+':pending');
    else store.put(mutation.next.pending,key+':pending');
   }catch(error){reason=error;try{tx.abort();}catch{/* transaction already aborted */}}
  };
  tx.onabort=()=>reject(reason??tx.error??new DOMException('Save aborted','AbortError'));
  tx.oncomplete=()=>resolve(mutation?.next??{head:current.result,journal:log.result,format:format.result,pending:pending.result,sequence:sequence.result});
 });
}

async function digest(raw:string):Promise<string>{
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
 return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}

async function pack(base:string,events:Event[],head:string,sequence?:number):Promise<Pair>{
 const segment:Segment=sequence===undefined?{version:1,base,events,hash:await digest(head)}:{version:2,base,events,hash:await digest(head),sequence};
 const payload=JSON.stringify(segment);
 return {head,format:1,journal:JSON.stringify([payload,await digest(payload)])};
}

async function unpack(raw:unknown):Promise<Segment>{
 if(typeof raw!=='string')throw Error('Invalid journal');
 const pair:unknown=JSON.parse(raw);
 if(!Array.isArray(pair)||typeof pair[0]!=='string'||await digest(pair[0])!==pair[1])
  throw Error('Journal checksum mismatch');
 const data:unknown=JSON.parse(pair[0]);
 if(!data||typeof data!=='object'||!('version' in data)||(data.version!==1&&data.version!==2)||
    !('base' in data)||typeof data.base!=='string'||!('hash' in data)||typeof data.hash!=='string'||
    !('events' in data)||!Array.isArray(data.events)||data.events.length>segmentLimit)
  throw Error('Incompatible journal');
 const sequence='sequence' in data?data.sequence:undefined;
 if(data.version===2&&(typeof sequence!=='number'||!Number.isSafeInteger(sequence)||sequence<0||sequence>Number.MAX_SAFE_INTEGER-32))throw Error('Invalid journal sequence');
 return {version:data.version,base:data.base,hash:data.hash,events:data.events.map(e=>event(e.clock,e.command)),...(typeof sequence==='number'?{sequence}:{})};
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
 if(pair.pending!==undefined&&pair.journal===undefined)throw Error('Pending journal without committed journal. Data preserved.');
 if(pair.journal!==undefined){
  const segment=await unpack(pair.journal);
  if(pair.sequence!==undefined&&(typeof pair.sequence!=='number'||!Number.isSafeInteger(pair.sequence)||pair.sequence<0||pair.sequence>Number.MAX_SAFE_INTEGER-32))throw Error('Invalid journal sequence');
  if(segment.version===2&&segment.sequence!==pair.sequence)throw Error('Invalid journal sequence: checkpoint mismatch');
  base=segment.base;
  events=segment.events;
  head=replay(base,events);
  if(await digest(head)!==segment.hash)throw Error('World replay mismatch. Data preserved.');
  if(pair.head!==head){
   pair=await transact(db,key,{expected:pair,next:{head,journal:pair.journal,format:1,pending:pair.pending,sequence:pair.sequence},repair:true});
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
 function committedSequence():number{
  const value=pair.sequence??0;
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0||value>Number.MAX_SAFE_INTEGER-32)throw Error('Invalid journal sequence');
  return value;
 }
 committedSequence();
 async function encodeQueue(entries:string[],first=committedSequence()+1):Promise<string>{
  const payload=JSON.stringify({version:3,first,entries});
  return JSON.stringify([payload,await digest(payload)]);
 }
 async function decodeQueue(raw:unknown):Promise<string[]>{
  if(raw===undefined)return [];
  if(typeof raw!=='string')throw Error('Invalid pending journal');
  const envelope:unknown=JSON.parse(raw);
  if(!Array.isArray(envelope)||typeof envelope[0]!=='string'||await digest(envelope[0])!==envelope[1])throw Error('Pending journal checksum mismatch');
  const data=JSON.parse(envelope[0]);
  if(Array.isArray(data))return [envelope[0]];
  if((data?.version!==2&&data?.version!==3)||!Array.isArray(data.entries)||data.entries.length<1||data.entries.length>32||!data.entries.every((e:unknown)=>typeof e==='string'))throw Error('Invalid pending journal queue');
  if(data.version===3&&data.first!==committedSequence()+1)throw Error('Pending journal sequence mismatch');
  return data.entries;
 }
 async function drain(onCommitted?:(raw:string)=>void,prepared?:readonly PreparedEntry[]){
  const entries=await decodeQueue(pair.pending);
  // A newly staged batch was independently replayed and packed in this
  // session before staging. Require exact equality with the checksummed
  // journal envelope before reusing that proof. Recovery and retries of
  // previously staged data always take the full verification.
  let verified:readonly {step:Event;raw:string}[];
  if(prepared&&prepared.length===entries.length&&prepared.every((item,i)=>item.journal===entries[i])){
   verified=prepared;
  }else{
   let cursor=head;
   const replayed:{step:Event;raw:string}[]=[];
   for(const entry of entries){
    const staged=await unpack(entry);
    const candidate=replay(staged.base,staged.events);
    const step=staged.events[0];
    if(!step||staged.events.length!==1||staged.base!==cursor||await digest(candidate)!==staged.hash)throw Error('Pending journal replay mismatch');
    replayed.push({step,raw:candidate});cursor=candidate;
   }
   verified=replayed;
  }
  for(const [i,item] of verified.entries()){
   const rotate=events.length>=segmentLimit||item.step.clock-clock(base)>tickLimit;
   const nextBase=rotate?head:base,nextEvents=rotate?[item.step]:[...events,item.step];
   const remaining=entries.slice(i+1);
   const next={...await pack(nextBase,nextEvents,item.raw,committedSequence()+1),sequence:committedSequence()+1,pending:remaining.length?await encodeQueue(remaining,committedSequence()+2):undefined};
   try{pair=await transact(db,key,{expected:pair,next,repair:false});}
   catch(error){
    const observed=await transact(db,key);
    if(observed.head!==next.head||observed.journal!==next.journal||observed.format!==next.format||observed.pending!==next.pending||observed.sequence!==next.sequence){
     // Only accept a later checkpoint if it is an exact deterministic prefix
     // of the original verified queue, including the remaining durable suffix.
     if(onCommitted)throw error;
     let candidateBase=nextBase,candidateEvents=nextEvents,candidateHead=item.raw;
     let matched=false;
     for(let j=i+1;j<verified.length;j++){
      const candidate=verified[j];
      if(!candidate)throw Error('Missing verified recovery candidate');
      const rotate=candidateEvents.length>=segmentLimit||candidate.step.clock-clock(candidateBase)>tickLimit;
      candidateBase=rotate?candidateHead:candidateBase;
      candidateEvents=rotate?[candidate.step]:[...candidateEvents,candidate.step];
      candidateHead=candidate.raw;
      const sequence=committedSequence()+j-i+1;
      const suffix=entries.slice(j+1);
      const expected={...await pack(candidateBase,candidateEvents,candidateHead,sequence),sequence,pending:suffix.length?await encodeQueue(suffix,sequence+1):undefined};
      if(observed.head===expected.head&&observed.journal===expected.journal&&observed.format===expected.format&&observed.sequence===expected.sequence&&observed.pending===expected.pending){
       pair=observed;base=candidateBase;events=candidateEvents;head=candidateHead;
       matched=true;break;
      }
     }
     if(!matched)throw error;
     // Restart from the verified durable suffix, never from the stale prefix.
     await drain();return;
    }
    pair=observed;
   }
   base=nextBase;events=nextEvents;head=item.raw;onCommitted?.(head);
  }
 }
 if(pair.pending!==undefined){await drain();recovered=true;}
 // Upgrade only after complete replay and pending-chain validation. A competing
 // session may perform the identical upgrade; accept only the exact same state.
 const committed=await unpack(pair.journal);
 if(committed.version===1){
  const sequence=committedSequence();
  const next={...await pack(base,events,head,sequence),sequence,pending:pair.pending};
  try{pair=await transact(db,key,{expected:pair,next,repair:false});}
  catch(error){
   const observed=await transact(db,key);
   if(observed.head!==next.head||observed.journal!==next.journal||observed.format!==next.format||observed.pending!==next.pending||observed.sequence!==next.sequence)throw error;
   pair=observed;
  }
 }
 const world=restore(head);
 let busy=false;
 async function commitBatch(batch:readonly {raw:string;input:unknown}[],onStaged?:()=>void,onCommitted?:(raw:string)=>void):Promise<void>{
  if(busy)throw Error('Concurrent session commit');
  if(batch.length<1||batch.length>32)throw Error('Pending journal capacity exceeded');
  busy=true;
  try{
   const existing=await decodeQueue(pair.pending);
   const entries:string[]=[],prepared:PreparedEntry[]=[];
   let cursor=head;
   for(const item of batch){
    if(item.raw===cursor&&item.input===null){if(entries.length)throw Error('Unexpected redundant checkpoint');onCommitted?.(cursor);continue;}
    const step=event(clock(item.raw),item.input);
    if(replay(cursor,[step])!==item.raw)throw Error('Save does not match command replay');
    const staged=await pack(cursor,[step],item.raw);
    if(typeof staged.journal!=='string')throw Error('Invalid pending journal encoding');
    entries.push(staged.journal);prepared.push({journal:staged.journal,step,raw:item.raw});cursor=item.raw;
   }
   if(!entries.length)return;
   if(existing.length&&JSON.stringify(existing)!==JSON.stringify(entries))throw Error('Conflicting pending journal');
   if(!existing.length){
    const next={...pair,pending:await encodeQueue(entries)};
    try{pair=await transact(db,key,{expected:pair,next,repair:false,stage:true});}
    catch(error){
     const observed=await transact(db,key);
     if(observed.head!==next.head||observed.journal!==next.journal||observed.format!==next.format||observed.pending!==next.pending||observed.sequence!==next.sequence)throw error;
     pair=observed;
    }
   }
   onStaged?.();
   await drain(onCommitted,existing.length?undefined:prepared);
  }finally{busy=false;}
 }
 async function commit(raw:string,input:unknown=null,onStaged?:()=>void):Promise<void>{
  await commitBatch([{raw,input}],onStaged);
 }
 return {world,recovered,commit,commitBatch};
}

// An explicitly chosen import is a new journal base, never a continuation
// of the prior world's commands. Validate both worlds before replacing the
// checkpoint; compare the complete pair so a staged or concurrent save wins.
export async function replaceCheckpoint(db:IDBDatabase,key:string,raw:string,generator:TerrainGenerator):Promise<void>{
 const imported=restore(raw);
 if(!('clock' in imported))throw Error('Invalid physical save');
 if((imported.generator??1)!==generator)throw Error('Different Valley geography');
 const head=replay(raw,[]),pair=await transact(db,key);
 if(pair.pending!==undefined)throw Error('Save pending — finish or recover it before importing');
 if(typeof pair.head!=='string'||pair.format!==1)throw Error('Current save is not verified');
 const old=restore(pair.head);
 if(!('clock' in old)||(old.generator??1)!==generator)throw Error('Current Valley geography mismatch');
 const segment=await unpack(pair.journal),sequence=pair.sequence;
 if(segment.version!==2||typeof sequence!=='number'||!Number.isSafeInteger(sequence)||sequence<0||sequence>=Number.MAX_SAFE_INTEGER-32||segment.sequence!==sequence)
  throw Error('Invalid current journal sequence');
 const verified=replay(segment.base,segment.events);
 if(verified!==pair.head||await digest(verified)!==segment.hash)throw Error('Current save journal mismatch');
 // Advance the durable sequence even for an identical imported head so an
 // older open session cannot mistake this import for its own checkpoint.
 const next={...await pack(head,[],head,sequence+1),sequence:sequence+1};
 const preserveImport=JSON.stringify([pair.head,segment.hash]);
 await transact(db,key,{expected:pair,next,repair:false,preserveImport});
}

// Last explicitly replaced save remains recoverable after ordinary saves.
// Export only a validated physical checkpoint; never act on it implicitly.
export async function readImportBackup(db:IDBDatabase,key:string):Promise<string|null>{
 const {head}=await transact(db,key+':import-previous');
 if(head===undefined)return null;
 if(typeof head!=='string')throw Error('Invalid pre-import checkpoint');
 const backup:unknown=JSON.parse(head);
 if(!Array.isArray(backup)||backup.length!==2||typeof backup[0]!=='string'||await digest(backup[0])!==backup[1])throw Error('Pre-import checkpoint checksum mismatch');
 clock(backup[0]);
 return backup[0];
}

export async function readCheckpoint(db:IDBDatabase,key:string){
 const {head}=await transact(db,key);
 if(head===undefined)return null;
 if(typeof head!=='string')throw Error('Invalid checkpoint encoding');
 return restore(head);
}
