// Presentation-only input: all movement still passes through authoritative commands.
export function adventureInput(move:(dx:number,dz:number)=>void){
 const pad=document.querySelector<HTMLButtonElement>('#joystick');
 if(!pad)throw Error('Missing joystick');
 let pointer:number|undefined,timer:number|undefined,dx=0,dz=0;
 function stop(){
  const id=pointer;pointer=undefined;dx=dz=0;
  window.clearTimeout(timer);timer=undefined;
  pad!.style.setProperty('--jx','0px');pad!.style.setProperty('--jy','0px');
  if(id!==undefined&&pad!.hasPointerCapture(id))pad!.releasePointerCapture(id);
 }
 function repeat(){
  if(pointer===undefined||document.hidden){stop();return;}
  if(dx||dz)move(dx,dz);
  timer=window.setTimeout(repeat,190);
 }
 function sample(e:PointerEvent){
  const b=pad!.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
  const length=Math.hypot(x,y),scale=Math.min(1,24/Math.max(1,length));
  pad!.style.setProperty('--jx',x*scale+'px');pad!.style.setProperty('--jy',y*scale+'px');
  const nx=length<10?0:Math.abs(x)>=Math.abs(y)?Math.sign(x):0;
  const nz=length<10?0:Math.abs(y)>Math.abs(x)?Math.sign(y):0;
  if(nx!==dx||nz!==dz){dx=nx;dz=nz;if(dx||dz)move(dx,dz);}
 }
 pad.addEventListener('pointerdown',e=>{
  if(pointer!==undefined||e.button!==0)return;
  e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);sample(e);
  timer=window.setTimeout(repeat,330);
 });
 pad.addEventListener('pointermove',e=>{if(e.pointerId===pointer)sample(e);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'] as const)
  pad.addEventListener(event,e=>{if(e.pointerId===pointer)stop();});
 window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',stop);
 const keys:Record<string,readonly [number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
 let last=-Infinity;
 window.addEventListener('keydown',e=>{
  if(pointer!==undefined||e.altKey||e.ctrlKey||e.metaKey||document.hidden||e.target instanceof HTMLElement&&e.target.closest('button,input,textarea,select,[contenteditable]'))return;
  const direction=Object.prototype.hasOwnProperty.call(keys,e.key)?keys[e.key]:undefined;if(!direction)return;
  e.preventDefault();const now=performance.now();if(now-last<190)return;
  last=now;move(...direction);
 });
 return stop;
}
