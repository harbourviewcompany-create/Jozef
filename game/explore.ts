import type {Pose} from './motion.js';
import {voxel} from '../packages/world-kernel/index.js';
import {CHUNK_SIZE} from '../packages/world-kernel/spatial.js';
import {camera} from '../packages/presentation/camera.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import {character,marker,villageArt} from './art.js';

export function explorer(){
 const layer=document.createElement('canvas');
 let width=layer.width=300,height=layer.height=204;
 const context=layer.getContext('2d');
 if(!context)throw Error('3D canvas unavailable');
 const brush=context;
 let frame=brush.createImageData(width,height),pixels=frame.data;
 let depths=new Float32Array(width*height);
 const tiers=[200,250,300,400] as const;
 let tier=2,slow=0,fast=0,lastChange=-Infinity,pendingTier:number|undefined;
 let logicalWidth=800,logicalHeight=544;
 function resize(next:number,force=false){
  const size=tiers[next];if(size===undefined||next===tier&&!force)return;
  tier=next;const ratio=logicalWidth/logicalHeight;
  width=layer.width=Math.max(1,Math.round(size*Math.min(1,ratio)));
  height=layer.height=Math.max(1,Math.round(size*Math.min(1,1/ratio)));
  frame=brush.createImageData(width,height);pixels=frame.data;depths=new Float32Array(width*height);
  key='';slow=fast=0;lastChange=performance.now();
 }
 let key='',lens:ReturnType<typeof camera>|undefined;
 // Compare canonical geometry, not command revisions or settlement clocks.
 let geometry:object|undefined;
 let geometryKey='',regionKey='';
 function render(ctx:CanvasRenderingContext2D,w:PhysicalWorld,id:ActorId,yaw:number,pitch:number,
                 target:Position,peer:Position|undefined,progress:number,peerPose:Pose,reduced:boolean,localPose:Pose){
  if(ctx.canvas.width!==logicalWidth||ctx.canvas.height!==logicalHeight){logicalWidth=ctx.canvas.width;logicalHeight=ctx.canvas.height;resize(tier,true);}
  if(pendingTier!==undefined){const next=pendingTier;pendingTier=undefined;resize(next);}
  const authoritative=w.entities[id].position;
  const candidate=localPose.visual;
  // Only interpolate level cardinal steps; climbing and obstructed eye paths snap.
  const dx=candidate.x-authoritative.x,dz=candidate.z-authoritative.z;
  const safe=!reduced&&(dx!==0||dz!==0)&&candidate.y===authoritative.y&&Math.abs(dx)+Math.abs(dz)<=1&&(!dx||!dz)&&[0,.25,.5,.75,1].every(t=>{
   const x=Math.floor(authoritative.x+dx*t+.5),z=Math.floor(authoritative.z+dz*t+.5);
   return voxel(w,{x,y:authoritative.y,z})===null&&voxel(w,{x,y:authoritative.y+1,z})===null;
  });
  const p=safe?candidate:authoritative;
  const edits=w.version===2?w.chunks:w.edits;
  // Conservative bounds include the 12-unit ray range, eye offset and grass neighbor.
  const bounds=[Math.floor((p.x-14)/CHUNK_SIZE),Math.floor((p.x+14)/CHUNK_SIZE),
   Math.floor((p.y-14)/CHUNK_SIZE),Math.floor((p.y+16)/CHUNK_SIZE),
   Math.floor((p.z-14)/CHUNK_SIZE),Math.floor((p.z+14)/CHUNK_SIZE)] as const;
  const region=bounds.join(',');
  if(geometry!==edits||regionKey!==region){
   geometry=edits;regionKey=region;
   if(w.version===2){
    const visible=[];
    for(let x=bounds[0];x<=bounds[1];x++)for(let y=bounds[2];y<=bounds[3];y++)for(let z=bounds[4];z<=bounds[5];z++){
     const k=[x,y,z].join(','),chunk=w.chunks[k];
     if(chunk)visible.push([k,chunk]);
    }
    geometryKey=JSON.stringify(visible);
   }else geometryKey=JSON.stringify(Object.entries(w.edits).sort(([a],[b])=>a<b?-1:a>b?1:0));
  }
  const signature=[w.seed,w.generator??1,w.version,geometryKey,p.x,p.y,p.z,yaw,pitch].join('/');
  if(!lens||signature!==key){
   const started=performance.now();
   const next=camera(w,p,yaw,pitch,logicalWidth,logicalHeight);
   const hitBuffer={position:{x:0,y:0,z:0},adjacent:{x:0,y:0,z:0},depth:0,shade:0,color:0};
   for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const hit=next.cast((i+.5)*logicalWidth/width,(j+.5)*logicalHeight/height,hitBuffer);
    const index=j*width+i,k=index*4;
    depths[index]=hit?.depth??Infinity;
    if(!hit){pixels[k+3]=0;continue;}
    const fog=Math.min(.85,(hit.depth/13)**2),light=hit.shade*(1-fog);
    pixels[k]=(hit.color>>16)*light+166*fog;
    pixels[k+1]=((hit.color>>8)&255)*light+192*fog;
    pixels[k+2]=(hit.color&255)*light+175*fog;
    pixels[k+3]=255;
   }
   brush.putImageData(frame,0,0);
   key=signature;lens=next;
   const elapsed=performance.now()-started;
   slow=elapsed>24?slow+1:0;fast=elapsed<9?fast+1:0;
  }
  ctx.save();try{ctx.imageSmoothingEnabled=false;ctx.drawImage(layer,0,0,logicalWidth,logicalHeight);}finally{ctx.restore();}
  const sprites=[{q:target,paint:()=>marker(ctx,0,0,w.beacon?.stage??'site',(reduced?0:w.clock))}];
  for(const e of Object.values(w.entities)){
   if(e.id===id)continue;
   const player=e.kind==='player';
   sprites.push({q:player?peer??e.position:e.position,paint:()=>player?character(ctx,0,-28,false,peerPose):
    villageArt(ctx,e.id,0,0,progress,w.settlement?.plan==='feast',reduced?0:w.clock,w.settlement?.market?.stone,w.settlement?.mill?.pitch?.scores)});
  }
  const active=lens;
  const ordered=sprites.map(item=>({...item,screen:active.project(item.q)}));
  ordered.sort((a,b)=>(b.screen?.depth??0)-(a.screen?.depth??0));
  for(const {screen,paint} of ordered){
   if(!screen)continue;
   const {x,y,depth,scale}=screen;
   const i=Math.floor(x*width/logicalWidth),j=Math.floor((y-scale*.6)*height/logicalHeight);
   if(i<0||i>=width||j<0||j>=height||(depths[j*width+i]??0)<depth-.3)continue;
   ctx.save();try{ctx.translate(x,y);ctx.scale(scale/24,scale/24);paint();}finally{ctx.restore();}
  }
  ctx.fillStyle='#152f3b88';ctx.fillRect(logicalWidth/2-4,logicalHeight/2-4,8,8);
  ctx.fillStyle='#fff4d9';ctx.fillRect(logicalWidth/2-2,logicalHeight/2-2,4,4);
  // Defer allocation until the next render; retain the displayed image and picking lens.
  if(performance.now()-lastChange>3000){
   if(slow>=3&&tier>0)pendingTier=tier-1;
   else if(fast>=30&&tier<tiers.length-1)pendingTier=tier+1;
  }
 }
 function dispose(){pendingTier=undefined;lens=undefined;geometry=undefined;geometryKey='';regionKey='';key='';layer.width=0;layer.height=0;}
 return {render,dispose,pick:(x:number,y:number)=>lens?.cast(x,y)};
}
