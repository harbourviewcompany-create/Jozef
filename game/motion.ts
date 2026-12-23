import type {Position} from '../packages/world-kernel/contracts.js';

// Draw a step only after the displayed transform actually changes. This layer
// cannot edit the world or move a blocked player.
export function gait(){
 let last:Position|undefined,started=-Infinity,side=1,facing=1;
 let from:Position|undefined;
 let action:'idle'|'walk'|'climb'='idle';
 function sample(position:Position,now:number,reduced:boolean){
  if(last){
   const dx=position.x-last.x,dz=position.z-last.z;
   if(dx!==0)facing=Math.sign(dx);
   if(Math.abs(dx)+Math.abs(dz)===1&&Math.abs(position.y-last.y)<=1){
    action=position.y>last.y?'climb':'walk';
    from=last;started=now;side*=-1;
   }else if(!dx&&!dz&&Math.abs(position.y-last.y)===1){
    action='climb';from=last;started=now;
   }else if(dx||dz||position.y!==last.y){started=-Infinity;from=undefined;action='idle';}
  }
  last=position;
  if(reduced){started=-Infinity;from=undefined;}
  const t=Math.max(0,(now-started)/190);
  const blend=t<1&&from?1-Math.pow(1-t,3):1;
  const visual=from&&blend<1?{x:from.x+(position.x-from.x)*blend,y:from.y+(position.y-from.y)*blend,z:from.z+(position.z-from.z)*blend}:position;
  return {facing,swing:t<1?side*Math.sin(Math.PI*t):0,moving:t<1,visual,action:t<1?action:'idle' as const};
 }
 return {sample};
}
export type Pose=ReturnType<ReturnType<typeof gait>['sample']>;

export function walkingControls(move:(dx:number,dz:number)=>void){
 let timer:number|undefined,owner:{button:HTMLButtonElement;id:number}|undefined;
 function stop(){clearTimeout(timer);timer=undefined;const prior=owner;owner=undefined;if(prior?.button.hasPointerCapture(prior.id))prior.button.releasePointerCapture(prior.id);}
 for(const b of document.querySelectorAll<HTMLButtonElement>('[data-move]')){
  const [dx=0,dz=0]=(b.dataset['move']??'').split(',').map(Number);
  let repeated=false;
  b.addEventListener('pointerdown',event=>{
   if(owner||!event.isPrimary||event.button!==0)return;
   stop();repeated=false;
   b.setPointerCapture(event.pointerId);owner={button:b,id:event.pointerId};
   function repeat(){
    if(document.hidden||owner?.id!==event.pointerId||owner.button!==b||!b.hasPointerCapture(event.pointerId))return;
    repeated=true;move(dx,dz);
    timer=window.setTimeout(repeat,190);
   }
   timer=window.setTimeout(repeat,330);
  });
  b.addEventListener('pointermove',event=>{
   if(!b.hasPointerCapture(event.pointerId))return;
   const box=b.getBoundingClientRect();
   if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom){
    repeated=true;stop();
   }
  });
  b.addEventListener('pointercancel',event=>{if(owner?.id===event.pointerId&&owner.button===b){repeated=true;stop();}});
  b.addEventListener('lostpointercapture',event=>{if(owner?.id===event.pointerId&&owner.button===b)stop();});
  b.addEventListener('click',event=>{
   if(!repeated||event.detail===0)move(dx,dz);
   repeated=false;
  });
 }
 window.addEventListener('blur',stop);
 window.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',stop);
 return stop;
}
