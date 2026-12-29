import {createHmac,timingSafeEqual} from 'node:crypto';
import {advanceHistory,beginHistory,finishHistory,digest,historyPageSize,type HistoryCursor,type Progress} from './history.js';

// This is an offline verification cursor, not authority to skip live data checks.
export type HistoryTarget={source:string;bodyChecksum:string;progress:Progress;count:number;clock:number};
export type SignedHistoryCheckpoint={payload:string;mac:string};
const hex=/^[a-f0-9]{64}$/;
function binding(target:HistoryTarget){
 if(!hex.test(target.source)||!hex.test(target.bodyChecksum)||!Number.isSafeInteger(target.clock)||target.clock<0)
  throw Error('Invalid checkpoint target');
 // Canonical order, binding every value used by the verifier.
 const s=target.progress;
 if(!s||typeof s.id!=='string'||!s.id||typeof s.origin!=='string'||!hex.test(s.origin)||
    typeof s.head!=='string'||!hex.test(s.head)||![s.p1,s.p2].every(p=>p&&Number.isSafeInteger(p.sequence)&&p.sequence>=0&&typeof p.last==='string'))
  throw Error('Invalid checkpoint progress');
 return digest(JSON.stringify(['jw371-history-v1',target.source,target.bodyChecksum,s.id,s.origin,s.head,
  s.p1.sequence,s.p1.last,s.p2.sequence,s.p2.last,target.count,target.clock]));
}
function authenticate(key:Uint8Array,payload:string){
 if(key.byteLength!==32)throw Error('Checkpoint requires independent 32-byte key');
 return createHmac('sha256',key).update(payload).digest('hex');
}
export function historyCheckpoint(target:HistoryTarget,key:Uint8Array,previous?:SignedHistoryCheckpoint,minRevision=0){
 target=structuredClone(target);
 key=Uint8Array.from(key);
 const targetId=binding(target);
 authenticate(key,'');
 const initial=beginHistory(target.progress,target.count);
 let cursor=initial;
 if(!Number.isSafeInteger(minRevision)||minRevision<0)throw Error('Invalid minimum revision');
 if(previous){
  if(typeof previous.payload!=='string'||previous.payload.length>4096||typeof previous.mac!=='string'||!hex.test(previous.mac)||
     !timingSafeEqual(Buffer.from(previous.mac,'hex'),Buffer.from(authenticate(key,previous.payload),'hex')))
   throw Error('Checkpoint authentication failed');
  const parsed=JSON.parse(previous.payload) as {version:number;target:string;cursor:HistoryCursor};
  if(parsed.version!==1||parsed.target!==targetId)throw Error('Checkpoint target changed');
  cursor=parsed.cursor;
 }
 if(cursor.revision<minRevision||cursor.revision<initial.revision||cursor.revision>target.progress.p1.sequence+target.progress.p2.sequence)
  throw Error('Checkpoint rollback or invalid revision');
 function seal():SignedHistoryCheckpoint{
  const payload=JSON.stringify({version:1,target:targetId,cursor});
  return {payload,mac:authenticate(key,payload)};
 }
 return {
  get revision(){return cursor.revision;},
  get complete(){return cursor.revision===target.progress.p1.sequence+target.progress.p2.sequence;},
  // Work is atomic within one page; a rejected page never advances the cursor.
  page(events:readonly unknown[]){
   if(!events.length||events.length>historyPageSize)throw Error('Invalid checkpoint page size');
   const next:HistoryCursor={...cursor,seen:{...cursor.seen},applied:{...cursor.applied},fingerprints:{...cursor.fingerprints}};
   for(const event of events)advanceHistory(target.progress,next,event,target.clock);
   if(next.revision===target.progress.p1.sequence+target.progress.p2.sequence)finishHistory(target.progress,next);
   cursor=next;return seal();
  },
  seal,
  finish(){finishHistory(target.progress,cursor);return seal();}
 };
}
