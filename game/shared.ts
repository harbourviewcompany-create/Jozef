import {restore} from '../packages/runtime/snapshot.js';
import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';

async function post(path:string,data:unknown){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),4000);
 try{
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:controller.signal});
  if(response.status===401)throw Error('Pair this device with a private link');
  if(!response.ok)throw Error('Connection interrupted');
  return await response.text();
 }finally{clearTimeout(timer);}
}

export async function join(update:(actor:ActorId,world:PhysicalWorld)=>void,say:(s:string)=>void){
 const key=location.hash.slice(1);
 if(key){
  history.replaceState(null,'','/shared');
  await post('/pair',key);
 }
 let world='',sequence=0,revision=0,actor:ActorId|undefined;
 let pending:Record<string,unknown>|null=null;
 let busy=false,ready=false,stopped=false,delay=500;
 let timer:number|undefined;
 async function poll(){
  if(busy||stopped)return;
  clearTimeout(timer);
  busy=true;
  const sent=pending;
  try{
   const reply=JSON.parse(await post('/sync',sent));
   if(reply.version!==1||typeof reply.world!=='string'||!Number.isSafeInteger(reply.sequence)||
      (reply.actor!=='p1'&&reply.actor!=='p2')||typeof reply.raw!=='string')throw Error('Invalid host response');
   if(world&&(world!==reply.world||actor!==reply.actor||sequence>reply.sequence)){
    stopped=true;say('World or player changed. Reload to continue.');return;
   }
   const next=restore(reply.raw);
   if(!('entities' in next)||next.revision<revision)throw Error('Invalid host state');
   actor=reply.actor;
   world=reply.world;sequence=reply.sequence;revision=next.revision;
   update(reply.actor,next);
   if(sent)pending=null;
   if(!ready||sent)say(reply.result==='conflict'?'World changed. Try again.':
    reply.result==='invalid'?'Action unavailable':'Connected · Player '+reply.actor.slice(1));
   ready=true;delay=500;
  }catch(error){
   if(error instanceof Error&&error.message.startsWith('Pair this')){
    stopped=true;say(error.message);return;
   }
   ready=false;delay=Math.min(4000,delay*2);say('Reconnecting…');
  }finally{
   busy=false;
   if(!stopped&&!document.hidden)timer=window.setTimeout(poll,pending&&!sent?0:delay);
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)clearTimeout(timer);
  else void poll();
 });
 window.addEventListener('online',()=>void poll());
 await poll();
 return (action:Record<string,unknown>)=>{
  if(!ready||stopped||pending)return;
  pending={version:1,world,sequence:sequence+1,revision,action};
  void poll();
 };
}
