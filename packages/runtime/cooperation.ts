import type {ActorId} from '../world-kernel/contracts.js';
import {restore} from './snapshot.js';

export const protocol=2;
export type Intent=Readonly<{
 version:typeof protocol;world:string;expectedActor:ActorId;
 sequence:number;revision:number;action:Record<string,unknown>;
}>;
const record=(v:unknown):v is Record<string,unknown>=>typeof v==='object'&&v!==null&&!Array.isArray(v);
const natural=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const actorId=(v:unknown):v is ActorId=>v==='p1'||v==='p2';

export function isIntent(value:unknown):value is Intent{
 return record(value)&&value['version']===protocol&&typeof value['world']==='string'&&
  actorId(value['expectedActor'])&&natural(value['sequence'])&&value['sequence']>0&&
  natural(value['revision'])&&record(value['action'])&&
  Object.keys(value).sort().join('|')==='action|expectedActor|revision|sequence|version|world';
}

export function decodeReply(value:unknown,sent:Intent|null){
 if(!record(value)||value['version']!==protocol)throw Error('Incompatible shared world protocol');
 const {actor,world,sequence,result,raw}=value;
 if(!actorId(actor)||typeof world!=='string'||world.length===0||!natural(sequence)||typeof raw!=='string')
  throw Error('Invalid shared world reply');
 const state=restore(raw);
 if(!('entities' in state)||state.locomotion!==undefined||sequence>state.revision)throw Error('Invalid shared state');
 if(sent){
  if(sent.world!==world||sent.expectedActor!==actor)throw Error('Pairing changed');
  if(result==='accepted'||result==='duplicate'){
   if(sequence!==sent.sequence||state.revision<=sent.revision)throw Error('Invalid acknowledgement');
  }else if(result!=='invalid'&&result!=='conflict')throw Error('Unrecognized acknowledgement');
 }else if(result!=='sync')throw Error('Expected synchronization');
 return {actor,world,sequence,result,state};
}
