import {landscape,character} from './art.js';
import {Runtime} from '../packages/runtime/index.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {classicView,terrainView} from '../packages/presentation/projection.js';
import {loadLocal} from '../packages/persistence/local.js';
import {openWorldDB,checkpoint,readCheckpoint} from '../packages/persistence/indexed.js';
import type {PhysicalWorld} from '../packages/world-kernel/contracts.js';
function element<T extends Element>(selector:string,kind:{new():T}):T{const e=document.querySelector(selector);if(!(e instanceof kind))throw Error('Missing element '+selector);return e;}
function message(e:unknown):string{return e instanceof Error?e.message:String(e);}
const key='jozef-reborn-world-v2',actor='p1',canvas=element('#world',HTMLCanvasElement),status=element('#status',HTMLElement);
const context=canvas.getContext('2d');if(!context)throw Error('Canvas unavailable');const ctx:CanvasRenderingContext2D=context;
let db:IDBDatabase,saveQueue=Promise.resolve(),runtime:Runtime,mode:'mine'|'build'='mine',view:'classic'|'valley'='classic',projection:ReturnType<typeof classicView>|undefined,last=performance.now(),dirty=true;
function say(s:string){status.textContent=s;}
try{db=await openWorldDB();const stored=await readCheckpoint(db,key);runtime=new Runtime(stored??loadLocal(localStorage,key)??createPhysicalWorld(17));if(!stored)await checkpoint(db,key,runtime);runtime.start();}catch(e){say('Cannot load world: '+message(e)+' — saved data was not reset.');throw e;}
function save(){const raw=runtime.save();say('Saving…');saveQueue=saveQueue.catch(()=>{}).then(()=>checkpoint(db,key,{save:()=>raw})).then(()=>say('World saved'),e=>say('Save failed: '+message(e)));return saveQueue;}
function command(c:Record<string,unknown>){try{runtime.dispatch({...c,id:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),actor,revision:runtime.snapshot().revision});dirty=true;save();}catch(e){say(message(e));}}
function draw(){const w=runtime.snapshot();if(!('entities' in w))throw Error('Physical world required');const p=w.entities[actor].position;element('#inventory',HTMLElement).textContent='Earth '+w.players[actor].dirt+' · Stone '+w.players[actor].stone;landscape(ctx);if(view==='classic'){projection=classicView(w,actor);const t=32;for(let r=0;r<17;r++)for(let c=0;c<25;c++){const m=projection.tiles[r]?.[c];if(!m)continue;ctx.fillStyle=m==='dirt'?'#8b6949':'#64747a';ctx.fillRect(c*t,r*t,t,t);ctx.strokeStyle='#142d3533';ctx.strokeRect(c*t,r*t,t,t);}for(const e of projection.entities){character(ctx,(e.position.x-projection.x)*t+16,(projection.y-e.position.y)*t+4,e.id===actor);}}else{const v=terrainView(w,actor);const iso=(x:number,y:number,z:number):[number,number]=>[400+(x-p.x-z+p.z)*19,270+(x-p.x+z-p.z)*10-(y-p.y)*20];for(const b of v.blocks.sort((a,b)=>a.x+a.z-b.x-b.z||a.y-b.y)){const [x,y]=iso(b.x,b.y,b.z);ctx.fillStyle=b.material==='dirt'?'#8b9b61':'#64747a';ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x+19,y);ctx.lineTo(x,y+10);ctx.lineTo(x-19,y);ctx.closePath();ctx.fill();}for(const e of v.entities){const [x,y]=iso(e.position.x,e.position.y,e.position.z);character(ctx,x,y-20,e.id===actor);}}}
for(const b of document.querySelectorAll<HTMLElement>('[data-move]'))b.addEventListener('click',()=>{const [dx,dz]=(b.dataset['move']??'').split(',').map(Number);command({type:'move',dx,dz});});
element('#mode',HTMLElement).onclick=()=>{mode=mode==='mine'?'build':'mine';element('#mode',HTMLElement).textContent=mode==='mine'?'Mine':'Build';};
element('#view',HTMLElement).onclick=()=>{view=view==='classic'?'valley':'classic';element('#view',HTMLElement).textContent=view==='classic'?'Valley view':'Classic 2D';dirty=true;};
element('#save',HTMLElement).onclick=save;
canvas.addEventListener('pointerdown',e=>{if(view!=='classic'||!projection)return;const b=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*25/b.width),y=Math.floor((e.clientY-b.top)*17/b.height);if(x<0||x>=25||y<0||y>=17)return;command({type:mode,position:{x:projection.x+x,y:projection.y-y,z:projection.z},...(mode==='build'?{material:'dirt'}:{})});});
function frame(now:number){const n=runtime.advance(now-last);last=now;if(n||dirty){draw();dirty=false;}requestAnimationFrame(frame);}document.addEventListener('visibilitychange',()=>{if(document.hidden){runtime.suspend();save();}else{last=performance.now();runtime.start();}});requestAnimationFrame(frame);
