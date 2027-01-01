import type {ActorId,PhysicalWorld,Position,SurvivalKind} from '../packages/world-kernel/contracts.js';
import {localSurvival,survivalPosition,kidId} from '../packages/world-kernel/survival.js';
import {plot} from '../packages/world-kernel/settlement.js';
import {generatedElevation} from '../packages/world-kernel/geography.js';
import {supportsRootedVegetation} from '../packages/world-kernel/index.js';
export type SurvivalFigure=Readonly<{id:string;kind:SurvivalKind|'Kid';position:Position}>;
// Keep a small local projection: one mesh per kind plus nearby duplicates,
// never a world-wide animal list or new authority. No terrain or camera edits.
export function createSurvivalProjection(){
 let key:readonly unknown[]|undefined,figures:SurvivalFigure[]=[];
 return (w:PhysicalWorld,actor:ActorId):readonly SurvivalFigure[]=>{
  if(w.generator!==2)return [];
  const p=w.entities[actor].position,inputs=[w.seed,actor,p.x,p.z,w.version===2?w.chunks:w.edits,w.survival];
  if(key&&inputs.every((v,i)=>v===key![i]))return figures;
  key=inputs;figures=[];
  const home=plot(w.seed,'cottage');
  for(const [i,id] of Object.keys(w.survival?.herd??{}).sort().entries()){
   const x=home.x-1+i,z=2,y=generatedElevation(w.seed,x,z,2);
   const kind=id===kidId&&w.survival?.version===3&&w.survival.breeding.stage==='kid'?'Kid':'Goat';
   if(Math.hypot(x-p.x,z-p.z)<=10&&supportsRootedVegetation(w,x,z,y))figures.push({id:'survival:'+kind+':home:'+id,kind,position:{x,y:y+1,z}});
  }
  for(const node of localSurvival(w,actor,10)){
   if(figures.length>=4)break;
   figures.push({id:'survival:'+node.kind+':'+node.id,kind:node.kind,position:survivalPosition(w,node)});
  }
  return figures;
 };
}
