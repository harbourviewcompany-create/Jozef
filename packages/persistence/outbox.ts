// One durable intent per world and player. A late acknowledgement from a
// second tab must never erase a newer intent.
export function outbox(db:IDBDatabase,world:string,actor:string){
 const key='pending-v2:'+JSON.stringify([world,actor]);
 function change(operation:'read'|'add'|'ack',raw?:string):Promise<string|null>{
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('worlds',operation==='read'?'readonly':'readwrite');
   const store=tx.objectStore('worlds');
   const request=store.get(key);
   let result:string|null=null;
   request.onsuccess=()=>{
    const previous:unknown=request.result;
    if(previous!==undefined&&typeof previous!=='string'){tx.abort();return;}
    result=previous??null;
    if(operation==='add'&&previous===undefined)store.add(raw,key);
    if(operation==='ack'&&previous===raw)store.delete(key);
   };
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(tx.error??Error('Pending action storage unavailable'));
  });
 }
 return {
  read:()=>change('read'),
  async enqueue(raw:string){return await change('add',raw)??raw;},
  acknowledge:(raw:string)=>change('ack',raw)
 };
}
