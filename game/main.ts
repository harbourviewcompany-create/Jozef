import {landmark,shotScores} from '../packages/world-kernel/valley.js';
import {works} from '../packages/world-kernel/content.js';
import {gait,walkingControls} from './motion.js';
import {diagnostics} from './diagnostics.js';
import {sound} from './sound.js';
import {explorer} from './explore.js';
import {marketSite} from '../packages/world-kernel/trade.js';
import {plans,barley,caravan} from '../packages/world-kernel/content.js';
import {join} from './shared.js';
import type {ActorId} from '../packages/world-kernel/contracts.js';
import {landscape,character,ridge,marker,villageArt} from './art.js';
import {Runtime} from '../packages/runtime/index.js';
import {climbTarget,createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {classicView,terrainView} from '../packages/presentation/projection.js';
import {loadLocal} from '../packages/persistence/local.js';
import {openWorldDB,openSession} from '../packages/persistence/indexed.js';
import {site,nearby} from '../packages/world-kernel/founding.js';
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
climbButton.onclick=()=>command({type:'climb'});
const sell=element('#sell',HTMLButtonElement);
sell.onclick=()=>command({type:'trade',offer:'sell'});
const project=element('#project',HTMLButtonElement);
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
 const p=w.entities[actor].position,stock=w.players[actor],target=site(w.seed);
 const ledge=climbTarget(w,actor);
 climbButton.hidden=!ledge;
 if(ledge&&climbButton.textContent!=='Climb '+(ledge.y-p.y)+' ↑')climbButton.textContent='Climb '+(ledge.y-p.y)+' ↑';
 const stage=w.beacon?.stage??'site',lit=stage==='lit';
 const blueprint=plans.get(stage==='site'?'kiln':'light');
 const enough=stock.dirt>=blueprint.cost.dirt&&stock.stone>=blueprint.cost.stone;
 const close=nearby(p,target);
 const dx=target.x-p.x,dz=target.z-p.z;
 const guide=dz?Math.abs(dz)+(dz<0?' north':' south'):Math.abs(dx)>1?Math.abs(dx)+(dx<0?' left':' right'):'Climb to the surface';
 let objective=lit?'First Light · Your beacon shines. You can return from anywhere.':
  !enough?(stage==='site'?'First Light · Mine two brown earth blocks for a kiln.':'Find a blue stone below the earth to kindle the beacon.'):
  !close?'Reach the gold marker · '+guide:'The valley is waiting for its first light.';
 action.hidden=!lit&&(!close||!enough);
 const label=lit?'Return home':blueprint.label;
 if(action.textContent!==label)action.textContent=label;
 action.onclick=()=>command({type:lit?'home':stage==='site'?'found':'light'});
 const village=w.settlement;
 const progress=village?(village.grain===barley.capacity?1:village.progress/barley.ticks):0;
 const feast=village?.plan==='feast';
 const market=village?.market;
 const rate=caravan.barleyPerStone;
 const stall=marketSite(w.seed),atStall=nearby(p,stall);
 sell.hidden=!village||!market||!atStall||stock.stone<1||market.grain<rate||village.grain+rate>barley.capacity;
 if(!lit)project.hidden=true;
 if(feast&&village){
  const button=market?'Buy stone':'Invite Mira';
  if(!market||atStall){
   if(project.textContent!==button)project.textContent=button;
   project.hidden=market?market.stone===0||village.grain<rate:!close;
  }else if(!['Build mill','Open pitch','Shoot'].includes(project.textContent??''))project.hidden=true;
  project.onclick=()=>command({type:'trade',offer:market?'buy':'invite'});
  if(!market)objective='Bread for the valley! '+(close?'Invite a stone trader.':'Return home to invite Mira.');
  else if(!atStall){
   const offset=stall.x-p.x;
   const way=stall.z!==p.z?Math.abs(p.z-stall.z)+(p.z>stall.z?' north':' south'):
    Math.abs(offset)>1?Math.abs(offset)+(offset<0?' west':' east'):'Climb to the surface';
   objective='Meet Mira by the striped cart · '+way;
  }else objective='Mira · '+market.stone+' stone in stock · '+rate+' barley per stone'+
   (village.grain<rate?' · Waiting for harvest':'');
 }else if(lit){
  const next=!village?'cottage':village.plan==='cottage'?'field':'feast';
  const recipe=plans.get(next);
  const cost=recipe.cost;
  const available=stock.dirt>=cost.dirt&&stock.stone>=cost.stone&&(village?.grain??0)>=cost.grain;
  if(project.textContent!==recipe.label)project.textContent=recipe.label;
  project.hidden=feast||!close||!available;
  project.onclick=()=>command({type:'settle',plan:next});
  const need=[cost.dirt?cost.dirt+' earth':'',cost.stone?cost.stone+' stone':'',cost.grain?cost.grain+' barley':''].filter(Boolean).join(' and ');
  objective=!village?'Your beacon shines. Build a home for Rowan with '+need+'.':
   village.plan==='cottage'?'Rowan has arrived. Prepare a field with '+need+'.':
   available?'The first harvest is in. Bake bread at the beacon.':
   'Rowan is tending barley · '+village.grain+'/'+cost.grain+' harvested · '+Math.floor(progress*100)+'% grown';
  if(!close&&available&&!feast)objective+=' Return home to continue.';
 }
 const mill=village?.mill,field=mill?.pitch;
 if(market){
  const millSite=landmark(w.seed,'mill'),goal=landmark(w.seed,'pitch');
  const next=mill?goal:millSite;
  const guideWest=next.z!==p.z?'Return to the beacon, then follow the west road.':
    Math.abs(next.x-p.x)+' steps '+(next.x<p.x?'west':'east');
  if(!atStall){
   const canUse=mill?nearby(p,goal)&&(!!field||mill.flour>=works.pitch.flour):nearby(p,millSite)&&stock.stone>0;
   project.hidden=!canUse;
   if(!mill){
    objective=stock.stone?'Raise the windmill · '+guideWest:'Trade two barley for a stone at Mira’s cart.';
    if(nearby(p,millSite)&&stock.stone){
     objective='Use one stone to teach the valley wind power.';
     project.hidden=false;project.onclick=()=>command({type:'mill'});
     if(project.textContent!=='Build mill')project.textContent='Build mill';
    }
   }else if(!field){
    objective=mill.flour<works.pitch.flour?'Ellis is milling the next harvest · '+mill.flour+'/2 flour for the opening picnic.':
     'Open the football pitch · '+guideWest;
    if(nearby(p,goal)&&mill.flour>=works.pitch.flour){
     objective='Share two sacks of flour at the opening picnic.';
     project.hidden=false;project.onclick=()=>command({type:'pitch'});
     if(project.textContent!=='Open pitch')project.textContent='Open pitch';
    }
   }else if(nearby(p,goal)){
    const score=field.scores[actor];
    const last=score.last;
    const playing=last!==undefined&&w.clock-last<20;
    const outcome=last===undefined?'Shoot down the middle when the keeper moves aside.':
      playing&&w.clock-last<12?'In flight…':shotScores(last)?'Goal!':'Saved!';
    objective=outcome+' · '+score.goals+'/'+score.attempts+' · Best streak '+score.best;
    project.hidden=false;project.disabled=playing;project.onclick=()=>command({type:'kick'});
    if(project.textContent!=='Shoot')project.textContent='Shoot';
   }else objective='Valley football · '+guideWest;
  }else if(stock.stone&&!mill)objective+=' · Walk west to build a mill.';
 }
 if(!field||!nearby(p,landmark(w.seed,'pitch')))project.disabled=false;
 if(quest.textContent!==objective)quest.textContent=objective;
 const resources='Earth '+stock.dirt+' · Stone '+stock.stone+(village?' · Barley '+village.grain:'')+(mill?' · Flour '+mill.flour:'');
 const inventory=element('#inventory',HTMLElement);
 if(inventory.textContent!==resources)inventory.textContent=resources;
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
