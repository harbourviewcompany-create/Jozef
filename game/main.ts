import {join} from './shared.js';
import type {ActorId} from '../packages/world-kernel/contracts.js';
import {landscape,character} from './art.js';
import {Runtime} from '../packages/runtime/index.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {classicView,terrainView} from '../packages/presentation/projection.js';
import {loadLocal} from '../packages/persistence/local.js';
import {openWorldDB,openSession} from '../packages/persistence/indexed.js';
import type {PhysicalWorld} from '../packages/world-kernel/contracts.js';
function element<T extends Element>(selector:string,kind:{new():T}):T{const e=document.querySelector(selector);if(!(e instanceof kind))throw Error('Missing element '+selector);return e;}
function message(e:unknown):string{return e instanceof Error?e.message:String(e);}
const shared=location.pathname==='/shared';
let actor:ActorId='p1',remote:PhysicalWorld|undefined,send:Awaited<ReturnType<typeof join>>|undefined;
const key='jozef-reborn-world-v2',canvas=element('#world',HTMLCanvasElement),status=element('#status',HTMLElement);
const context=canvas.getContext('2d');if(!context)throw Error('Canvas unavailable');const ctx:CanvasRenderingContext2D=context;
let session:Awaited<ReturnType<typeof openSession>>,runtime:Runtime,mode:'mine'|'build'='mine',view:'classic'|'valley'='classic',projection:ReturnType<typeof classicView>|undefined,last=performance.now(),dirty=true;
function say(s:string){status.textContent=s;}
if(shared){
 element('#save',HTMLElement).hidden=true;
 element('main p',HTMLElement).textContent='Shared valley · Progress saves automatically';
 say('Connecting…');
 try{
  send=await join((id,state)=>{
   actor=id;remote=state;dirty=true;
   canvas.dataset['revision']=String(state.revision);
  },say);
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
function draw(){
 const w=currentWorld();
 if(!w)return;
 const p=w.entities[actor].position;element('#inventory',HTMLElement).textContent='Earth '+w.players[actor].dirt+' · Stone '+w.players[actor].stone;landscape(ctx);if(view==='classic'){projection=classicView(w,actor);const t=32;for(let r=0;r<17;r++)for(let c=0;c<25;c++){const m=projection.tiles[r]?.[c];if(!m)continue;ctx.fillStyle=m==='dirt'?'#8b6949':'#64747a';ctx.fillRect(c*t,r*t,t,t);ctx.strokeStyle='#142d3533';ctx.strokeRect(c*t,r*t,t,t);}for(const e of projection.entities){character(ctx,(e.position.x-projection.x)*t+16,(projection.y-e.position.y)*t+4,e.id===actor);}}else{const v=terrainView(w,actor);const iso=(x:number,y:number,z:number):[number,number]=>[400+(x-p.x-z+p.z)*19,270+(x-p.x+z-p.z)*10-(y-p.y)*20];for(const b of v.blocks.sort((a,b)=>a.x+a.z-b.x-b.z||a.y-b.y)){const [x,y]=iso(b.x,b.y,b.z);ctx.fillStyle=b.material==='dirt'?'#8b9b61':'#64747a';ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x+19,y);ctx.lineTo(x,y+10);ctx.lineTo(x-19,y);ctx.closePath();ctx.fill();}for(const e of v.entities){const [x,y]=iso(e.position.x,e.position.y,e.position.z);character(ctx,x,y-20,e.id===actor);}}}
for(const b of document.querySelectorAll<HTMLElement>('[data-move]'))b.addEventListener('click',()=>{const [dx,dz]=(b.dataset['move']??'').split(',').map(Number);command({type:'move',dx,dz});});
element('#mode',HTMLElement).onclick=()=>{mode=mode==='mine'?'build':'mine';element('#mode',HTMLElement).textContent=mode==='mine'?'Mine':'Build';};
element('#view',HTMLElement).onclick=()=>{view=view==='classic'?'valley':'classic';element('#view',HTMLElement).textContent=view==='classic'?'Valley view':'Classic 2D';dirty=true;};
element('#save',HTMLElement).onclick=()=>save();
canvas.addEventListener('pointerdown',e=>{if(view!=='classic'||!projection)return;const b=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*25/b.width),y=Math.floor((e.clientY-b.top)*17/b.height);if(x<0||x>=25||y<0||y>=17)return;command({type:mode,position:{x:projection.x+x,y:projection.y-y,z:projection.z},...(mode==='build'?{material:'dirt'}:{})});});
function frame(now:number){
 const n=shared?0:runtime.advance(now-last);
 last=now;
 if(!shared&&runtime.tick-lastSave>=600&&!saving)void save();
 if(n||dirty){draw();dirty=false;}
 requestAnimationFrame(frame);
}
if(!shared)document.addEventListener('visibilitychange',()=>{
 if(document.hidden){runtime.suspend();void save();}
 else{last=performance.now();if(!failed)runtime.start();}
});
requestAnimationFrame(frame);
