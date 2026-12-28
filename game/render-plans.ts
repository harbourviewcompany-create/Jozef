import {RenderingDependencies} from '../packages/presentation/dependencies.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import {atmosphere,paintAtmosphere} from './atmosphere.js';
import {weather,paintWeather,writeRainSegments,MAX_RAIN_SEGMENTS} from './weather.js';
import {character,marker,villageArt} from './art.js';
import type {ActorId,Entity,Position,Score} from '../packages/world-kernel/contracts.js';
import type {Pose} from './motion.js';

type Layer='lighting'|'weather'|'characters'|'interaction'|'dynamic';
type Source=`${Layer}-source`;
const layers=['lighting','weather','characters','interaction','dynamic'] as const;
const definitions={ 'lighting-source':[],lighting:['lighting-source'],
 'weather-source':[],weather:['weather-source'],
 'characters-source':[],characters:['characters-source'],
 'interaction-source':[],interaction:['interaction-source'],
 'dynamic-source':[],dynamic:['dynamic-source']} as const;

// Command surfaces keep direct vector compositing: allocating another full-screen
// transparent bitmap for each animated layer would increase memory and alpha
// compositing. Only a compact, bounded rain coordinate buffer owns typed storage.
export function createRenderPlans(resources:RenderingResources,cached=true){
 const graph=new RenderingDependencies<Layer|Source>(definitions);
 const counts={lighting:0,weather:0,characters:0,interaction:0,dynamic:0};
 let disposed=false,lastWidth=0,lastHeight=0;
 function prepare(layer:Layer,tokens:readonly unknown[],build:()=>void){
  if(disposed)throw Error('Render plans disposed');
  graph.observe(`${layer}-source`,tokens);
  if(!cached)graph.invalidate(layer);
  if(graph.isDirty(layer))graph.execute([layer],id=>{if(id===layer){build();counts[layer]++;}});
 }
 let glow:CanvasGradient|undefined,nightFill='';
 let rainFill='',rainStroke='',rainCount=0,rainBuffer:Float64Array|undefined,rainLease:RenderingAllocation|undefined;
 let lastWeatherSeed:number|undefined,lastWeatherTick:number|undefined,weatherSample={rain:0,wind:0};
 function sampleWeather(seed:number,tick:number){
  if(disposed)throw Error('Render plans disposed');
  if(seed!==lastWeatherSeed||tick!==lastWeatherTick){weatherSample=weather(seed,tick);lastWeatherSeed=seed;lastWeatherTick=tick;}
  return weatherSample;
 }
 function paintLight(ctx:CanvasRenderingContext2D,tick:number,width:number,height:number){
  if(!cached){prepare('lighting',[tick,width,height,ctx],()=>{});paintAtmosphere(ctx,tick);return;}
  prepare('lighting',[tick,width,height,ctx],()=>{
   const {sun,twilight,night}=atmosphere(tick);
   const next=ctx.createLinearGradient(0,0,0,544);
   next.addColorStop(0,'rgba(255,177,98,'+(twilight*.12)+')');
   next.addColorStop(.65,'rgba(255,218,151,'+(sun*.045)+')');
   next.addColorStop(1,'rgba(255,218,151,0)');
   nightFill='rgba(18,32,67,'+(night*.32)+')';glow=next;
  });
  if(!glow)throw Error('Missing lighting plan');
  ctx.save();try{ctx.fillStyle=nightFill;ctx.fillRect(0,0,800,544);ctx.fillStyle=glow;ctx.fillRect(0,0,800,544);}finally{ctx.restore();}
 }
 function paintRain(ctx:CanvasRenderingContext2D,seed:number,tick:number,reduced:boolean){
  const {rain,wind}=sampleWeather(seed,tick);
  if(!cached){prepare('weather',[seed,tick,reduced],()=>{});paintWeather(ctx,seed,tick,reduced);return;}
  // Admit only when rain needs the buffer. If the shared owner cannot admit
  // 2304 bytes, use the original exact immediate path without lowering quality.
  if(rain>0&&!reduced&&!rainBuffer&&resources.limit-resources.report().bytes>=MAX_RAIN_SEGMENTS*4*8){
   const lease=resources.reserve(MAX_RAIN_SEGMENTS*4*8,'weather segment pool');
   try{rainBuffer=new Float64Array(MAX_RAIN_SEGMENTS*4);rainLease=lease;graph.invalidate('weather');}
   catch(error){lease.release();throw error;}
  }
  prepare('weather',[seed,tick,reduced],()=>{
   rainFill='rgba(78,99,111,'+rain*.12+')';rainStroke='rgba(205,230,237,'+rain*.35+')';
   rainCount=rain>0&&!reduced&&rainBuffer?writeRainSegments(seed,tick,rain,wind,rainBuffer):0;
  });
  if(rain<=0)return;
  if(!reduced&&!rainBuffer){paintWeather(ctx,seed,tick,reduced);return;}
  ctx.save();try{
   ctx.fillStyle=rainFill;ctx.fillRect(0,0,800,544);
   if(!reduced&&rainBuffer){ctx.strokeStyle=rainStroke;ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<rainCount*4;i+=4){ctx.moveTo(rainBuffer[i]!,rainBuffer[i+1]!);ctx.lineTo(rainBuffer[i+2]!,rainBuffer[i+3]!);}ctx.stroke();}
  }finally{ctx.restore();}
 }
 type PlayerDraw={x:number;y:number;active:boolean;pose:Pose};
 type PropDraw={id:string;x:number;y:number;scale:number};
 let playerDraws:PlayerDraw[]=[],citizenDraws:PropDraw[]=[],propDraws:PropDraw[]=[];
 let interaction:{visible:boolean;x:number;y:number;stage:'site'|'kiln'|'lit';tick:number}|undefined;
 // Exact projection tokens ignore unrelated entity/world revisions. Retained
 // plans are bounded by the current world directory and release old generations.
 // Oversized imported directories are drawn immediately, never cached.
 const MAX_SPRITES=32;
 const characterTokens:unknown[]=[],dynamicTokens:unknown[]=[];
 type Scene={entities:readonly Entity[];actor:ActorId;local:Pose;other:Pose;peer:Position|undefined;view:'classic'|'valley';key:readonly unknown[];contains:(e:Entity)=>boolean;project:(q:Position)=>readonly [number,number];progress:number;feast:boolean;tick:number;remaining:number|undefined;scores:Readonly<Record<ActorId,Score>>|undefined};
 function sprites(ctx:CanvasRenderingContext2D,s:Scene){
  // Maintain original layering: non-citizen props, citizens, then players.
  const prop=(e:Entity):PropDraw=>{const [x,y]=s.project(e.position);return {id:e.id,x,y:y+(s.view==='valley'?20:32),scale:s.view==='valley'?.72:1};};
  const player=(e:Entity):PlayerDraw=>{const active=e.id===s.actor,pose=active?s.local:s.other,q=active?s.local.visual:s.peer??s.other.visual,[x,y]=s.project(q);return {x,y:y+(s.view==='valley'?-8:4),active,pose};};
  function paintProp(v:PropDraw){
   if(v.scale===1)villageArt(ctx,v.id,v.x,v.y,s.progress,s.feast,s.tick,s.remaining,s.scores);
   else{ctx.save();try{ctx.translate(v.x,v.y);ctx.scale(v.scale,v.scale);villageArt(ctx,v.id,0,0,s.progress,s.feast,s.tick,s.remaining,s.scores);}finally{ctx.restore();}}
  }
  if(s.entities.length>MAX_SPRITES){for(const e of s.entities)if(e.kind!=='player'&&e.kind!=='citizen'&&s.contains(e))paintProp(prop(e));for(const e of s.entities)if(e.kind==='citizen'&&s.contains(e))paintProp(prop(e));for(const e of s.entities)if(e.kind==='player'){const v=player(e);character(ctx,v.x,v.y,v.active,v.pose);}return;}
  characterTokens.length=0;dynamicTokens.length=0;
  characterTokens.push(s.view,s.actor,...s.key);dynamicTokens.push(s.view,...s.key);
  for(const e of s.entities){
   if(e.kind==='player'){
    const pose=e.id===s.actor?s.local:s.other,q=e.id===s.actor?s.local.visual:s.peer??s.other.visual;
    characterTokens.push(e.id,e.kind,q.x,q.y,q.z,pose.facing,pose.swing,pose.action);
   }else if(s.contains(e)){
    const tokens=e.kind==='citizen'?characterTokens:dynamicTokens;
    tokens.push(e.id,e.kind,e.position.x,e.position.y,e.position.z);
    // Only the time-dependent building artwork needs progress/clock/scores;
    // geometry stays on the same command, so values are read at composition.
   }
  }
  prepare('characters',characterTokens,()=>{
   playerDraws=[];citizenDraws=[];
   for(const e of s.entities){if(e.kind==='player')playerDraws.push(player(e));else if(e.kind==='citizen'&&s.contains(e))citizenDraws.push(prop(e));}
  });
  prepare('dynamic',dynamicTokens,()=>{propDraws=[];for(const e of s.entities)if(e.kind!=='player'&&e.kind!=='citizen'&&s.contains(e))propDraws.push(prop(e));});
  for(const v of propDraws)paintProp(v);
  for(const v of citizenDraws)paintProp(v);
  for(const v of playerDraws)character(ctx,v.x,v.y,v.active,v.pose);
 }
 function paintInteraction(ctx:CanvasRenderingContext2D,visible:boolean,x:number,y:number,stage:'site'|'kiln'|'lit',tick:number){
  // Site and kiln do not animate; time invalidates only the lit beacon.
  const time=stage==='lit'?tick:0;
  prepare('interaction',[visible,x,y,stage,time],()=>{interaction={visible,x,y,stage,tick:time};});
  if(interaction?.visible)marker(ctx,interaction.x,interaction.y,interaction.stage,interaction.tick);
 }
 function viewport(width:number,height:number){
  if(disposed)throw Error('Render plans disposed');
  if(width===lastWidth&&height===lastHeight)return;
  lastWidth=width;lastHeight=height;
  // Optional scratch never prevents more important viewport reconstruction.
  if(rainLease){rainLease.release();rainLease=undefined;rainBuffer=undefined;graph.invalidate('weather');}
 }
 function report(){return {disposed,bytes:rainLease?.bytes??0,layers:Object.fromEntries(layers.map(id=>[id,{rebuilds:counts[id],revision:disposed?0:graph.revision(id)}]))};}
 function dispose(){if(disposed)return;disposed=true;graph.dispose();glow=undefined;rainBuffer=undefined;rainLease?.release();rainLease=undefined;playerDraws=[];citizenDraws=[];propDraws=[];interaction=undefined;characterTokens.length=0;dynamicTokens.length=0;}
 return {viewport,sampleWeather,paintLight,paintRain,sprites,paintInteraction,report,dispose};
}
