import {radialIntent,repeatInterval,MOVE_INTERVAL} from './steering.js';
import {joystickTravel} from './adventure-profile.js';

// Single presentation input owner and repeat scheduler. World authority remains in the command gateway.
export function adventureInput(move:(dx:number,dz:number,continuous?:boolean)=>void,stick:(x:number,y:number,duration:number,strength?:number)=>void,resetStick:()=>void,immersive:()=>boolean=()=>false,continuous:()=>boolean=()=>false){
 const pad=document.querySelector<HTMLButtonElement>('#joystick');
 if(!pad)throw Error('Missing joystick');
 type Owner={element:HTMLButtonElement;id:number;dx:number;dz:number;strength:number;lastAttempt:number;geometry?:{x:number;y:number;radius:number}};
 let owner:Owner|undefined,timer:number|undefined;
 function stop(){
  const prior=owner;owner=undefined;window.clearTimeout(timer);timer=undefined;resetStick();
  pad!.style.setProperty('--jx','0px');pad!.style.setProperty('--jy','0px');
  if(prior?.element.hasPointerCapture(prior.id))prior.element.releasePointerCapture(prior.id);
 }
 const interval=(current:Owner)=>current.geometry&&continuous()?MOVE_INTERVAL:repeatInterval(current.strength);
 function emitStick(current:Owner){
  if(current.geometry&&continuous())stick(current.dx,current.dz,MOVE_INTERVAL,current.strength);
  else stick(current.dx,current.dz,repeatInterval(current.strength));
 }
 function scheduleStick(current:Owner){
  window.clearTimeout(timer);
  // A stronger deflection can accelerate an existing hold, but never
  // exceed the canonical move cadence. Late callbacks never catch up.
  timer=window.setTimeout(repeat,Math.max(1,Math.ceil(current.lastAttempt+interval(current)-performance.now())));
 }
 function repeat(){
  if(!owner||document.hidden||!owner.element.hasPointerCapture(owner.id)){stop();return;}
  if(owner.element===pad){
   if(!owner.strength){timer=undefined;return;}
   owner.lastAttempt=performance.now();emitStick(owner);
   scheduleStick(owner);
  }else{
   if(owner.dx||owner.dz)move(owner.dx,owner.dz,true);
   timer=window.setTimeout(repeat,MOVE_INTERVAL);
  }
 }
 function begin(element:HTMLButtonElement,e:PointerEvent,dx:number,dz:number){
  if(owner||e.button!==0||document.hidden)return false;
  e.preventDefault();element.setPointerCapture(e.pointerId);
  owner={element,id:e.pointerId,dx,dz,strength:0,lastAttempt:-Infinity};
  if(element===pad&&immersive()){
   const b=pad.getBoundingClientRect(),thumb=pad.querySelector('span')?.getBoundingClientRect();
   if(thumb)owner.geometry={x:b.left+b.width/2,y:b.top+b.height/2,radius:joystickTravel(b.width,b.height,thumb.width,thumb.height)};
  }
  if(element!==pad){
   if(dx||dz)move(dx,dz);
   timer=window.setTimeout(repeat,330);
  }
  return true;
 }
 function sample(e:PointerEvent){
  if(!owner||owner.element!==pad||owner.id!==e.pointerId)return;
  // The stage cancels all held gestures on resize/perspective changes.
  // Measure the adventure pad only on acquisition, before any CSS write;
  // pointermove does not force layout of the updated thumb.
  const geometry=owner.geometry;
  let intent:ReturnType<typeof radialIntent>;
  if(geometry)intent=radialIntent(e.clientX-geometry.x,e.clientY-geometry.y,geometry.radius,geometry.radius*.13);
  else{const b=pad!.getBoundingClientRect();intent=radialIntent(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2);}
  const priorStrength=owner.strength,wasActive=priorStrength>0;
  pad!.style.setProperty('--jx',intent.thumbX+'px');pad!.style.setProperty('--jy',intent.thumbY+'px');
  owner.dx=intent.x;owner.dz=intent.y;owner.strength=intent.strength;
  if(!intent.strength){
   window.clearTimeout(timer);timer=undefined;resetStick();return;
  }
  // Direction and pressure update continuously without submitting extra
  // commands on pointermove. Each scheduled step uses the current camera.
  if(!wasActive){
   owner.lastAttempt=performance.now();emitStick(owner);
   scheduleStick(owner);
  }else if(!(owner.geometry&&continuous())&&repeatInterval(priorStrength)!==repeatInterval(intent.strength))scheduleStick(owner);
 }
 function bindEnd(element:HTMLButtonElement){
  for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
   element.addEventListener(event,e=>{if(owner?.element===element&&owner.id===e.pointerId)stop();});
 }
 pad.addEventListener('pointerdown',e=>{if(begin(pad,e,0,0))sample(e);});
 pad.addEventListener('pointermove',sample);bindEnd(pad);
 for(const b of document.querySelectorAll<HTMLButtonElement>('[data-move]')){
  const [dx=0,dz=0]=(b.dataset['move']??'').split(',').map(Number);
  b.addEventListener('pointerdown',e=>{begin(b,e,dx,dz);});
  b.addEventListener('pointermove',e=>{
   if(owner?.element!==b||owner.id!==e.pointerId)return;
   const box=b.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)stop();
  });
  bindEnd(b);
  b.addEventListener('click',e=>{if(e.detail===0&&!owner&&!document.hidden)move(dx,dz);});
 }
 window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',stop);
 const keys:Record<string,readonly [number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
 window.addEventListener('keydown',e=>{
  if(owner||e.altKey||e.ctrlKey||e.metaKey||document.hidden||e.target instanceof HTMLElement&&e.target.closest('button:not(#hud-menu):not(#inventory),input,textarea,select,[contenteditable]'))return;
  const direction=Object.prototype.hasOwnProperty.call(keys,e.key)?keys[e.key]:undefined;
  if(direction){e.preventDefault();move(direction[0],direction[1],e.repeat);}
 });
 return stop;
}
