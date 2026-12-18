import {Runtime} from '../packages/runtime/index.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {classicView,terrainView} from '../packages/presentation/projection.js';
import {loadLocal,saveLocal} from '../packages/persistence/local.js';
const key='jozef-reborn-world-v2',actor='p1',canvas=document.querySelector('#world'),ctx=canvas.getContext('2d'),status=document.querySelector('#status');
let runtime,mode='mine',view='classic',projection,last=performance.now(),dirty=true;
function say(s){status.textContent=s;}
try{runtime=new Runtime(loadLocal(localStorage,key)??createPhysicalWorld(17));runtime.start();}catch(e){say('Cannot load world: '+e.message+' — saved data was not reset.');throw e;}
function save(){try{saveLocal(localStorage,key,runtime);say('World saved');}catch(e){say('Save failed: '+e.message);}}
function command(c){try{runtime.dispatch({...c,id:crypto.randomUUID(),actor,revision:runtime.snapshot().revision});dirty=true;save();}catch(e){say(e.message);}}
function draw(){const w=runtime.snapshot(),p=w.entities[actor].position;document.querySelector('#inventory').textContent='Earth '+w.players[actor].dirt+' · Stone '+w.players[actor].stone;ctx.fillStyle='#416c79';ctx.fillRect(0,0,800,544);if(view==='classic'){projection=classicView(w,actor);const t=32;for(let r=0;r<17;r++)for(let c=0;c<25;c++){const m=projection.tiles[r][c];if(!m)continue;ctx.fillStyle=m==='dirt'?'#8b6949':'#64747a';ctx.fillRect(c*t,r*t,t,t);ctx.strokeStyle='#142d3533';ctx.strokeRect(c*t,r*t,t,t);}for(const e of projection.entities){ctx.fillStyle=e.id===actor?'#efbd76':'#83b9bc';ctx.fillRect((e.position.x-projection.x)*t+8,(projection.y-e.position.y-1)*t+4,16,58);}}else{const v=terrainView(w,actor);const iso=(x,y,z)=>[400+(x-p.x-z+p.z)*19,270+(x-p.x+z-p.z)*10-(y-p.y)*20];for(const b of v.blocks.sort((a,b)=>a.x+a.z-b.x-b.z||a.y-b.y)){const [x,y]=iso(b.x,b.y,b.z);ctx.fillStyle=b.material==='dirt'?'#8b9b61':'#64747a';ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x+19,y);ctx.lineTo(x,y+10);ctx.lineTo(x-19,y);ctx.closePath();ctx.fill();}for(const e of v.entities){const [x,y]=iso(e.position.x,e.position.y,e.position.z);ctx.fillStyle='#efbd76';ctx.fillRect(x-7,y-22,14,24);}}}
for(const b of document.querySelectorAll('[data-move]'))b.addEventListener('click',()=>{const [dx,dz]=b.dataset.move.split(',').map(Number);command({type:'move',dx,dz});});
document.querySelector('#mode').onclick=e=>{mode=mode==='mine'?'build':'mine';e.target.textContent=mode==='mine'?'Mine':'Build';};
document.querySelector('#view').onclick=e=>{view=view==='classic'?'valley':'classic';e.target.textContent=view==='classic'?'Valley view':'Classic 2D';dirty=true;};
document.querySelector('#save').onclick=save;
canvas.addEventListener('pointerdown',e=>{if(view!=='classic'||!projection)return;const b=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*25/b.width),y=Math.floor((e.clientY-b.top)*17/b.height);command({type:mode,position:{x:projection.x+x,y:projection.y-y,z:projection.z},...(mode==='build'?{material:'dirt'}:{})});});
function frame(now){const n=runtime.advance(now-last);last=now;if(n||dirty){draw();dirty=false;}requestAnimationFrame(frame);}document.addEventListener('visibilitychange',()=>{if(document.hidden){runtime.suspend();save();}else{last=performance.now();runtime.start();}});requestAnimationFrame(frame);
