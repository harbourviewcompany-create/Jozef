import {restore} from './snapshot.js';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);

export function receiver(){
 let receipts=new Map<string,string>();
 let id='',fields:Record<string,unknown>={},chunks:Record<string,unknown>={};
 return {
  cursor:()=>id,
  reset:()=>{id='';},
  receive(value:unknown){
   if(!object(value))throw Error('Missing sync packet');
   const frame=value['frame'];
   if(!object(frame)||!object(frame['fields'])||!object(frame['chunks'])||!object(frame['receipts'])||
      typeof frame['id']!=='string'||!/^[a-f0-9]{64}$/.test(frame['id']))throw Error('Invalid view');
   const full=frame['base']===null;
   if(!full&&(!id||frame['base']!==id))throw Error('Shared view out of date');
   const next={...(full?{}:fields),...frame['fields']};
   const edits:Record<string,unknown>=full?{}:{...chunks};
   for(const [key,chunk] of Object.entries(frame['chunks'])){
    if(!/^-?\d+,-?\d+,-?\d+$/.test(key))throw Error('Invalid chunk address');
    if(chunk===null)delete edits[key];else edits[key]=chunk;
   }
   if(Object.keys(edits).length>27)throw Error('Too many streamed chunks');
   const recent=full?new Map<string,string>():new Map(receipts);
   for(const [key,value] of Object.entries(frame['receipts'])){
    if(value===null)recent.delete(key);
    else if(typeof value==='string')recent.set(key,value);
    else throw Error('Invalid receipt update');
   }
   if(recent.size>128)throw Error('Too many receipts');
   const raw=JSON.stringify({...next,chunks:edits,receipts:Object.fromEntries(recent)});
   restore(raw);
   fields=next;chunks=edits;receipts=recent;id=frame['id'];
   return {...value,raw};
  }
 };
}
