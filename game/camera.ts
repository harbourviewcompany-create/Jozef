export type View='classic'|'valley';
export function createCamera(canvas:HTMLCanvasElement,invalidate:()=>void,logicalSize=()=>({width:canvas.width,height:canvas.height})){
 let yaw=0,pitch=.1;
 let drag:{id:number;x:number;y:number;yaw:number;pitch:number;moved:boolean;rotate:boolean}|undefined;
 function cancel(){
  const id=drag?.id;drag=undefined;
  if(id!==undefined&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
 }
 function point(e:PointerEvent){
  const b=canvas.getBoundingClientRect();
  if(b.width<=0||b.height<=0)return;const {width,height}=logicalSize();
  return {x:(e.clientX-b.left)*width/b.width,y:(e.clientY-b.top)*height/b.height};
 }
 function begin(e:PointerEvent,rotate=true){
  if(drag||e.button!==0||document.hidden)return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false,rotate};
 }
 function update(e:PointerEvent){
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  drag.moved=true;
  if(!drag.rotate)return;
  yaw=drag.yaw-dx*4/Math.max(1,canvas.clientWidth);
  pitch=Math.max(-1.25,Math.min(1.45,drag.pitch-dy*2/Math.max(1,canvas.clientHeight)));
  invalidate();
 }
 function finish(e:PointerEvent){
  if(!drag||drag.id!==e.pointerId)return;
  const tap=!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&!document.hidden;cancel();
  return tap?point(e):undefined;
 }
 canvas.addEventListener('pointermove',update);
 for(const name of ['pointercancel','lostpointercapture'] as const)
  canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId)cancel();});
 window.addEventListener('blur',cancel);window.addEventListener('pagehide',cancel);
 document.addEventListener('visibilitychange',cancel);
 window.addEventListener('resize',cancel);
 return {begin,finish,cancel,point,get yaw(){return yaw;},get pitch(){return pitch;}};
}
