import {createHash} from 'node:crypto';
import {restore} from '../packages/runtime/snapshot.js';
import {address} from '../packages/world-kernel/spatial.js';
import type {ActorId,ChunkDirectory} from '../packages/world-kernel/contracts.js';

type Frame={id:string;fields:Record<string,unknown>;receipts:Readonly<Record<string,string>>;chunks:ChunkDirectory};
const different=(a:unknown,b:unknown)=>JSON.stringify(a)!==JSON.stringify(b);

// Only the preceding view per player is retained. A stale or absent cursor
// requests a self-contained view, including after a server restart.
export function stream(){
 const frames=new Map<ActorId,Frame>();
 return (raw:string,actor:ActorId,previous:string|undefined)=>{
  const state=restore(raw);
  if(!('entities' in state)||state.version!==2)throw Error('Expected chunked physical world');
  const {chunks:directory,receipts,...fields}=state;
  const center=address(state.entities[actor].position).chunk.split(',').map(Number);
  const chunks:Record<string,NonNullable<ChunkDirectory[string]>>={};
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
   const key=[(center[0]??0)+x,(center[1]??0)+y,(center[2]??0)+z].join(',');
   const chunk=directory[key];
   if(chunk)chunks[key]=chunk;
  }
  const id=createHash('sha256').update(JSON.stringify([fields,chunks,receipts])).digest('hex');
  const base=frames.get(actor);
  frames.set(actor,{id,fields,chunks,receipts});
  if(!base||base.id!==previous)return {id,base:null,fields,chunks,receipts};
  const edit:Record<string,unknown>={};
  for(const [key,value] of Object.entries(chunks))if(different(value,base.chunks[key]))edit[key]=value;
  for(const key of Object.keys(base.chunks))if(!chunks[key])edit[key]=null;
  const delta=Object.fromEntries(Object.entries(fields).filter(([k,v])=>different(v,base.fields[k])));
  const changes:Record<string,string|null>=Object.create(null);
  for(const [key,value] of Object.entries(receipts))if(value!==base.receipts[key])changes[key]=value;
  for(const key of Object.keys(base.receipts))if(!Object.hasOwn(receipts,key))changes[key]=null;
  return {id,base:base.id,fields:delta,chunks:edit,receipts:changes};
 };
}
