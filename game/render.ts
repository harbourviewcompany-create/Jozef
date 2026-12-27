import {RenderingResources} from './render-resources.js';
import {weather,paintWeather} from './weather.js';
import {paintAtmosphere} from './atmosphere.js';
import {landscapeBase,landscapeDetails,character,createArtResources,marker,villageArt} from './art.js';
import {createProjectionCache} from '../packages/presentation/projection.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import type {Pose} from './motion.js';
import type {createHud} from './hud.js';
import type {explorer} from './explore.js';
import {RenderingSurface} from './render-surface.js';
export type Pick={x:number;y:number;position:Position};
type Frame={w:PhysicalWorld;actor:ActorId;reduced:boolean;peerPosition:Position|undefined;localPose:Pose;otherPose:Pose;hud:ReturnType<ReturnType<typeof createHud>>;walking:boolean;eyes:ReturnType<typeof explorer>|undefined;view:'classic'|'valley';yaw:number;pitch:number};
export function createWorldRenderer(resources=new RenderingResources()){
 const background=new RenderingSurface(undefined,resources),terrain=new RenderingSurface(undefined,resources),art=createArtResources(undefined,resources);
 const projections=createProjectionCache();
 let valleyPicks:Pick[]=[];
 function renderWorld(ctx:CanvasRenderingContext2D,frame:Frame){
 const {w,actor,reduced,peerPosition,localPose,otherPose,walking,eyes,view,yaw,pitch}=frame;
 const {target,stage,lit,progress,feast,market,field,dx,dz}=frame.hud;
 const p=w.entities[actor].position;
 const width=ctx.canvas.width,height=ctx.canvas.height;
 const scale=Math.max(width/800,height/544);
 function sceneryTransform(brush:CanvasRenderingContext2D){brush.translate((width-800*scale)/2,(height-544*scale)/2);brush.scale(scale,scale);}
 background.paint(ctx,[lit],brush=>{sceneryTransform(brush);landscapeBase(brush,lit);});
 ctx.save();try{sceneryTransform(ctx);landscapeDetails(ctx,lit,reduced?0:w.clock);art.ridge(ctx,p.x,reduced?0:weather(w.seed,w.clock).wind,reduced?0:w.clock);}finally{ctx.restore();}
 function atmosphere(){ctx.save();try{ctx.scale(width/800,height/544);paintAtmosphere(ctx,w.clock);paintWeather(ctx,w.seed,w.clock,reduced);}finally{ctx.restore();}}
 const picks:Pick[]=[];
 if(walking&&eyes){eyes.render(ctx,w,actor,yaw,pitch,target,peerPosition??otherPose.visual,progress,otherPose,reduced,localPose);atmosphere();return {projection:undefined,picks};}
 if(view==='classic'){
  const {geometry:projection,entities}=projections.classic(w,actor,Math.ceil(width/32),Math.ceil(height/32));
  terrain.paint(ctx,['classic',projections.revision('classic')],brush=>{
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
  }
  });
  if(p.z===target.z)marker(ctx,(target.x-projection.x)*32+16,(projection.y-target.y+1)*32,stage,reduced?0:w.clock);
  for(const e of entities.filter(e=>e.kind!=='player').sort((a,b)=>Number(a.kind==='citizen')-Number(b.kind==='citizen')))
   villageArt(ctx,e.id,(e.position.x-projection.x)*32+16,(projection.y-e.position.y+1)*32,progress,feast,reduced?0:w.clock,market?.stone,field?.scores);
  for(const e of entities)if(e.kind==='player'){
   const q=e.id===actor?localPose.visual:peerPosition??otherPose.visual;
   character(ctx,(q.x-projection.x)*32+16,(projection.y-q.y)*32+4,e.id===actor,e.id===actor?localPose:otherPose);
  }
  atmosphere();
  return {projection,picks};
 }else{
  const v=projections.terrain(w,actor);
  const iso=(q:Position):[number,number]=>[width/2+(q.x-p.x-q.z+p.z)*19,height/2-2+(q.x-p.x+q.z-p.z)*10-(q.y-p.y)*20];
  terrain.paint(ctx,['valley',projections.revision('valley')],brush=>{
  const nextPicks:Pick[]=[];
  for(const b of v.orderedBlocks){
   const [x,y]=iso(b);
   brush.fillStyle=b.material==='dirt'?'#784d39':'#344a5b';
   brush.beginPath();brush.moveTo(x-19,y);brush.lineTo(x-19,y+20);brush.lineTo(x,y+30);brush.lineTo(x+19,y+20);brush.lineTo(x+19,y);brush.fill();
   brush.fillStyle=b.material==='dirt'?'#8eac60':'#7797ab';
   brush.beginPath();brush.moveTo(x,y-10);brush.lineTo(x+19,y);brush.lineTo(x,y+10);brush.lineTo(x-19,y);brush.closePath();brush.fill();
   brush.strokeStyle='#34544355';brush.stroke();
   nextPicks.push({x,y,position:{x:b.x,y:b.y,z:b.z}});
  }
  valleyPicks=nextPicks;
  });
  if(Math.abs(dx)<=8&&Math.abs(dz)<=8){const [x,y]=iso(target);marker(ctx,x,y+20,stage,reduced?0:w.clock);}
  for(const e of v.entities.filter(e=>e.kind!=='player').sort((a,b)=>Number(a.kind==='citizen')-Number(b.kind==='citizen'))){
   if(Math.abs(e.position.x-p.x)>8||Math.abs(e.position.z-p.z)>8)continue;
   const [x,y]=iso(e.position);
   ctx.save();ctx.translate(x,y+20);ctx.scale(.72,.72);villageArt(ctx,e.id,0,0,progress,feast,reduced?0:w.clock,market?.stone,field?.scores);ctx.restore();
  }
  for(const e of v.entities)if(e.kind==='player'){const [x,y]=iso(e.id===actor?localPose.visual:peerPosition??otherPose.visual);character(ctx,x,y-8,e.id===actor,e.id===actor?localPose:otherPose);}
 }
 atmosphere();
 return {projection:undefined,picks:valleyPicks};
 }
 return {render:renderWorld,dispose(){background.dispose();terrain.dispose();art.dispose();projections.dispose();valleyPicks=[];},resourceUsage(){return {background:background.report(),terrain:terrain.report(),art:art.resourceUsage()};}};
}
