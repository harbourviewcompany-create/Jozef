import {renderWorld} from './render.js';
import {createCamera} from './camera.js';
import {createHud} from './hud.js';
import {adventureInput} from './input.js';
import {gait} from './motion.js';
import {diagnostics} from './diagnostics.js';
import {sound} from './sound.js';
import {explorer} from './explore.js';
import {join} from './shared.js';
import type {ActorId} from '../packages/world-kernel/contracts.js';
import {Runtime} from '../packages/runtime/index.js';
import {restore} from '../packages/runtime/snapshot.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import type {classicView} from '../packages/presentation/projection.js';
import {loadLocal} from '../packages/persistence/local.js';
import {openWorldDB,openSession,classifyStorageFailure} from '../packages/persistence/indexed.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
function element<T extends Element>(selector:string,kind:{new():T}):T{const e=document.querySelector(selector);if(!(e instanceof kind))throw Error('Missing element '+selector);return e;}
function message(e:unknown):string{return e instanceof Error?e.message:String(e);}
const listen=sound(element('#sound',HTMLButtonElement));
const profile=diagnostics();
const shared=location.pathname==='/shared';
let actor:ActorId='p1',remote:PhysicalWorld|undefined,send:Awaited<ReturnType<typeof join>>|undefined;
let travel:{from:Position;to:Position;started:number}|undefined;
function peerAt(now:number):Position|undefined{
 if(!travel)return;
 const t=Math.max(0,Math.min(1,(now-travel.started)/130));
 const {from,to}=travel;
 if(t>=1){travel=undefined;return to;}
 return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t};
}
const key='jozef-reborn-world-v2',canvas=element('#world',HTMLCanvasElement),status=element('#status',HTMLElement);
const context=canvas.getContext('2d');if(!context)throw Error('Canvas unavailable');const ctx:CanvasRenderingContext2D=context;
let committedWorld:PhysicalWorld|undefined;
let session:Awaited<ReturnType<typeof openSession>>,runtime:Runtime,mode:'mine'|'build'='mine',view:'classic'|'valley'='classic',projection:ReturnType<typeof classicView>|undefined,last:number|undefined,dirty=true;
function say(s:string){status.textContent=s;}
if(shared){
 element('#save',HTMLElement).hidden=true;
 element('main p',HTMLElement).textContent='Shared valley · Progress saves automatically';
 say('Connecting…');
 try{
  send=await join((id,state)=>{
   const peer=id==='p1'?'p2':'p1';
   const prior=remote?.entities[peer].position,to=state.entities[peer].position;
   if(prior&&(prior.x!==to.x||prior.y!==to.y||prior.z!==to.z)){
    const now=performance.now(),from=peerAt(now)??prior;
    travel=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)<=3?{from,to,started:now}:undefined;
   }
   actor=id;remote=state;dirty=true;
   canvas.dataset['revision']=String(state.revision);
  },say,profile);
 }catch(e){say(message(e));}
}else try{
 const db=await openWorldDB();
 session=await openSession(db,key,()=>new Runtime(loadLocal(localStorage,key)??createPhysicalWorld(17)).save());
 runtime=new Runtime(session.world);
 if('entities' in session.world)committedWorld=session.world;
 runtime.start();
 if(session.recovered)say('World recovered and verified');
}catch(e){say('Cannot load world: '+message(e)+' — saved data was not reset.');throw e;}
type CommandOutcome={status:'rejected';reason:string}|{status:'forwarded'}|{status:'submitted';id:string;revision:number};
type PendingSave={raw:string;input:unknown;receipt?:{id:string;revision:number}};
const pending:PendingSave[]=[];
let activeBatch:PendingSave[]|undefined;
function acknowledge(receipt:NonNullable<PendingSave['receipt']>){
 canvas.dataset['committedCommand']=receipt.id;
 canvas.dataset['committedRevision']=String(receipt.revision);
}
let saving=false,failed=false,runtimeFailed=false,lastSave=0;
let retryTimer:ReturnType<typeof setTimeout>|undefined,retryCount=0;
function cancelRetry(){if(retryTimer!==undefined){clearTimeout(retryTimer);retryTimer=undefined;}}
function scheduleRetry(){if(retryCount>=3||retryTimer!==undefined||document.hidden||runtimeFailed)return;
 const delay=500*2**retryCount++;retryTimer=setTimeout(()=>{retryTimer=undefined;if(!document.hidden&&!runtimeFailed)void flush();},delay);
}
async function flush(){
 if(saving)return;
 cancelRetry();
 saving=true;
 if(!runtimeFailed)say('Saving…');
 try{
  while(pending.length){
   const batch=activeBatch??=pending.slice();
   await session.commitBatch(batch.slice(),()=>{
    for(const next of batch)if(next.receipt){canvas.dataset['acceptedCommand']=next.receipt.id;canvas.dataset['acceptedRevision']=String(next.receipt.revision);}
   },raw=>{
    const next=pending[0];
    if(!next||next.raw!==raw)throw Error('Committed queue order mismatch');
    const committed=restore(raw);
    if('entities' in committed)committedWorld=committed;
    pending.shift();batch.shift();dirty=true;
    if(next.receipt)acknowledge(next.receipt);
   });
   // A checkpoint identical to the committed head needs no transaction.
   if(batch.length)throw Error('Incomplete batch finalization');
   activeBatch=undefined;
  }
  if(failed&&!runtimeFailed&&!document.hidden&&!menuOpen)runtime.start();
  failed=false;retryCount=0;
  if(!runtimeFailed)say('World saved');
 }catch(e){
  failed=true;
  runtime.suspend();
  const kind=classifyStorageFailure(e);
  say('Save failed: '+message(e)+' — play paused');
  if(kind==='transient')scheduleRetry();
 }finally{saving=false;}
}
function save(input:unknown=null){
 if(!failed&&!runtimeFailed&&pending.length<32&&(input!==null||pending.length===0)){
  pending.push({raw:runtime.save(),input});
  lastSave=runtime.tick;
 }
 return flush();
}
function command(c:Record<string,unknown>):CommandOutcome{
 function reject(reason:string):CommandOutcome{say(reason);return {status:'rejected',reason};}
 if(lost||menuOpen)return {status:'rejected',reason:'Gameplay input unavailable'};
 if(shared){if(!send)return reject('Shared world unavailable');send(c);return {status:'forwarded'};}
 if(runtimeFailed)return {status:'rejected',reason:'Simulation paused'};
 if(failed)return reject('Save failed — use Save to retry before continuing');
 if(pending.length>=32)return reject('Saving backlog — wait before continuing');
 try{
  const input={...c,id:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),actor,revision:runtime.revision};
  const prepared=runtime.dispatchPrepared(input);
  pending.push({raw:prepared.raw,input,receipt:{id:input.id,revision:prepared.revision}});
  lastSave=runtime.tick;
  dirty=true;
  void flush();
  return {status:'submitted',id:input.id,revision:prepared.revision};
 }catch(e){return reject(message(e));}
}
let presented:PhysicalWorld|undefined,presentedTick=-1,presentedRevision=-1;
function currentWorld():PhysicalWorld|undefined{
 if(shared)return remote;
 if((pending.length||failed)&&committedWorld)return committedWorld;
 if(presented&&presentedTick===runtime.tick&&presentedRevision===runtime.revision)return presented;
 const state=runtime.snapshot();
 if(!('entities' in state))throw Error('Physical world required');
 presented=state;presentedTick=runtime.tick;presentedRevision=runtime.revision;
 return state;
}
const quest=element('#quest',HTMLElement),action=element('#action',HTMLButtonElement);
const climbButton=element('#climb',HTMLButtonElement);
const sell=element('#sell',HTMLButtonElement);
const project=element('#project',HTMLButtonElement);
const updateHud=createHud({quest,action,climbButton,sell,project,inventory:element('#inventory',HTMLElement)},command);
let eyes:ReturnType<typeof explorer>|undefined,walking=false;
const walk=element('#explore',HTMLButtonElement),toggle=element('#view',HTMLButtonElement);
const help=element('main p',HTMLElement),original=help.textContent;
const camera=createCamera(canvas,()=>{dirty=true;});
function cameraControls(){
 profile?.change();
 walk.textContent=walking?'Exit 3D':'Walk 3D';
 toggle.textContent=walking||view==='valley'?'Classic 2D':'Valley view';
 help.textContent=walking?'Drag to look. Tap a face to mine or build. Left is west, right is east.':original;
 canvas.setAttribute('aria-label',walking?'First-person world':view==='valley'?'Valley view':'Classic world view');
 camera.cancel();cancelMovement();projection=undefined;picks=[];presentedWorld=undefined;dirty=true;
}
walk.onclick=()=>{
 try{eyes??=explorer();}catch{say('3D unavailable. Other views are ready.');return;}
 walking=!walking;cameraControls();
};
const actors={p1:gait(),p2:gait()};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 reducedMotion.addEventListener('change',()=>{dirty=true;});
let animating=false;
let presentedWorld:PhysicalWorld|undefined;
let picks:{x:number;y:number;position:Position}[]=[];
let lastHudWorld:PhysicalWorld|undefined,lastHudActor:ActorId|undefined,lastHud:ReturnType<typeof updateHud>|undefined;
function draw(){
 const w=currentWorld();
 if(!w)return;
 listen(w,actor);
 const now=performance.now(),reduced=reducedMotion.matches;
 const interpolatedPeer=peerAt(now);
 const peerPosition=reduced?undefined:interpolatedPeer;
 const poses={p1:actors.p1.sample(w.entities.p1.position,now,reduced),p2:actors.p2.sample(w.entities.p2.position,now,reduced)};
 const localPose=poses[actor],otherPose=poses[actor==='p1'?'p2':'p1'];
 animating=localPose.moving||otherPose.moving;
 const hud=lastHudWorld===w&&lastHudActor===actor&&lastHud?lastHud:updateHud(w,actor);
 lastHudWorld=w;lastHudActor=actor;lastHud=hud;
 const rendered=renderWorld(ctx,{w,actor,reduced,peerPosition,localPose,otherPose,hud,walking,eyes,view,yaw:camera.yaw,pitch:camera.pitch});
 projection=rendered.projection;picks=rendered.picks;presentedWorld=w;
}
// All presentation movement sources share one admission boundary.
// No queued movement survives release, visibility changes or a view switch.
let lastMovement=-Infinity;
function requestMovement(dx:number,dz:number,continuous=false){
 if(document.hidden||lost||menuOpen||!Number.isInteger(dx)||!Number.isInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1)return;
 const now=performance.now();
 if(continuous&&now-lastMovement<190)return;
 lastMovement=now;
 const started=profile?performance.now():0;
 command({type:'move',dx,dz});
 profile?.input(started);
}
const cancelMovement=adventureInput(requestMovement);
const shell=element('main',HTMLElement),menu=element('#hud-menu',HTMLButtonElement),panel=element('#hud-panel',HTMLElement);
const closeMenu=element('#hud-close',HTMLButtonElement),objectiveToggle=element('#hud-objectives',HTMLButtonElement),accessToggle=element('#hud-access',HTMLButtonElement);
let menuOpen=false;
function setMenu(open:boolean){
 menuOpen=open;camera.cancel();cancelMovement();panel.hidden=!open;
 for(const e of shell.querySelectorAll<HTMLElement>('header,section,nav,canvas'))e.inert=open;
 if(!shared){if(open){runtime.suspend();void save();}else if(!failed&&!runtimeFailed&&!document.hidden){last=undefined;runtime.start();}}
 menu.setAttribute('aria-expanded',String(open));
 if(open){element('#hud-stock',HTMLElement).textContent=element('#inventory',HTMLElement).textContent;closeMenu.focus();}
 else menu.focus();
 dirty=true;
}
function selectPerspective(next:'classic'|'valley'|'first'){
 if(next==='first'){try{eyes??=explorer();}catch{say('3D unavailable');return;}}
 walking=next==='first';if(next!=='first')view=next;
 cameraControls();setMenu(false);
}
element('#hud-classic',HTMLButtonElement).onclick=()=>selectPerspective('classic');
element('#hud-valley',HTMLButtonElement).onclick=()=>selectPerspective('valley');
element('#hud-first',HTMLButtonElement).onclick=()=>selectPerspective('first');
menu.onclick=()=>setMenu(!menuOpen);closeMenu.onclick=()=>setMenu(false);
objectiveToggle.onclick=()=>{const next=shell.dataset['objectives']!=='true';shell.dataset['objectives']=String(next);objectiveToggle.setAttribute('aria-pressed',String(next));};
accessToggle.onclick=()=>{cancelMovement();const next=shell.dataset['accessibleMovement']!=='true';shell.dataset['accessibleMovement']=String(next);accessToggle.setAttribute('aria-pressed',String(next));};
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen){e.preventDefault();setMenu(false);}
 if(e.key==='Tab'&&menuOpen){const buttons=[menu,...panel.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];const i=buttons.indexOf(document.activeElement as HTMLButtonElement);e.preventDefault();buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();}});
function resizeViewport(){
 const bounds=shell.getBoundingClientRect();
 if(bounds.width<=0||bounds.height<=0)return;
 const scale=Math.min(1,960/Math.max(bounds.width,bounds.height));
 const width=Math.max(1,Math.round(bounds.width*scale)),height=Math.max(1,Math.round(bounds.height*scale));
 if(canvas.width===width&&canvas.height===height)return;
 camera.cancel();cancelMovement();projection=undefined;picks=[];presentedWorld=undefined;
 canvas.width=width;canvas.height=height;dirty=true;
}
window.addEventListener('resize',resizeViewport);
const viewportObserver=new ResizeObserver(resizeViewport);viewportObserver.observe(shell);
resizeViewport();

let material:'dirt'|'stone'='dirt';
element('#mode',HTMLElement).onclick=()=>{
 if(mode==='mine'){mode='build';material='dirt';}
 else if(material==='dirt'&&currentWorld()?.players[actor].stone)material='stone';
 else mode='mine';
 element('#mode',HTMLElement).textContent=mode==='mine'?'Mine':material==='dirt'?'Build earth':'Build stone';
};
toggle.onclick=()=>{view=walking||view==='valley'?'classic':'valley';walking=false;cameraControls();};
element('#save',HTMLElement).onclick=()=>{retryCount=0;return save();};
canvas.addEventListener('pointerdown',e=>{if(!lost&&!menuOpen)camera.begin(e,walking);});
canvas.addEventListener('pointerup',e=>{
 const point=camera.finish(e);
 if(!point||lost||menuOpen||dirty||!presentedWorld)return;
 const current=currentWorld();
 if(!current||current.revision!==presentedWorld.revision||current.entities[actor].position.x!==presentedWorld.entities[actor].position.x||current.entities[actor].position.y!==presentedWorld.entities[actor].position.y||current.entities[actor].position.z!==presentedWorld.entities[actor].position.z)return;
 const {x,y}=point;
 if(walking){
  const hit=eyes?.pick(x,y);
  if(hit)command(mode==='mine'?{type:mode,position:hit.position}:{type:mode,position:hit.adjacent,material});
  return;
 }
 let position:Position;
 if(view==='classic'){
  if(!projection)return;
  position={x:projection.x+Math.floor(x/32),y:projection.y-Math.floor(y/32),z:projection.z};
 }else{
  const hit=[...picks].reverse().find(t=>Math.abs(t.x-x)/19+Math.abs(t.y-y)/10<=1);
  if(!hit)return;
  position={...hit.position,y:hit.position.y+(mode==='build'?1:0)};
 }
 command({type:mode,position,...(mode==='build'?{material}:{})});
});
let lost=false;
canvas.addEventListener('contextlost',event=>{event.preventDefault();lost=true;camera.cancel();cancelMovement();profile?.loss();say('Restoring picture…');});
canvas.addEventListener('contextrestored',()=>{
 lost=false;eyes?.dispose();eyes=undefined;walking=false;cameraControls();
 say('Picture restored');
});
function frame(now:number){
 profile?.frame(now);
 // Frame timestamps may predate module initialization or a resume event.
 const elapsed=last===undefined||now<last?0:now-last;
 const started=profile?performance.now():0;
 let n=0;
 if(!shared&&!runtimeFailed&&!menuOpen){try{n=runtime.advance(elapsed);}catch(error){runtimeFailed=true;runtime.suspend();cancelMovement();profile?.error();say('Simulation paused: '+message(error)+' — reload to recover the last saved world.');}}
 if(!shared)profile?.simulation(started);
 last=now;
 if(!shared&&!runtimeFailed&&!failed&&runtime.tick-lastSave>=600&&!saving)void save();
 if(!document.hidden&&!lost&&(n||dirty||travel||animating)){
  const start=profile?performance.now():0;
  try{draw();dirty=false;profile?.draw(walking?'walking':view,start);}
  catch(error){
   profile?.error();
   if(walking){eyes?.dispose();eyes=undefined;walking=false;cameraControls();say('3D interrupted. Returned to the previous view.');}
   else{say('Drawing interrupted. '+message(error));dirty=false;}
  }
 }
 requestAnimationFrame(frame);
}
if(!shared)document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelRetry();runtime.suspend();void save();}
 else{last=undefined;if(!failed&&!runtimeFailed&&!menuOpen)runtime.start();}
});
requestAnimationFrame(frame);
