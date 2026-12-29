import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import type {Pose} from './motion.js';
import {voxel,terrainDependencies} from '../packages/world-kernel/index.js';
import {RenderingDependencies} from '../packages/presentation/dependencies.js';
import {camera} from '../packages/presentation/camera.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import {createSpatialSpritePlans} from './spatial-sprites.js';
import {OwnedRayPool} from './ray-pool.js';
import {paintFirstPersonVegetation} from './first-person-vegetation.js';
import {opaqueUnderlayRows} from './opaque-underlay.js';
import type {RasterWorkerClient} from './raster-worker-client.js';
import type {RasterResult} from './raster-job.js';

export function explorer(resources=new RenderingResources(),options:{cachePlans?:boolean;worker?:RasterWorkerClient}={}){
 const sprites=createSpatialSpritePlans(options.cachePlans!==false),rays=new OwnedRayPool(resources);
 const layer=document.createElement('canvas');
 let width=0,height=0,firstOpaqueRow=0;
 layer.width=0;layer.height=0;
 const context=layer.getContext('2d');
 if(!context)throw Error('3D canvas unavailable');
 const brush=context;
 let frame:ImageData|undefined,depths:Float32Array|undefined;
 let rebuilds=0,peakBytes=0,vegetationPixels=0,vegetationTests=0;
 let disposed=false;
 let allocation:RenderingAllocation|undefined;
 const tiers=[200,250,300,400] as const;
 let tier=2,slow=0,fast=0,lastChange=-Infinity,pendingTier:number|undefined;
 let logicalWidth=800,logicalHeight=544;
 function resize(next:number){
  const size=tiers[next];if(size===undefined)return;
  const ratio=logicalWidth/logicalHeight;
  const nextWidth=Math.max(1,Math.round(size*Math.min(1,ratio)));
  const nextHeight=Math.max(1,Math.round(size*Math.min(1,1/ratio)));
  if(next===tier&&frame&&nextWidth===width&&nextHeight===height)return;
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
   layer.width=0;layer.height=0;frame=undefined;depths=undefined;lens=undefined;firstOpaqueRow=0;
   allocation?.release();allocation=undefined;reserved.release();
   graph.invalidate('raster');throw error;
  }
  peakBytes=Math.max(peakBytes,width*height*12+rays.report().bytes);
  graph.invalidate('raster');slow=fast=0;lastChange=performance.now();
 }
 let lens:ReturnType<typeof camera>|undefined;
 let pending:{id:number;revision:number;started:number}|undefined;
 let regionWatch:{directory:object;seed:number;generator:number|undefined;version:number;chunks:readonly number[]}|undefined;
 let regionScans=0;
 function observeRegion(w:PhysicalWorld,p:Position){
  // Voxel authority is immutable; only a changed directory or changed region
  // can alter its tokens. Clamp the sampled bounds at the canonical world edge.
  const minX=Math.max(-100000,Math.floor(p.x-14)),minY=Math.max(-100000,Math.floor(p.y-14)),minZ=Math.max(-100000,Math.floor(p.z-14));
  const maxX=Math.min(100000,Math.ceil(p.x+14)),maxY=Math.min(100000,Math.ceil(p.y+16)),maxZ=Math.min(100000,Math.ceil(p.z+14));
  const directory=w.version===2?w.chunks:w.edits;
  const chunks=[Math.floor(minX/16),Math.floor(minY/16),Math.floor(minZ/16),Math.floor(maxX/16),Math.floor(maxY/16),Math.floor(maxZ/16)];
  if(regionWatch&&regionWatch.directory===directory&&regionWatch.seed===w.seed&&regionWatch.generator===w.generator&&regionWatch.version===w.version&&chunks.every((v,i)=>v===regionWatch?.chunks[i]))return;
  const dependencies=terrainDependencies(w,{x:minX,y:minY,z:minZ},{x:maxX,y:maxY,z:maxZ});
  graph.observe('region',[w.seed,w.generator,w.version,...chunks,...dependencies]);regionScans++;
  regionWatch={directory,seed:w.seed,generator:w.generator,version:w.version,chunks};
 }
 const graph=new RenderingDependencies<'region'|'view'|'raster'>({region:[],view:[],raster:['region','view']});
 function render(ctx:CanvasRenderingContext2D,w:PhysicalWorld,id:ActorId,yaw:number,pitch:number,
                 target:Position,peer:Position|undefined,progress:number,peerPose:Pose,reduced:boolean,localPose:Pose,underlay?:(rows:number)=>void){
  if(disposed)throw Error('First-person renderer disposed');
  const changed=ctx.canvas.width!==logicalWidth||ctx.canvas.height!==logicalHeight;
  logicalWidth=ctx.canvas.width;logicalHeight=ctx.canvas.height;
  const nextTier=pendingTier??tier;pendingTier=undefined;
  if(changed||nextTier!==tier){options.worker?.cancel();pending=undefined;lens=undefined;rays.invalidate();graph.invalidate('raster');}
  resize(nextTier);
  const image=frame,depthBuffer=depths;
  if(!image||!depthBuffer)throw Error('Missing raster buffers');
  const pixels=image.data,allocatedImage:ImageData=image,allocatedDepths:Float32Array=depthBuffer;
  const authoritative=w.entities[id].position;
  const candidate=localPose.visual;
  // Only interpolate level cardinal steps; climbing and obstructed eye paths snap.
  const dx=candidate.x-authoritative.x,dz=candidate.z-authoritative.z;
  const safe=!reduced&&(dx!==0||dz!==0)&&candidate.y===authoritative.y&&Math.abs(dx)+Math.abs(dz)<=1&&(!dx||!dz)&&[0,.25,.5,.75,1].every(t=>{
   const x=Math.floor(authoritative.x+dx*t+.5),z=Math.floor(authoritative.z+dz*t+.5);
   return voxel(w,{x,y:authoritative.y,z})===null&&voxel(w,{x,y:authoritative.y+1,z})===null;
  });
  const p=safe?candidate:authoritative;
  observeRegion(w,p);
  const decorCenter={x:Math.floor(authoritative.x/8)*8,y:authoritative.y,z:Math.floor(authoritative.z/8)*8};
  graph.observe('view',[p.x,p.y,p.z,yaw,pitch,logicalWidth,logicalHeight,width,height,decorCenter.x,decorCenter.y,decorCenter.z]);
  function publish(result?:RasterResult,started=performance.now()){
   graph.execute(['raster'],node=>{
    if(node!=='raster')return;
    lens=undefined;rays.invalidate();
    const next=camera(w,p,yaw,pitch,logicalWidth,logicalHeight,rays.get());
    peakBytes=Math.max(peakBytes,width*height*12+rays.report().bytes);
    if(result){
     // The reference raster keeps RGB under transparent samples. Preserve
     // that contract rather than copying the worker's freshly zeroed RGB.
     for(let k=0;k<pixels.length;k+=4){const a=result.pixels[k+3]!;if(a){pixels[k]=result.pixels[k]!;pixels[k+1]=result.pixels[k+1]!;pixels[k+2]=result.pixels[k+2]!;}pixels[k+3]=a;}
     allocatedDepths.set(result.depths);firstOpaqueRow=result.opaque;
    }
    else firstOpaqueRow=next.rasterize(width,height,pixels,allocatedDepths);
    const vegetationStarted=performance.now();
    const vegetation=paintFirstPersonVegetation(w,p,decorCenter,next.project,width,height,logicalWidth,logicalHeight,pixels,allocatedDepths);
    vegetationPixels=vegetation.painted;vegetationTests=vegetation.tests;
    brush.putImageData(allocatedImage,0,0);
    lens=next;rebuilds++;
    const elapsed=result?result.computeMs+performance.now()-vegetationStarted:performance.now()-started;
    slow=elapsed>24?slow+1:0;fast=elapsed<9?fast+1:0;
   });
  }
  // A worker result is never published for a different camera, region or
  // viewport generation. Retain the previous complete canvas until the
  // job resolves. During active movement or a superseded completion use the
  // existing exact synchronous path so continuous motion cannot starve.
  const worker=options.worker,revision=graph.revision('raster');
  let stale=false;
  if(worker&&pending){
   const state=worker.report();
   if(state.ready){
    const job=pending;pending=undefined;
    if(job.revision===revision&&graph.isDirty('raster')){
     if(!worker.consume(job.id,result=>publish(result,job.started)))stale=true;
    }else{worker.cancel();stale=true;}
   }else if(state.failure||state.pending!==pending.id){pending=undefined;stale=true;}
   else if(localPose.moving){worker.cancel();pending=undefined;stale=true;}
   else return false;
  }
  if(graph.isDirty('raster')){
   if(worker&&!stale&&!localPose.moving){
    const started=performance.now(),id=worker.submit(w,{p,yaw,pitch,width:logicalWidth,height:logicalHeight,columns:width,rows:height});
    if(id!==undefined){pending={id,revision,started};return false;}
   }
   publish();
  }
  if(!lens)throw Error('Missing first-person raster');
  // Only the successfully published nearest-neighbour raster authorizes omission.
  underlay?.(opaqueUnderlayRows(firstOpaqueRow,height,logicalHeight));
  ctx.save();try{ctx.imageSmoothingEnabled=false;ctx.drawImage(layer,0,0,logicalWidth,logicalHeight);}finally{ctx.restore();}
  sprites.render(ctx,lens,w,id,target,peer,progress,peerPose,reduced,width,height,logicalWidth,logicalHeight,depthBuffer);
  ctx.fillStyle='#152f3b88';ctx.fillRect(logicalWidth/2-4,logicalHeight/2-4,8,8);
  ctx.fillStyle='#fff4d9';ctx.fillRect(logicalWidth/2-2,logicalHeight/2-2,4,4);
  // Defer allocation until the next render; retain the displayed image and picking lens.
  if(performance.now()-lastChange>3000){
   if(slow>=3&&tier>0)pendingTier=tier-1;
   else if(fast>=30&&tier<tiers.length-1)pendingTier=tier+1;
  }
  return p;
 }
 function dispose(){
  if(disposed)return;
  disposed=true;options.worker?.cancel();pending=undefined;pendingTier=undefined;lens=undefined;regionWatch=undefined;graph.dispose();sprites.dispose();rays.dispose();
  layer.width=0;layer.height=0;
  frame=undefined;depths=undefined;allocation?.release();allocation=undefined;
 }
 function resourceUsage(){const pixelBytes=frame?.data.byteLength??0,depthBytes=depths?.byteLength??0,canvasPixels=layer.width*layer.height;const rayPool=rays.report();return {disposed,pixelBytes,depthBytes,canvasPixels,bytes:pixelBytes+depthBytes+canvasPixels*4+rayPool.bytes,peakBytes,rebuilds,regionScans,vegetationPixels,vegetationTests,underlayRows:lens?opaqueUnderlayRows(firstOpaqueRow,height,logicalHeight):logicalHeight,rayPool,sprites:sprites.report()};}
 return {render,dispose,resourceUsage,pick:(x:number,y:number)=>lens?.cast(x,y)};
}
