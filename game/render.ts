import {RenderingResources} from './render-resources.js';
import {createRenderPlans} from './render-plans.js';
import {landscapeBase,landscapeDetails,createArtResources} from './art.js';
import {createProjectionCache} from '../packages/presentation/projection.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import type {Pose} from './motion.js';
import type {createHud} from './hud.js';
import type {explorer} from './explore.js';
import {worldVegetationAt,paintVegetation} from './vegetation.js';
import {supportsRootedVegetation} from '../packages/world-kernel/index.js';
import {RenderingSurface} from './render-surface.js';
export type Pick={x:number;y:number;position:Position};
type Frame={w:PhysicalWorld;actor:ActorId;reduced:boolean;peerPosition:Position|undefined;localPose:Pose;otherPose:Pose;hud:ReturnType<ReturnType<typeof createHud>>;walking:boolean;eyes:ReturnType<typeof explorer>|undefined;view:'classic'|'valley';yaw:number;pitch:number;tracked?:string|undefined};
export function createWorldRenderer(resources=new RenderingResources(),options:{cachePlans?:boolean;clipUnderlay?:boolean;partialUnderlay?:'background-clip'|'full-only'|'scenery-clip'}={}){
 // landscapeBase covers every backing pixel; declare that surface opaque so
 // the browser can use opaque composition without repeated alpha blending.
 const background=new RenderingSurface(undefined,resources,{opaque:options.cachePlans!==false}),terrain=new RenderingSurface(undefined,resources),art=createArtResources(undefined,resources);
 const projections=createProjectionCache(),plans=createRenderPlans(resources,options.cachePlans!==false);
 let valleyPicks:Pick[]=[];
 let omittedUnderlayPixels=0;
 function renderWorld(ctx:CanvasRenderingContext2D,frame:Frame){
 const {w,actor,reduced,peerPosition,localPose,otherPose,walking,eyes,view,yaw,pitch,tracked}=frame;
 const {target,stage,lit,progress,feast,market,field,dx,dz}=frame.hud;
 const p=w.entities[actor].position;
 const width=ctx.canvas.width,height=ctx.canvas.height;
 plans.viewport(width,height);
 const scale=Math.max(width/800,height/544);
 function sceneryTransform(brush:CanvasRenderingContext2D){brush.translate((width-800*scale)/2,(height-544*scale)/2);brush.scale(scale,scale);}
 function paintScenery(provenRows:number){
  // The normal gameplay target is source-over at full opacity. Retain the
  // original path for other blend states and for diagnostic comparison.
  const proven=options.clipUnderlay!==false&&ctx.globalAlpha===1&&ctx.globalCompositeOperation==='source-over'&&(ctx.filter===undefined||ctx.filter==='none')?provenRows:height;
  const mode=options.partialUnderlay??'background-clip';
  const rows=proven===0||mode!=='full-only'?proven:height;
  omittedUnderlayPixels=(height-rows)*width;
  if(rows===0)return;
  // Preserve the exact original one-to-one image copy. In partial coverage,
  // clip only one operation; never clip antialiased scenery and switch image
  // sampling paths at the same time. The alternative is diagnostic-only.
  function clip(draw:()=>void){
   ctx.save();try{ctx.beginPath();ctx.rect(0,0,width,rows);ctx.clip();draw();}finally{ctx.restore();}
  }
  function base(){background.paint(ctx,[lit],brush=>{sceneryTransform(brush);landscapeBase(brush,lit);});}
  function details(){ctx.save();try{sceneryTransform(ctx);landscapeDetails(ctx,lit,reduced?0:w.clock);art.ridge(ctx,p.x,reduced?0:plans.sampleWeather(w.seed,w.clock).wind,reduced?0:w.clock);}finally{ctx.restore();}}
  if(rows<height&&mode==='background-clip'){clip(base);details();}
  else if(rows<height&&mode==='scenery-clip'){base();clip(details);}
  else{base();details();}
 }
 function atmosphere(){ctx.save();try{ctx.scale(width/800,height/544);plans.paintLight(ctx,w.clock,width,height);plans.paintRain(ctx,w.seed,w.clock,reduced);}finally{ctx.restore();}}
 const picks:Pick[]=[];
 if(walking&&eyes){const submitted=eyes.render(ctx,w,actor,yaw,pitch,target,peerPosition??otherPose.visual,progress,otherPose,reduced,localPose,paintScenery,tracked);if(submitted)atmosphere();return {projection:undefined,picks,rendered:!!submitted,movementPosition:submitted||undefined};}
 paintScenery(height);
 if(view==='classic'){
  const {geometry:projection,entities}=projections.classic(w,actor,Math.ceil(width/32),Math.ceil(height/32));
  terrain.paint(ctx,['classic',projections.revision('classic'),w.woodland],brush=>{
  for(let r=0;r<projection.height;r++)for(let c=0;c<projection.width;c++){
   const m=projection.tiles[r]?.[c];
   if(!m)continue;
   const x=c*32,y=r*32,variant=Math.floor(Math.abs(Math.sin((projection.x+c)*131+(projection.y-r)*31))*2.99);
   brush.fillStyle=m==='dirt'?['#955c43','#8a513b','#a26947'][variant]??'#955c43':['#435c72','#50697a','#42566a'][variant]??'#435c72';
   brush.fillRect(x,y,32,32);
   brush.fillStyle=m==='dirt'?'#d7956566':'#aed5e166';
   brush.fillRect(x+4+variant*4,y+9,9,4);brush.fillRect(x+16,y+20-variant,5,3);
   if(m==='dirt'&&!projection.tiles[r-1]?.[c]){
    brush.fillStyle='#79954d';brush.fillRect(x,y,32,7);
    brush.fillStyle='#bacc6c';brush.fillRect(x,y,32,3);brush.fillRect(x+6+variant*7,y-4,3,5);
   }
   brush.strokeStyle='#142d352c';brush.strokeRect(x,y,32,32);
   if(m==='dirt'&&!projection.tiles[r-1]?.[c]&&r>0){const plant=worldVegetationAt(w,projection.x+c,projection.z);if(plant&&supportsRootedVegetation(w,projection.x+c,projection.z,projection.y-r))paintVegetation(brush,x+16,y,24,plant);}
  }
  });
  plans.paintInteraction(ctx,p.z===target.z,(target.x-projection.x)*32+16,(projection.y-target.y+1)*32,stage,reduced?0:w.clock);
  plans.sprites(ctx,{entities,actor,local:localPose,other:otherPose,peer:peerPosition,view:'classic',key:[projection.x,projection.y,projection.z],
   contains:()=>true,project:q=>[(q.x-projection.x)*32+16,(projection.y-q.y)*32],progress,feast,tick:reduced?0:w.clock,remaining:market?.stone,scores:field?.scores});
  atmosphere();
  return {projection,picks,rendered:true};
 }else{
  const v=projections.terrain(w,actor);
  const iso=(q:Position):[number,number]=>[width/2+(q.x-p.x-q.z+p.z)*19,height/2-2+(q.x-p.x+q.z-p.z)*10-(q.y-p.y)*20];
  terrain.paint(ctx,['valley',projections.revision('valley'),w.woodland],brush=>{
  const nextPicks:Pick[]=[];
  for(const b of v.orderedBlocks){
   const [x,y]=iso(b);
   brush.fillStyle=b.material==='dirt'?'#784d39':'#344a5b';
   brush.beginPath();brush.moveTo(x-19,y);brush.lineTo(x-19,y+20);brush.lineTo(x,y+30);brush.lineTo(x+19,y+20);brush.lineTo(x+19,y);brush.fill();
   const variation=Math.abs((Math.imul(b.x,73)^Math.imul(b.z,137))%5);
   brush.fillStyle=b.material==='dirt'?['#839c55','#8da85e','#94aa67','#819b58','#8ba25a'][variation]!:'#7797ab';
   brush.beginPath();brush.moveTo(x,y-10);brush.lineTo(x+19,y);brush.lineTo(x,y+10);brush.lineTo(x-19,y);brush.closePath();brush.fill();
   brush.strokeStyle='#34544326';brush.stroke();
   if(b.material==='dirt'){const plant=worldVegetationAt(w,b.x,b.z);if(plant&&supportsRootedVegetation(w,b.x,b.z,b.y))paintVegetation(brush,x,y,17,plant);}
   nextPicks.push({x,y,position:{x:b.x,y:b.y,z:b.z}});
  }
  valleyPicks=nextPicks;
  });
  const [mx,my]=iso(target);
  plans.paintInteraction(ctx,Math.abs(dx)<=8&&Math.abs(dz)<=8,mx,my+20,stage,reduced?0:w.clock);
  plans.sprites(ctx,{entities:v.entities,actor,local:localPose,other:otherPose,peer:peerPosition,view:'valley',key:[width,height,p.x,p.y,p.z],
   contains:e=>Math.abs(e.position.x-p.x)<=8&&Math.abs(e.position.z-p.z)<=8,project:iso,progress,feast,tick:reduced?0:w.clock,remaining:market?.stone,scores:field?.scores});
 }
 atmosphere();
 return {projection:undefined,picks:valleyPicks,rendered:true};
 }
 return {render:renderWorld,get omittedUnderlayPixels(){return omittedUnderlayPixels;},dispose(){background.dispose();terrain.dispose();art.dispose();projections.dispose();plans.dispose();valleyPicks=[];},resourceUsage(){return {omittedUnderlayPixels,background:background.report(),terrain:terrain.report(),art:art.resourceUsage(),plans:plans.report()};}};
}
