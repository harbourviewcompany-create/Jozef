import type {ActorId,PhysicalWorld,Position,SurvivalKind} from '../packages/world-kernel/contracts.js';
import {localSurvival,survivalPosition,kidId,goatBreeding,rootGarden,rootGardenPosition,rootGardenGround,rootGardenReady,chicken} from '../packages/world-kernel/survival.js';
import {plot} from '../packages/world-kernel/settlement.js';
import {generatedElevation} from '../packages/world-kernel/geography.js';
import {supportsRootedVegetation} from '../packages/world-kernel/index.js';
export type SurvivalFigure=Readonly<{id:string;kind:SurvivalKind|'Kid'|'RootSprouts';position:Position}>;
// Keep a small local projection: one mesh per kind plus nearby duplicates,
// never a world-wide animal list or new authority. No terrain or camera edits.
export function createSurvivalProjection(){
 let key:readonly unknown[]|undefined,figures:SurvivalFigure[]=[];
 return (w:PhysicalWorld,actor:ActorId):readonly SurvivalFigure[]=>{
  if(w.generator!==2)return [];
  const p=w.entities[actor].position,ready=rootGardenReady(w,actor),inputs=[w.seed,actor,p.x,p.z,w.version===2?w.chunks:w.edits,w.survival,ready];
  if(key&&inputs.every((v,i)=>v===key![i]))return figures;
  key=inputs;figures=[];
  const home=plot(w.seed,'cottage');
  for(const [i,id] of Object.keys(w.survival?.herd??{}).sort().entries()){
   const x=home.x-1+i,z=2,y=generatedElevation(w.seed,x,z,2);
   const kind=id===kidId&&goatBreeding(w.survival)?.stage==='kid'?'Kid':'Goat';
   if(Math.hypot(x-p.x,z-p.z)<=10&&supportsRootedVegetation(w,x,z,y))figures.push({id:'survival:'+kind+':home:'+id,kind,position:{x,y:y+1,z}});
  }
  const garden=rootGarden(w.survival,actor);
  if(garden?.plantedAt!==null&&garden?.plantedAt!==undefined&&figures.length<4){
   const position=rootGardenPosition(w,actor),kind=ready?'Roots':'RootSprouts';
   if(Math.hypot(position.x-p.x,position.z-p.z)<=10&&rootGardenGround(w,actor))figures.push({id:'survival:'+kind+':garden:'+actor,kind,position});
  }
  // Home chickens share the existing four-figure render budget. If the
  // family has a full herd, keep the closest home animals/garden visible.
  let hasBird=false;
  for(const a of ['p1','p2'] as const){
   const bird=chicken(w.survival,a);if(!bird)continue;
   const x=home.x+(a==='p1'?-2:2),z=3,y=generatedElevation(w.seed,x,z,2);
   if(Math.hypot(x-p.x,z-p.z)<=10&&supportsRootedVegetation(w,x,z,y)){hasBird=true;figures.push({id:'survival:Chicken:home:'+bird.id,kind:'Chicken',position:{x,y:y+1,z}});}
  }
  if(hasBird&&figures.length>4){figures.sort((a,b)=>Math.hypot(a.position.x-p.x,a.position.z-p.z)-Math.hypot(b.position.x-p.x,b.position.z-p.z));figures.length=4;}
  for(const node of localSurvival(w,actor,10)){
   if(figures.length>=4)break;
   figures.push({id:'survival:'+node.kind+':'+node.id,kind:node.kind,position:survivalPosition(w,node)});
  }
  return figures;
 };
}
