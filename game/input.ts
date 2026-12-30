import {keyboardDrive} from './drive-intent.js';
import {joystickTravel} from './adventure-profile.js';
import {radialIntent,repeatInterval,MOVE_INTERVAL} from './steering.js';

// Single presentation input owner and repeat scheduler. World authority remains in the command gateway.
export function adventureInput(move:(dx:number,dz:number,continuous?:boolean,at?:number)=>void,stick:(x:number,y:number,at:number,duration:number)=>void,resetStick:()=>void,analog?:{enabled:()=>boolean;sample:(x:number,y:number)=>void},immersive:()=>boolean=()=>false,allowed:()=>boolean=()=>true){
 const pad=document.querySelector<HTMLButtonElement>('#joystick');
 if(!pad)throw Error('Missing joystick');
 type Owner={element:HTMLButtonElement;id:number;dx:number;dz:number;strength:number;lastAttempt:number;box:DOMRect;captured:boolean;radius?:number};
 let owner:Owner|undefined,timer:number|undefined,lastStickAttempt=-Infinity;
 const keyboard=keyboardDrive();
 function stop(){
  const prior=owner;owner=undefined;window.clearTimeout(timer);timer=undefined;keyboard.clear();resetStick();
  pad!.style.setProperty('--jx','0px');pad!.style.setProperty('--jy','0px');
  if(prior?.captured)try{if(prior.element.hasPointerCapture(prior.id))prior.element.releasePointerCapture(prior.id);}catch{/* The browser may already have retired the pointer. */}
 }
 function scheduleStick(current:Owner){
  window.clearTimeout(timer);
  // A stronger deflection can accelerate an existing hold, but never
  // exceed the canonical move cadence. Late callbacks never catch up.
  timer=window.setTimeout(repeat,Math.max(1,Math.ceil(current.lastAttempt+repeatInterval(current.strength)-performance.now())));
 }
 function repeat(){
  if(!owner||document.hidden||!allowed()){stop();return;}
  const current=owner,now=performance.now();
  if(current.captured&&!current.element.hasPointerCapture(current.id)){stop();return;}
  if(owner.element===pad){
   if(!owner.strength){timer=undefined;return;}
   if(now-current.lastAttempt<MOVE_INTERVAL){timer=window.setTimeout(repeat,Math.max(1,Math.ceil(current.lastAttempt+MOVE_INTERVAL-now)));return;}
   current.lastAttempt=lastStickAttempt=now;stick(current.dx,current.dz,now,repeatInterval(current.strength));
   if(owner===current)scheduleStick(current);
  }else{
   if(owner.dx||owner.dz)move(owner.dx,owner.dz,true,now);
   if(owner===current)timer=window.setTimeout(repeat,MOVE_INTERVAL);
  }
 }
 function begin(element:HTMLButtonElement,e:PointerEvent,dx:number,dz:number){
  if(owner||e.button!==0||document.hidden||!allowed())return false;
  e.preventDefault();
  if(keyboard.active){keyboard.clear();resetStick();}
  // Capture is an enhancement, not a requirement: native WebViews can reject
  // it while the pointer is still live. Window-level terminal events remain authoritative.
  let captured=false;try{element.setPointerCapture(e.pointerId);captured=element.hasPointerCapture(e.pointerId);}catch{/* use window routing */}
  owner={element,id:e.pointerId,dx,dz,strength:0,lastAttempt:-Infinity,box:element.getBoundingClientRect(),captured};
  if(element===pad&&immersive()){const thumb=pad.querySelector('span')?.getBoundingClientRect();if(thumb)owner.radius=joystickTravel(owner.box.width,owner.box.height,thumb.width,thumb.height);}
  if(element!==pad){
   if(dx||dz)move(dx,dz);
   timer=window.setTimeout(repeat,330);
  }
  return true;
 }
 function sample(e:PointerEvent){
  if(!owner||owner.element!==pad||owner.id!==e.pointerId)return;
  if(!allowed()){stop();return;}
  if(e.pointerType==='mouse'&&e.buttons===0){stop();return;}
  const b=owner.box,x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const intent=owner.radius?radialIntent(x,y,owner.radius,owner.radius*.13):radialIntent(x,y),priorStrength=owner.strength,wasActive=priorStrength>0;
  pad!.style.setProperty('--jx',intent.thumbX+'px');pad!.style.setProperty('--jy',intent.thumbY+'px');
  owner.dx=intent.x;owner.dz=intent.y;owner.strength=intent.strength;
  if(analog?.enabled()){
   window.clearTimeout(timer);timer=undefined;
   analog.sample(intent.x*intent.strength,intent.y*intent.strength);return;
  }
  if(!intent.strength){
   window.clearTimeout(timer);timer=undefined;resetStick();return;
  }
  // Direction and pressure update continuously without submitting extra
  // commands on pointermove. Each scheduled step uses the current camera.
  if(!wasActive){
   const current=owner,now=performance.now();
   if(now-lastStickAttempt>=MOVE_INTERVAL){current.lastAttempt=lastStickAttempt=now;stick(current.dx,current.dz,now,repeatInterval(current.strength));}
   else{current.lastAttempt=lastStickAttempt;timer=window.setTimeout(repeat,Math.max(1,Math.ceil(lastStickAttempt+MOVE_INTERVAL-now)));return;}
   if(owner===current)scheduleStick(current);
  }else if(repeatInterval(priorStrength)!==repeatInterval(intent.strength))scheduleStick(owner);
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
  b.addEventListener('pointermove',checkButton);
  bindEnd(b);
  b.addEventListener('click',e=>{if(e.detail===0&&!owner&&!document.hidden&&allowed())move(dx,dz);});
 }
 function checkButton(e:PointerEvent){
  if(!owner||owner.element===pad||owner.id!==e.pointerId)return;
  const box=owner.box;
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)stop();
 }
 // Outside the original control, only the owning pointer can steer or end
 // a hold. Do not steal a simultaneous camera touch or double-sample bubbling.
 window.addEventListener('pointermove',e=>{
  if(!owner||owner.id!==e.pointerId||e.target===owner.element)return;
  if(owner.element===pad)sample(e);else checkButton(e);
 },true);
 for(const event of ['pointerup','pointercancel'] as const)
  window.addEventListener(event,e=>{if(owner?.id===e.pointerId)stop();},true);
 window.addEventListener('pointerout',e=>{
  if(owner?.id===e.pointerId&&!owner.captured&&e.pointerType==='mouse'&&!e.relatedTarget)stop();
 },true);
 window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',stop);
 const keys:Record<string,readonly [number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
 window.addEventListener('keydown',e=>{
  if(owner||e.altKey||e.ctrlKey||e.metaKey||document.hidden||!allowed()||e.target instanceof HTMLElement&&e.target.closest('button:not(#hud-menu):not(#inventory),input,textarea,select,[contenteditable]'))return;
  if(immersive()&&analog?.enabled()&&keyboard.handles(e.code)){
   e.preventDefault();const vector=keyboard.press(e.code,e.repeat);
   analog.sample(vector.x,vector.y);return;
  }
  const direction=Object.prototype.hasOwnProperty.call(keys,e.key)?keys[e.key]:undefined;
  if(direction){e.preventDefault();move(direction[0],direction[1],e.repeat);}
 });
 window.addEventListener('keyup',e=>{
  const vector=keyboard.release(e.code);
  if(vector&&!owner){e.preventDefault();analog?.sample(vector.x,vector.y);}
 });
 return stop;
}
