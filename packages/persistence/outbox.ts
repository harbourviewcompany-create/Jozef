import {isIntent,protocol,type Intent} from '../runtime/cooperation.js';
import type {ActorId} from '../world-kernel/contracts.js';

// The previous format was one serialized intent. Read it in place, then
// transition to the FIFO on the next successful transaction.
export function outbox(db:IDBDatabase,world:string,actor:ActorId){
 const key='pending-v2:'+JSON.stringify([world,actor]);
 function read(raw:unknown):Intent[]{
  if(raw===undefined)return [];
  if(typeof raw!=='string')throw Error('Invalid outbox');
  const data:unknown=JSON.parse(raw);
  const list:unknown[]=Array.isArray(data)?data:[data];
  if(!list.length||list.length>8)throw Error('Invalid queue length');
  let last=0;
  return list.map(item=>{
   if(!isIntent(item)||item.world!==world||item.expectedActor!==actor||
      (last!==0&&item.sequence!==last+1))throw Error('Invalid pending sequence');
   last=item.sequence;
   return item;
  });
 }
 function change(edit?:(list:Intent[])=>void):Promise<Intent[]>{
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('worlds',edit?'readwrite':'readonly');
   const store=tx.objectStore('worlds'),request=store.get(key);
   let result:Intent[]=[],reason:unknown;
   request.onsuccess=()=>{
    try{
     result=read(request.result);
     if(edit){
      edit(result);
      if(result.length)store.put(JSON.stringify(result),key);
      else store.delete(key);
     }
    }catch(error){reason=error;tx.abort();}
   };
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(reason??tx.error??Error('Pending storage unavailable'));
  });
 }
 return {
  read:()=>change(),
  enqueue(action:Record<string,unknown>,sequence:number,revision:number){
   return change(list=>{
    if(list.length>=8)throw Error('Outbox full');
    const tail=list.at(-1);
    const next=Math.max(sequence,tail?.sequence??0)+1;
    if(tail&&next!==tail.sequence+1)throw Error('Stale tab');
    list.push({version:protocol,world,expectedActor:actor,sequence:next,
     revision:Math.max(revision,(tail?.revision??-1)+1),action});
   });
  },
  finish(sent:Intent,rejected:boolean){
   return change(list=>{
    if(JSON.stringify(list[0])!==JSON.stringify(sent))throw Error('Outbox changed in another tab');
    list.shift();
    if(rejected)list.length=0; // Remaining commands assumed this predecessor succeeded.
   });
  }
 };
}
