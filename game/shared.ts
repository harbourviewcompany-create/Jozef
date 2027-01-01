import type {Profile} from './diagnostics.js';
import {move} from '../packages/world-kernel/physical.js';
import {decodeCommand} from '../packages/world-kernel/commands.js';
import {receiver} from '../packages/runtime/stream.js';
import {openWorldDB} from '../packages/persistence/indexed.js';
import {outbox} from '../packages/persistence/outbox.js';
import {decodeReply} from '../packages/runtime/cooperation.js';
import type {Intent} from '../packages/runtime/cooperation.js';
import type {ActorId,PhysicalWorld} from '../packages/world-kernel/contracts.js';

import {post} from './shared-transport.js';

const inviteSlot='valley-pending-invite';
function storeInvite(key:string){try{sessionStorage.setItem(inviteSlot,key);return true;}catch{return false;}}
function savedInvite(){try{return sessionStorage.getItem(inviteSlot);}catch{return null;}}
function clearSavedInvite(){try{sessionStorage.removeItem(inviteSlot);}catch{}}
function cleanInviteUrl(){history.replaceState(null,'',location.pathname+location.search);}
function foreground():Promise<void>{
 if(!document.hidden&&navigator.onLine)return Promise.resolve();
 return new Promise(resolve=>{
  const check=()=>{
   if(document.hidden||!navigator.onLine)return;
   document.removeEventListener('visibilitychange',check);window.removeEventListener('online',check);resolve();
  };
  document.addEventListener('visibilitychange',check);window.addEventListener('online',check);check();
 });
}

export async function join(update:(actor:ActorId,world:PhysicalWorld)=>void,say:(s:string)=>void,profile?:Profile,onAccepted?:(before:PhysicalWorld,after:PhysicalWorld,actor:ActorId,action:unknown)=>void){
 let key=location.hash.slice(1);
 // Keep retry material in tab-local session storage so a same-tab reload can
 // resume, but scrub the bearer secret from the address bar immediately.
 if(key){if(storeInvite(key))cleanInviteUrl();}
 else{key=savedInvite()??'';if(key)cleanInviteUrl();}
 if(key){
  for(let wait=500;;wait=Math.min(4000,wait*2)){
   await foreground();
   try{await post('/pair',key);break;}
   catch(error){
    // A reopened invite is already spent. Let the first sync decide whether
    // this device still has a session; it asks for a new link if not.
    if(error instanceof Error&&error.message.startsWith('Pair this'))break;
    say('Reconnecting…');
    await new Promise(resolve=>setTimeout(resolve,wait));
   }
  }
 }
 const db=await openWorldDB();
 const view=receiver();
 let world='',sequence=0,revision=0,actor:ActorId|undefined;
 let queue:ReturnType<typeof outbox>|undefined;
 let pending:Intent[]=[];
 let busy=false,writing=0,ready=false,stopped=false,delay=500;
 let timer:number|undefined;
 let confirmed:PhysicalWorld|undefined;
 let stream:EventSource|undefined;
 let refresh=false;
 let suspended=false;
 let active:AbortController|undefined;

 function listen(){
  if(stopped||suspended||!navigator.onLine||document.hidden||stream||!window.EventSource)return;
  const source=new EventSource('/changes');stream=source;
  source.onmessage=()=>{if(stream!==source||!live())return;if(busy)refresh=true;else void poll();};
  // The HTTP polling lifecycle owns reconnect. Do not leave an autonomous
  // EventSource retry running during host restart, suspension or page reload.
  source.onerror=()=>{if(stream===source)disconnect();};
 }
 function disconnect(){
  const source=stream;stream=undefined;
  if(source){source.onmessage=null;source.onerror=null;source.close();}
 }
 function preview(){
  if(!confirmed||!actor)return;
  let projected=confirmed;
  for(const {action,sequence:issued} of pending){
   if(issued<=sequence)continue;
   if(action['type']!=='move')break;
   try{
    const command=decodeCommand({...action,actor,id:'preview_'+projected.revision,revision:projected.revision});
    if(command.type==='move')projected=move(projected,command);
   }catch{break;}
  }
  // Only the local transform is speculative. Inventory, history and terrain
  // always come from the last verified host response.
  update(actor,{...confirmed,entities:{...confirmed.entities,[actor]:projected.entities[actor]}});
 }
 function live(controller?:AbortController){
  return !stopped&&!suspended&&!document.hidden&&navigator.onLine&&!controller?.signal.aborted;
 }
 function pause(reason:string){
  stopped=true;ready=false;clearTimeout(timer);disconnect();active?.abort();
  say(reason);
 }
 async function poll(){
  if(busy||!live())return;
  clearTimeout(timer);
  busy=true;
  const sent=pending[0]??null;
  const controller=new AbortController();
  active=controller;
  try{
   const start=performance.now(),body=await post('/sync',sent,view.cursor(),controller);
   if(!live(controller))return;
   const reply=decodeReply(view.receive(JSON.parse(body)),sent);
   if(world&&(world!==reply.world||actor!==reply.actor||sequence>reply.sequence||revision>reply.state.revision))
    return pause('World or player changed. Reload to continue.');
   profile?.response(start,body,reply.state.revision);
   actor=reply.actor;
   world=reply.world;sequence=reply.sequence;revision=reply.state.revision;
   const rejected=reply.result==='conflict'||reply.result==='invalid';
   try{
    if(!queue){
     const initial=outbox(db,world,actor);
     pending=await initial.read();
     queue=initial;
    }
    if(sent)pending=await queue.finish(sent,rejected);
   }catch{return pause('Device queue changed or unavailable. Saved actions preserved. Reload to verify.');}
   const prior=confirmed;confirmed=reply.state;
   clearSavedInvite();
   // IDB finalization is asynchronous. Commit the verified receipt once, but
   // never publish a connected UI or reopen SSE from a suspended/stale poll.
   if(!live(controller))return;
   preview();
   if(prior&&sent&&reply.result==='accepted')onAccepted?.(prior,reply.state,reply.actor,sent.action);
   if(!ready||sent)say(reply.result==='conflict'?'World changed. Try again.':
    reply.result==='invalid'?'Action unavailable':pending.length?'Confirming saved action…':'Connected · Player '+actor.slice(1));
   ready=true;delay=500;listen();
  }catch(error){
   if(!live(controller))return;
   profile?.interruption();
   view.reset();disconnect();if(confirmed&&actor)update(actor,confirmed);
   if(error instanceof Error){
    if(error.message.startsWith('Pair this')||error.message==='Pairing changed'||error.message.startsWith('Incompatible'))
     return pause(error.message);
   }
   ready=false;delay=Math.min(4000,delay*2);say('Reconnecting…');
  }finally{
   active=undefined;busy=false;
   if(live()){
    const soon=refresh||ready&&pending.length>0;
    refresh=false;
    timer=window.setTimeout(poll,soon?0:delay);

   }
  }
 }
 function suspend(){
  suspended=true;ready=false;clearTimeout(timer);disconnect();active?.abort();view.reset();
 }
 function resume(){
  suspended=false;ready=false;view.reset();refresh=true;void poll();
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)suspend();else resume();
 });
 // WebKit reports requests torn down by a reload as page errors, so stop them
 // before navigation starts. The timer covers a navigation that never happens.
 window.addEventListener('beforeunload',()=>{
  suspend();window.setTimeout(()=>{if(suspended&&!document.hidden)resume();},3000);
 });
 window.addEventListener('pagehide',suspend);
 window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
 window.addEventListener('offline',()=>{
  clearTimeout(timer);disconnect();active?.abort();view.reset();ready=false;
  profile?.interruption();say('Reconnecting…');
 });
 window.addEventListener('online',()=>{refresh=true;void poll();});
 await poll();
 if(confirmed||stopped)clearSavedInvite();
 return (action:Record<string,unknown>)=>{
  if(!ready||!live()||!actor||!queue)return;
  if(pending.length+writing>=8){say('Waiting for the host to catch up');return;}
  writing++;
  // Start storage immediately even if a previous acknowledgement is delayed.
  void queue.enqueue(action,sequence,revision).then(list=>{
   pending=list;
   if(ready&&live()){preview();void poll();}
  }).catch(error=>{
   if(error instanceof Error&&error.message==='Outbox full')say('Waiting for the host to catch up');
   else pause('Device queue unavailable. Reload to verify saved actions.');
  }).finally(()=>{writing=writing-1;}); 
 };
}
