import {createHud} from './hud.js';
import {adventureInput} from './input.js';
import {gait,walkingControls} from './motion.js';
import {diagnostics} from './diagnostics.js';
import {sound} from './sound.js';
import {explorer} from './explore.js';
import {join} from './shared.js';
import type {ActorId} from '../packages/world-kernel/contracts.js';
import {landscape,character,ridge,marker,villageArt} from './art.js';
import {Runtime} from '../packages/runtime/index.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {classicView,terrainView} from '../packages/presentation/projection.js';
import {loadLocal} from '../packages/persistence/local.js';
import {openWorldDB,openSession} from '../packages/persistence/indexed.js';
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
 runtime.start();
 if(session.recovered)say('World recovered and verified');
}catch(e){say('Cannot load world: '+message(e)+' — saved data was not reset.');throw e;}
const pending:{raw:string;input:unknown}[]=[];
let saving=false,failed=false,lastSave=0;
async function flush(){
 if(saving)return;
 saving=true;
 say('Saving…');
 try{
  while(pending.length){
   const next=pending[0];
   if(!next)break;
   await session.commit(next.raw,next.input);
   pending.shift();
  }
  if(failed&&!document.hidden)runtime.start();
  failed=false;
  say('World saved');
 }catch(e){
  failed=true;
  runtime.suspend();
  say('Save failed: '+message(e)+' — play paused');
 }finally{saving=false;}
}
function save(input:unknown=null){
 if(!failed){
  pending.push({raw:runtime.save(),input});
  lastSave=runtime.tick;
 }
 return flush();
}
function command(c:Record<string,unknown>){
 if(lost)return;
 if(shared){send?.(c);return;}
 if(failed||pending.length>=32)return;
 try{
  const input={...c,id:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),actor,revision:runtime.snapshot().revision};
  runtime.dispatch(input);
  dirty=true;
  void save(input);
 }catch(e){say(message(e));}
}
function currentWorld():PhysicalWorld|undefined{
 if(shared)return remote;
 const state=runtime.snapshot();
 if(!('entities' in state))throw Error('Physical world required');
 return state;
}
const quest=element('#quest',HTMLElement),action=element('#action',HTMLButtonElement);
const climbButton=element('#climb',HTMLButtonElement);
const sell=element('#sell',HTMLButtonElement);
const project=element('#project',HTMLButtonElement);
const updateHud=createHud({quest,action,climbButton,sell,project,inventory:element('#inventory',HTMLElement)},command);
let eyes:ReturnType<typeof explorer>|undefined,yaw=0,pitch=.1,walking=false;
const walk=element('#explore',HTMLButtonElement),toggle=element('#view',HTMLButtonElement);
const help=element('main p',HTMLElement),original=help.textContent;
let drag:{id:number;x:number;y:number;yaw:number;pitch:number;moved:boolean}|undefined;
function cameraControls(){
 profile?.change();
 walk.textContent=walking?'Exit 3D':'Walk 3D';
 toggle.textContent=walking||view==='valley'?'Classic 2D':'Valley view';
 help.textContent=walking?'Drag to look. Tap a face to mine or build. Left is west, right is east.':original;
 canvas.setAttribute('aria-label',walking?'First-person world':view==='valley'?'Valley view':'Classic world view');
 drag=undefined;dirty=true;
}
walk.onclick=()=>{
 try{eyes??=explorer();}catch{say('3D unavailable. Other views are ready.');return;}
 walking=!walking;cameraControls();
};
const actors={p1:gait(),p2:gait()};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let animating=false;
let picks:{x:number;y:number;position:Position}[]=[];
function draw(){
 const w=currentWorld();
 if(!w)return;
 listen(w,actor);
 const now=performance.now(),reduced=reducedMotion.matches;
 const peerPosition=peerAt(now);
 const poses={p1:actors.p1.sample(w.entities.p1.position,now,reduced),p2:actors.p2.sample(w.entities.p2.position,now,reduced)};
 const localPose=poses[actor],otherPose=poses[actor==='p1'?'p2':'p1'];
 animating=localPose.moving||otherPose.moving;
 const p=w.entities[actor].position;
 const {target,stage,lit,progress,feast,market,field,dx,dz}=updateHud(w,actor);
 landscape(ctx,lit,reduced?0:w.clock);ridge(ctx,p.x);
 picks=[];
 if(walking&&eyes){eyes.render(ctx,w,actor,yaw,pitch,target,peerPosition,progress,otherPose);return;}
 if(view==='classic'){
  projection=classicView(w,actor);
  for(let r=0;r<17;r++)for(let c=0;c<25;c++){
   const m=projection.tiles[r]?.[c];
   if(!m)continue;
   const x=c*32,y=r*32,variant=Math.floor(Math.abs(Math.sin((projection.x+c)*131+(projection.y-r)*31))*2.99);
   ctx.fillStyle=m==='dirt'?['#955c43','#8a513b','#a26947'][variant]??'#955c43':['#435c72','#50697a','#42566a'][variant]??'#435c72';
   ctx.fillRect(x,y,32,32);
   ctx.fillStyle=m==='dirt'?'#d7956566':'#aed5e166';
   ctx.fillRect(x+4+variant*4,y+9,9,4);ctx.fillRect(x+16,y+20-variant,5,3);
   if(m==='dirt'&&!projection.tiles[r-1]?.[c]){
    ctx.fillStyle='#79954d';ctx.fillRect(x,y,32,7);
    ctx.fillStyle='#bacc6c';ctx.fillRect(x,y,32,3);ctx.fillRect(x+6+variant*7,y-4,3,5);
   }
   ctx.strokeStyle='#142d352c';ctx.strokeRect(x,y,32,32);
  }
  if(p.z===target.z)marker(ctx,(target.x-projection.x)*32+16,(projection.y-target.y+1)*32,stage,w.clock);
  for(const e of projection.entities.filter(e=>e.kind!=='player').sort((a,b)=>Number(a.kind==='citizen')-Number(b.kind==='citizen')))
   villageArt(ctx,e.id,(e.position.x-projection.x)*32+16,(projection.y-e.position.y+1)*32,progress,feast,w.clock,market?.stone,field?.scores);
  for(const e of projection.entities)if(e.kind==='player'){
   const q=e.id===actor?e.position:peerPosition??e.position;
   character(ctx,(q.x-projection.x)*32+16,(projection.y-q.y)*32+4,e.id===actor,e.id===actor?localPose:otherPose);
  }
 }else{
  const v=terrainView(w,actor);
  const iso=(q:Position):[number,number]=>[400+(q.x-p.x-q.z+p.z)*19,270+(q.x-p.x+q.z-p.z)*10-(q.y-p.y)*20];
  for(const b of v.blocks.sort((a,b)=>a.x+a.z-b.x-b.z||a.y-b.y)){
   const [x,y]=iso(b);
   ctx.fillStyle=b.material==='dirt'?'#784d39':'#344a5b';
   ctx.beginPath();ctx.moveTo(x-19,y);ctx.lineTo(x-19,y+20);ctx.lineTo(x,y+30);ctx.lineTo(x+19,y+20);ctx.lineTo(x+19,y);ctx.fill();
   ctx.fillStyle=b.material==='dirt'?'#8eac60':'#7797ab';
   ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x+19,y);ctx.lineTo(x,y+10);ctx.lineTo(x-19,y);ctx.closePath();ctx.fill();
   ctx.strokeStyle='#34544355';ctx.stroke();
   picks.push({x,y,position:{x:b.x,y:b.y,z:b.z}});
  }
  if(Math.abs(dx)<=8&&Math.abs(dz)<=8){const [x,y]=iso(target);marker(ctx,x,y+20,stage,w.clock);}
  for(const e of v.entities.filter(e=>e.kind!=='player').sort((a,b)=>Number(a.kind==='citizen')-Number(b.kind==='citizen'))){
   if(Math.abs(e.position.x-p.x)>8||Math.abs(e.position.z-p.z)>8)continue;
   const [x,y]=iso(e.position);
   ctx.save();ctx.translate(x,y+20);ctx.scale(.72,.72);villageArt(ctx,e.id,0,0,progress,feast,w.clock,market?.stone,field?.scores);ctx.restore();
  }
  for(const e of v.entities)if(e.kind==='player'){const [x,y]=iso(e.id===actor?e.position:peerPosition??e.position);character(ctx,x,y-8,e.id===actor,e.id===actor?localPose:otherPose);}
 }
}
walkingControls((dx,dz)=>command({type:'move',dx,dz}));
adventureInput((dx,dz)=>command({type:'move',dx,dz}));
let material:'dirt'|'stone'='dirt';
element('#mode',HTMLElement).onclick=()=>{
 if(mode==='mine'){mode='build';material='dirt';}
 else if(material==='dirt'&&currentWorld()?.players[actor].stone)material='stone';
 else mode='mine';
 element('#mode',HTMLElement).textContent=mode==='mine'?'Mine':material==='dirt'?'Build earth':'Build stone';
};
toggle.onclick=()=>{view=walking||view==='valley'?'classic':'valley';walking=false;cameraControls();};
element('#save',HTMLElement).onclick=()=>save();
canvas.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)<5)return;
 drag.moved=true;
 yaw=drag.yaw-dx*4/canvas.clientWidth;
 pitch=Math.max(-1.25,Math.min(1.45,drag.pitch-dy*2/canvas.clientHeight));
 dirty=true;
});
canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=undefined;});
canvas.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const tap=!drag.moved;
 drag=undefined;
 if(!tap||!walking)return;
 const b=canvas.getBoundingClientRect();
 const hit=eyes?.pick((e.clientX-b.left)*800/b.width,(e.clientY-b.top)*544/b.height);
 if(hit)command(mode==='mine'?{type:mode,position:hit.position}:{type:mode,position:hit.adjacent,material});
});
canvas.addEventListener('pointerdown',e=>{
 if(walking){
  if(!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
  return;
 }
 const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*800/b.width,y=(e.clientY-b.top)*544/b.height;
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
canvas.addEventListener('contextlost',()=>{lost=true;profile?.loss();say('Restoring picture…');});
canvas.addEventListener('contextrestored',()=>{
 lost=false;eyes=undefined;walking=false;cameraControls();
 say('Picture restored');
});
function frame(now:number){
 profile?.frame(now);
 // Frame timestamps may predate module initialization or a resume event.
 const elapsed=last===undefined||now<last?0:now-last;
 const n=shared?0:runtime.advance(elapsed);
 last=now;
 if(!shared&&runtime.tick-lastSave>=600&&!saving)void save();
 if(!lost&&(n||dirty||travel||animating)){
  const start=profile?performance.now():0;
  try{draw();dirty=false;profile?.draw(walking?'walking':view,start);}
  catch(error){
   profile?.error();
   if(walking){walking=false;cameraControls();say('3D interrupted. Returned to the previous view.');}
   else{say('Drawing interrupted. '+message(error));dirty=false;}
  }
 }
 requestAnimationFrame(frame);
}
if(!shared)document.addEventListener('visibilitychange',()=>{
 if(document.hidden){runtime.suspend();void save();}
 else{last=undefined;if(!failed)runtime.start();}
});
requestAnimationFrame(frame);
