// Single presentation input owner and repeat scheduler. World authority remains in the command gateway.
import {steer} from './steering.js';

// heading returns the camera yaw in 3D views and undefined in flat views.
export function adventureInput(move:(dx:number,dz:number,continuous?:boolean)=>void,heading:()=>number|undefined=()=>undefined){
 const pad=document.querySelector<HTMLButtonElement>('#joystick');
 if(!pad)throw Error('Missing joystick');
 type Owner={element:HTMLButtonElement;id:number;dx:number;dz:number;x:number;y:number};
 let owner:Owner|undefined,timer:number|undefined;
 function stop(){
  const prior=owner;owner=undefined;window.clearTimeout(timer);timer=undefined;
  pad!.style.setProperty('--jx','0px');pad!.style.setProperty('--jy','0px');
  if(prior?.element.hasPointerCapture(prior.id))prior.element.releasePointerCapture(prior.id);
 }
 // Re-read the camera so turning it while the stick is held changes course.
 function aim(current:Owner){
  const [dx,dz]=steer(current.x,current.y,heading(),[current.dx,current.dz]);
  const changed=dx!==current.dx||dz!==current.dz;current.dx=dx;current.dz=dz;return changed;
 }
 function repeat(){
  if(!owner||document.hidden||!owner.element.hasPointerCapture(owner.id)){stop();return;}
  if(owner.element===pad)aim(owner);
  if(owner.dx||owner.dz)move(owner.dx,owner.dz,true);
  timer=window.setTimeout(repeat,190);
 }
 function begin(element:HTMLButtonElement,e:PointerEvent,dx:number,dz:number){
  if(owner||e.button!==0||document.hidden)return false;
  e.preventDefault();element.setPointerCapture(e.pointerId);
  owner={element,id:e.pointerId,dx,dz,x:0,y:0};
  if(dx||dz)move(dx,dz);
  timer=window.setTimeout(repeat,330);return true;
 }
 function sample(e:PointerEvent){
  if(!owner||owner.element!==pad||owner.id!==e.pointerId)return;
  const b=pad!.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const length=Math.hypot(x,y),scale=Math.min(1,24/Math.max(1,length));
  pad!.style.setProperty('--jx',x*scale+'px');pad!.style.setProperty('--jy',y*scale+'px');
  owner.x=length<10?0:x;owner.y=length<10?0:y;
  if(aim(owner)&&(owner.dx||owner.dz))move(owner.dx,owner.dz,true);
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
  if(owner||e.altKey||e.ctrlKey||e.metaKey||document.hidden||e.target instanceof HTMLElement&&e.target.closest('button:not(#hud-menu),input,textarea,select,[contenteditable]'))return;
  const direction=Object.prototype.hasOwnProperty.call(keys,e.key)?keys[e.key]:undefined;
  if(direction){e.preventDefault();move(direction[0],direction[1],e.repeat);}
 });
 return stop;
}
