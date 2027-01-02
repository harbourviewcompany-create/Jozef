import type {ActorId,PhysicalWorld,Position,SurvivalKind} from '../packages/world-kernel/contracts.js';
import {localSurvival,survivalPosition,kidId,goatBreeding,rootGarden,rootGardenPosition,rootGardenGround,rootGardenReady,chicken,domesticAnimal} from '../packages/world-kernel/survival.js';
import {domesticPrefix} from './domestic-target.js';
import {plot} from '../packages/world-kernel/settlement.js';
export type SurvivalFigure=Readonly<{id:string;kind:SurvivalKind|'Kid'|'RootSprouts';position:Position}>;
// Keep a small local projection: one mesh per kind plus nearby duplicates,
// never a world-wide animal list or new authority. No terrain or camera edits.
export function createSurvivalProjection(){
 let key:readonly unknown[]|undefined,figureTick=-1,selection:string|undefined,figures:SurvivalFigure[]=[],wildFigures:SurvivalFigure[]|undefined;
 return (w:PhysicalWorld,actor:ActorId,tracked?:string):readonly SurvivalFigure[]=>{
  if(w.generator!==2)return [];
  const p=w.entities[actor].position,ready=rootGardenReady(w,actor),inputs=[w.seed,actor,p.x,p.z,w.version===2?w.chunks:w.edits,w.survival,ready];
  const same=!!key&&inputs.every((v,i)=>v===key![i]);
  const hasDomestic=!!w.survival&&(Object.keys(w.survival.herd).length>0||!!chicken(w.survival,'p1')||!!chicken(w.survival,'p2'));
  const requested=tracked?.startsWith(domesticPrefix)?tracked.slice(domesticPrefix.length):undefined;
  const priority=requested&&w.survival&&(Object.hasOwn(w.survival.herd,requested)||chicken(w.survival,actor)?.id===requested)?requested:undefined;
  // Refuge lanes extend to 8 blocks south of home. Only local animals
  // invalidate at canonical tick cadence; never re-enumerate wild plants
  // solely because an animal moved.
  const home=hasDomestic?plot(w.seed,'cottage'):undefined;
  const local=!!home&&Math.hypot(home.x-p.x,home.z-p.z)<=19,clock=local?w.clock:-1;
  if(same&&clock===figureTick&&priority===selection)return figures;
  if(!same){key=inputs;wildFigures=undefined;}
  figureTick=clock;selection=priority;
  const next:SurvivalFigure[]=[];
  if(local)for(const id of Object.keys(w.survival?.herd??{}).sort()){
   const animal=domesticAnimal(w,id);if(!animal)continue;
   const kind=id===kidId&&goatBreeding(w.survival)?.stage==='kid'?'Kid':'Goat',position=animal.position;
   if(Math.hypot(position.x-p.x,position.z-p.z)<=10)next.push({id:'survival:'+kind+':home:'+id,kind,position});
  }
  const garden=rootGarden(w.survival,actor);
  if(garden?.plantedAt!==null&&garden?.plantedAt!==undefined&&next.length<4){
   const position=rootGardenPosition(w,actor),kind=ready?'Roots':'RootSprouts';
   if(Math.hypot(position.x-p.x,position.z-p.z)<=10&&rootGardenGround(w,actor))next.push({id:'survival:'+kind+':garden:'+actor,kind,position});
  }
  let hasBird=false;
  if(local)for(const a of ['p1','p2'] as const){
   const bird=chicken(w.survival,a);if(!bird)continue;
   const animal=domesticAnimal(w,bird.id);if(!animal)continue;
   const position=animal.position;
   if(Math.hypot(position.x-p.x,position.z-p.z)<=10){hasBird=true;next.push({id:'survival:Chicken:home:'+bird.id,kind:'Chicken',position});}
  }
  if(hasBird&&next.length>4)next.sort((a,b)=>Math.hypot(a.position.x-p.x,a.position.z-p.z)-Math.hypot(b.position.x-p.x,b.position.z-p.z));
  // Selection changes priority, not population or memory allowance. The GPU
  // may have fewer slots left after drawing canonical settlement entities.
  if(priority){const index=next.findIndex(f=>f.id.endsWith(':home:'+priority));if(index>0)next.unshift(next.splice(index,1)[0]!);}
  if(next.length>4)next.length=4;
  if(next.length<4){
   if(local){
    wildFigures??=localSurvival(w,actor,10).slice(0,4).map(n=>({id:'survival:'+n.kind+':'+n.id,kind:n.kind,position:survivalPosition(w,n)}));
    for(const f of wildFigures){if(next.length>=4)break;next.push(f);}
   }else for(const n of localSurvival(w,actor,10)){
    if(next.length>=4)break;
    next.push({id:'survival:'+n.kind+':'+n.id,kind:n.kind,position:survivalPosition(w,n)});
   }
  }
  // Hold the existing reference during stationary/resting ticks. No mesh
  // upload or static sprite invalidation just because canonical time advanced.
  if(!local||next.length!==figures.length||next.some((f,i)=>{const old=figures[i]!;return old.id!==f.id||old.position.x!==f.position.x||old.position.y!==f.position.y||old.position.z!==f.position.z;}))figures=next;
  return figures;
 };
}
