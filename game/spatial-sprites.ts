import {createSurvivalProjection} from './survival-projection.js';
// First-person command surfaces: independent depth-projected character, prop
// and interaction plans, combined only when their geometry revisions change.
// Direct vector compositing preserves the original depth order and pixels.
import {RenderingDependencies} from '../packages/presentation/dependencies.js';
import type {camera} from '../packages/presentation/camera.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import type {Pose} from './motion.js';
import {character,marker,villageArt} from './art.js';
type Projector=ReturnType<typeof camera>;
type Kind='character'|'prop'|'interaction';
type Draw={kind:Kind;id:string;order:number;screen:NonNullable<ReturnType<Projector['project']>>};
const MAX_SPRITES=32;
export function createSpatialSpritePlans(cached=true){
 const survivalProjection=createSurvivalProjection();
 const graph=new RenderingDependencies<'characters-input'|'props-input'|'interaction-input'|'characters'|'props'|'interaction'|'composition'>({
  'characters-input':[],'props-input':[],'interaction-input':[],characters:['characters-input'],props:['props-input'],interaction:['interaction-input'],composition:['characters','props','interaction']});
 let disposed=false,characters:Draw[]=[],props:Draw[]=[],interactions:Draw[]=[],ordered:Draw[]=[];
 const characterTokens:unknown[]=[],propTokens:unknown[]=[],interactionTokens:unknown[]=[];
 const rebuilds={characters:0,props:0,interaction:0,composition:0};
 function render(ctx:CanvasRenderingContext2D,lens:Projector,w:PhysicalWorld,actor:ActorId,target:Position,peer:Position|undefined,progress:number,peerPose:Pose,reduced:boolean,width:number,height:number,logicalWidth:number,logicalHeight:number,depths:Float32Array,tracked?:string){
  if(disposed)throw Error('Spatial sprite plans disposed');
  function add(list:Draw[],kind:Kind,id:string,order:number,q:Position){const screen=lens.project(q);if(screen)list.push({kind,id,order,screen});}
  const members=w.generator===2?[...Object.values(w.entities),...survivalProjection(w,actor,tracked)]:Object.values(w.entities),oversized=members.length>MAX_SPRITES;
  const paint=(list:readonly Draw[])=>{for(const {screen,kind,id} of list){
   const {x,y,depth,scale}=screen,i=Math.floor(x*width/logicalWidth),j=Math.floor((y-scale*.6)*height/logicalHeight);
   if(i<0||i>=width||j<0||j>=height||(depths[j*width+i]??0)<depth-.3)continue;
   ctx.save();try{
    ctx.translate(x,y);ctx.scale(scale/24,scale/24);
    if(kind==='interaction')marker(ctx,0,0,w.beacon?.stage??'site',reduced?0:w.clock);
    else if(kind==='character')character(ctx,0,-28,false,peerPose);
    else if(id.startsWith('survival:')){
     const species=id.split(':')[1];
     if(species==='Goat'||species==='Kid'){
      if(species==='Kid')ctx.scale(.62,.62);
      ctx.fillStyle='#d8c49b';ctx.beginPath();ctx.ellipse(0,-13,10,7,0,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.ellipse(9,-19,5,6,-.3,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#4e4033';for(const x of [-7,5])ctx.fillRect(x,-7,3,7);
      ctx.fillRect(7,-28,2,5);ctx.fillRect(11,-28,2,5);ctx.fillRect(12,-17,4,3);
      ctx.beginPath();ctx.moveTo(9,-14);ctx.lineTo(11,-10);ctx.lineTo(13,-14);ctx.fill();
      ctx.fillStyle='#241f19';ctx.fillRect(10,-21,2,2);
     }
     else if(species==='Chicken'){ctx.fillStyle='#dfcca0';ctx.beginPath();ctx.ellipse(0,-7,7,5,0,0,Math.PI*2);ctx.fill();ctx.fillRect(3,-17,6,10);ctx.fillStyle='#b64a2d';ctx.fillRect(4,-19,4,3);ctx.fillStyle='#e9a63e';ctx.fillRect(9,-14,3,2);ctx.fillRect(-3,-3,2,3);ctx.fillRect(3,-3,2,3);ctx.fillStyle='#241f19';ctx.fillRect(7,-16,2,2);}
     else if(species==='RootSprouts'){ctx.fillStyle='#72aa48';for(const x of [-5,1,6]){ctx.beginPath();ctx.ellipse(x,-2,3,4,0,0,Math.PI*2);ctx.fill();}}
     else if(species==='Mushrooms'){for(const [x,h] of [[-7,7],[1,11],[8,6]] as const){ctx.fillStyle='#d6bd8a';ctx.fillRect(x-1,-h,3,h);ctx.fillStyle='#a96344';ctx.beginPath();ctx.ellipse(x,-h,5,3,0,0,Math.PI*2);ctx.fill();}}
     else{ctx.fillStyle='#619443';ctx.beginPath();ctx.ellipse(0,-5,10,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=species==='Berries'?'#e86071':'#e3a055';for(const x of [-5,1,6]){ctx.beginPath();ctx.arc(x,-5,2.5,0,Math.PI*2);ctx.fill();}}
    }else villageArt(ctx,id,0,0,progress,w.settlement?.plan==='feast',reduced?0:w.clock,w.settlement?.market?.stone,w.settlement?.mill?.pitch?.scores);
   }finally{ctx.restore();}
  }};
  const sort=(a:Draw,b:Draw)=>b.screen.depth-a.screen.depth||a.order-b.order;
  if(oversized){
   // Historical oversized directories retain the immediate rendering path;
   // do not retain an unbounded command cache.
   const direct:Draw[]=[];add(direct,'interaction','',0,target);
   for(let i=0;i<members.length;i++){const e=members[i]!;if(e.id===actor)continue;const player=e.kind==='player';add(direct,player?'character':'prop',e.id,i+1,player?peer??e.position:e.position);}
   paint(direct.sort(sort));return;
  }
  characterTokens.length=0;characterTokens.push(lens,actor);propTokens.length=0;propTokens.push(lens,actor);
  interactionTokens.length=0;interactionTokens.push(lens,target.x,target.y,target.z);
  for(let i=0;i<members.length;i++){const e=members[i]!;if(e.id===actor)continue;const player=e.kind==='player',q=player?peer??e.position:e.position;(player?characterTokens:propTokens).push(e.id,i,q.x,q.y,q.z);}
  graph.observe('characters-input',characterTokens);graph.observe('props-input',propTokens);graph.observe('interaction-input',interactionTokens);
  if(!cached){graph.invalidate('characters');graph.invalidate('props');graph.invalidate('interaction');}
  if(graph.isDirty('composition'))graph.execute(['composition'],id=>{
   if(id==='characters'||id==='props'){
    const list=id==='characters'?characters:props;list.length=0;
    for(let i=0;i<members.length;i++){const e=members[i]!;if(e.id===actor)continue;const player=e.kind==='player';if(player!==(id==='characters'))continue;add(list,player?'character':'prop',e.id,i+1,player?peer??e.position:e.position);}
    rebuilds[id]++;
   }else if(id==='interaction'){interactions.length=0;add(interactions,'interaction','',0,target);rebuilds.interaction++;}
   else if(id==='composition'){ordered.length=0;ordered.push(...interactions,...characters,...props);ordered.sort(sort);rebuilds.composition++;}
  });
  paint(ordered);
 }
 return {render,report(){return {rebuilds:{...rebuilds},retained:ordered.length,disposed};},dispose(){if(disposed)return;disposed=true;graph.dispose();characters=[];props=[];interactions=[];ordered=[];characterTokens.length=0;propTokens.length=0;interactionTokens.length=0;}};
}
