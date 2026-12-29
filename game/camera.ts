export type View='classic'|'valley';
export type LookAxis='x'|'y';
export type LookInversion=Readonly<Record<LookAxis,boolean>>;
const LOOK_KEY='jozef-look-inversion-v1';
export function lookAngles(yaw:number,pitch:number,dx:number,dy:number,width:number,height:number,inverted:LookInversion){
 return {yaw:yaw+dx*(inverted.x?-1:1)*4/Math.max(1,width),pitch:Math.max(-1.25,Math.min(1.45,pitch+dy*(inverted.y?-1:1)*2/Math.max(1,height)))};
}
function readInversion():LookInversion{
 try{const raw:unknown=JSON.parse(localStorage.getItem(LOOK_KEY)??'null');
  if(raw&&typeof raw==='object'&&'x' in raw&&'y' in raw&&typeof raw.x==='boolean'&&typeof raw.y==='boolean')return {x:raw.x,y:raw.y};
 }catch{/* Preferences must not block gameplay or touch historical world storage. */}
 return {x:false,y:false};
}
export function createCamera(canvas:HTMLCanvasElement,invalidate:()=>void,logicalSize=()=>({width:canvas.width,height:canvas.height})){
 let yaw=0,pitch=.1,inverted=readInversion();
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
  ({yaw,pitch}=lookAngles(drag.yaw,drag.pitch,dx,dy,canvas.clientWidth,canvas.clientHeight,inverted));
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
 return {begin,finish,cancel,point,get yaw(){return yaw;},get pitch(){return pitch;},
  inverted:(axis:LookAxis)=>inverted[axis],
  setInversion(axis:LookAxis,value:boolean){cancel();inverted={...inverted,[axis]:value};try{localStorage.setItem(LOOK_KEY,JSON.stringify(inverted));}catch{/* Session setting remains usable. */}}
 };
}
