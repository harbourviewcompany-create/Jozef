import {receiver} from '../packages/runtime/stream.js';
import {openWorldDB} from '../packages/persistence/indexed.js';
import {outbox} from '../packages/persistence/outbox.js';
import {decodeReply,isIntent,protocol} from '../packages/runtime/cooperation.js';
import type {Intent} from '../packages/runtime/cooperation.js';
import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';

async function post(path:string,data:unknown,cursor=''){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),4000);
 try{
  const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Valley-View':cursor},body:JSON.stringify(data),signal:controller.signal});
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
 const db=await openWorldDB();
 const view=receiver();
 let world='',sequence=0,revision=0,actor:ActorId|undefined;
 let queue:ReturnType<typeof outbox>|undefined;
 let pending:string|null=null;
 let busy=false,writing=false,ready=false,stopped=false,delay=500;
 let timer:number|undefined;
 function pause(reason:string){
  stopped=true;
  say(reason);
 }
 async function poll(){
  if(busy||stopped)return;
  clearTimeout(timer);
  busy=true;
  const saved=pending;
  try{
   let sent:Intent|null=null;
   if(saved!==null){
    const decoded:unknown=JSON.parse(saved);
    if(!isIntent(decoded)||decoded.world!==world||decoded.expectedActor!==actor)
     return pause('Pending action could not be verified. Data preserved.');
    sent=decoded;
   }
   const reply=decodeReply(view.receive(JSON.parse(await post('/sync',sent,view.cursor()))),sent);
   if(world&&(world!==reply.world||actor!==reply.actor||sequence>reply.sequence||revision>reply.state.revision))
    return pause('World or player changed. Reload to continue.');
   actor=reply.actor;
   world=reply.world;sequence=reply.sequence;revision=reply.state.revision;
   if(!queue){
    const initial=outbox(db,world,actor);
    pending=await initial.read();
    queue=initial;
   }
   if(saved!==null){
    await queue.acknowledge(saved);
    pending=null;
   }
   update(actor,reply.state);
   if(!ready||sent)say(reply.result==='conflict'?'World changed. Try again.':
    reply.result==='invalid'?'Action unavailable':pending?'Confirming saved action…':'Connected · Player '+actor.slice(1));
   ready=true;delay=500;
  }catch(error){
   view.reset();
   if(error instanceof Error){
    if(error.message.startsWith('Pair this')||error.message==='Pairing changed'||error.message.startsWith('Incompatible'))
     return pause(error.message);
    if(error instanceof SyntaxError&&saved!==null){
     try{JSON.parse(saved);}catch{return pause('Damaged pending action. Data preserved.');}
    }
   }
   ready=false;delay=Math.min(4000,delay*2);say('Reconnecting…');
  }finally{
   busy=false;
   if(!stopped&&!document.hidden)timer=window.setTimeout(poll,pending!==null&&saved===null?0:delay);
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)clearTimeout(timer);
  else void poll();
 });
 window.addEventListener('online',()=>void poll());
 await poll();
 return async(action:Record<string,unknown>)=>{
  if(!ready||stopped||writing||pending!==null||!actor||!queue)return;
  const input:Intent={version:protocol,world,expectedActor:actor,sequence:sequence+1,revision,action};
  writing=true;
  try{
   const raw=JSON.stringify(input);
   pending=await queue.enqueue(raw);
   if(pending!==raw)say('Another action is pending. Try again after sync.');
   void poll();
  }catch{pause('Device storage unavailable. Action was not sent.');}
  finally{writing=false;}
 };
}
