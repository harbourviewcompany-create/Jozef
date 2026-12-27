import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import type {Pose} from './motion.js';
import {voxel,terrainDependencies} from '../packages/world-kernel/index.js';
import {RenderingDependencies} from '../packages/presentation/dependencies.js';
import {camera} from '../packages/presentation/camera.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import {createSpatialSpritePlans} from './spatial-sprites.js';

export function explorer(resources=new RenderingResources(),options:{cachePlans?:boolean}={}){
 const sprites=createSpatialSpritePlans(options.cachePlans!==false);
 const layer=document.createElement('canvas');
 let width=0,height=0;
 layer.width=0;layer.height=0;
 const context=layer.getContext('2d');
 if(!context)throw Error('3D canvas unavailable');
 const brush=context;
 let frame:ImageData|undefined,depths:Float32Array|undefined;
 let rebuilds=0,peakBytes=0;
 let disposed=false;
 let allocation:RenderingAllocation|undefined;
 const tiers=[200,250,300,400] as const;
 let tier=2,slow=0,fast=0,lastChange=-Infinity,pendingTier:number|undefined;
 let logicalWidth=800,logicalHeight=544;
 function resize(next:number,force=false){
  const size=tiers[next];if(size===undefined||next===tier&&!force&&frame)return;
  const ratio=logicalWidth/logicalHeight;
  const nextWidth=Math.max(1,Math.round(size*Math.min(1,ratio)));
  const nextHeight=Math.max(1,Math.round(size*Math.min(1,1/ratio)));
  // Both generations coexist while typed buffers are constructed. Admit the
  // full replacement before allocating, retain the old generation on rejection.
  const reserved=resources.reserve(nextWidth*nextHeight*12,'first-person raster');
  try{
   const nextFrame=brush.createImageData(nextWidth,nextHeight);
   const nextDepths=new Float32Array(nextWidth*nextHeight);
   layer.width=0;layer.height=0;layer.width=nextWidth;layer.height=nextHeight;
   allocation?.release();allocation=reserved;
   frame=nextFrame;depths=nextDepths;width=nextWidth;height=nextHeight;tier=next;
  }catch(error){
   layer.width=0;layer.height=0;frame=undefined;depths=undefined;lens=undefined;
   allocation?.release();allocation=undefined;reserved.release();
   graph.invalidate('raster');throw error;
  }
  peakBytes=Math.max(peakBytes,width*height*12);
  graph.invalidate('raster');slow=fast=0;lastChange=performance.now();
 }
 let lens:ReturnType<typeof camera>|undefined;
 const graph=new RenderingDependencies<'region'|'view'|'raster'>({region:[],view:[],raster:['region','view']});
 function render(ctx:CanvasRenderingContext2D,w:PhysicalWorld,id:ActorId,yaw:number,pitch:number,
                 target:Position,peer:Position|undefined,progress:number,peerPose:Pose,reduced:boolean,localPose:Pose){
  if(disposed)throw Error('First-person renderer disposed');
  const changed=ctx.canvas.width!==logicalWidth||ctx.canvas.height!==logicalHeight;
  logicalWidth=ctx.canvas.width;logicalHeight=ctx.canvas.height;
  const nextTier=pendingTier??tier;pendingTier=undefined;
  resize(nextTier,changed);
  const image=frame,depthBuffer=depths;
  if(!image||!depthBuffer)throw Error('Missing raster buffers');
  const pixels=image.data;
  const authoritative=w.entities[id].position;
  const candidate=localPose.visual;
  // Only interpolate level cardinal steps; climbing and obstructed eye paths snap.
  const dx=candidate.x-authoritative.x,dz=candidate.z-authoritative.z;
  const safe=!reduced&&(dx!==0||dz!==0)&&candidate.y===authoritative.y&&Math.abs(dx)+Math.abs(dz)<=1&&(!dx||!dz)&&[0,.25,.5,.75,1].every(t=>{
   const x=Math.floor(authoritative.x+dx*t+.5),z=Math.floor(authoritative.z+dz*t+.5);
   return voxel(w,{x,y:authoritative.y,z})===null&&voxel(w,{x,y:authoritative.y+1,z})===null;
  });
  const p=safe?candidate:authoritative;
  const dependencies=terrainDependencies(w,{x:Math.floor(p.x-14),y:Math.floor(p.y-14),z:Math.floor(p.z-14)},{x:Math.ceil(p.x+14),y:Math.ceil(p.y+16),z:Math.ceil(p.z+14)});
  graph.observe('region',[w.seed,w.generator,w.version,...dependencies]);
  graph.observe('view',[p.x,p.y,p.z,yaw,pitch,logicalWidth,logicalHeight,width,height]);
  graph.execute(['raster'],node=>{
   if(node!=='raster')return;
   const started=performance.now();
   const next=camera(w,p,yaw,pitch,logicalWidth,logicalHeight);
   const hitBuffer={position:{x:0,y:0,z:0},adjacent:{x:0,y:0,z:0},depth:0,shade:0,color:0};
   for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const hit=next.cast((i+.5)*logicalWidth/width,(j+.5)*logicalHeight/height,hitBuffer);
    const index=j*width+i,k=index*4;
    depthBuffer[index]=hit?.depth??Infinity;
    if(!hit){pixels[k+3]=0;continue;}
    const fog=Math.min(.85,(hit.depth/13)**2),light=hit.shade*(1-fog);
    pixels[k]=(hit.color>>16)*light+166*fog;
    pixels[k+1]=((hit.color>>8)&255)*light+192*fog;
    pixels[k+2]=(hit.color&255)*light+175*fog;
    pixels[k+3]=255;
   }
   brush.putImageData(image,0,0);
   lens=next;rebuilds++;
   const elapsed=performance.now()-started;
   slow=elapsed>24?slow+1:0;fast=elapsed<9?fast+1:0;
  });
  if(!lens)throw Error('Missing first-person raster');
  ctx.save();try{ctx.imageSmoothingEnabled=false;ctx.drawImage(layer,0,0,logicalWidth,logicalHeight);}finally{ctx.restore();}
  sprites.render(ctx,lens,w,id,target,peer,progress,peerPose,reduced,width,height,logicalWidth,logicalHeight,depthBuffer);
  ctx.fillStyle='#152f3b88';ctx.fillRect(logicalWidth/2-4,logicalHeight/2-4,8,8);
  ctx.fillStyle='#fff4d9';ctx.fillRect(logicalWidth/2-2,logicalHeight/2-2,4,4);
  // Defer allocation until the next render; retain the displayed image and picking lens.
  if(performance.now()-lastChange>3000){
   if(slow>=3&&tier>0)pendingTier=tier-1;
   else if(fast>=30&&tier<tiers.length-1)pendingTier=tier+1;
  }
 }
 function dispose(){
  if(disposed)return;
  disposed=true;pendingTier=undefined;lens=undefined;graph.dispose();sprites.dispose();
  layer.width=0;layer.height=0;
  frame=undefined;depths=undefined;allocation?.release();allocation=undefined;
 }
 function resourceUsage(){const pixelBytes=frame?.data.byteLength??0,depthBytes=depths?.byteLength??0,canvasPixels=layer.width*layer.height;return {disposed,pixelBytes,depthBytes,canvasPixels,bytes:pixelBytes+depthBytes+canvasPixels*4,peakBytes,rebuilds,sprites:sprites.report()};}
 return {render,dispose,resourceUsage,pick:(x:number,y:number)=>lens?.cast(x,y)};
}
