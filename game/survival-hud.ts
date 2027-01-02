import type {PhysicalWorld,ActorId} from '../packages/world-kernel/contracts.js';
import {localSurvival,availableSurvival,survivalPosition,canForage,canTame,canCook,canFeed,canBreed,canEat,nourishment,foodStock,mushroomStock,goatBreeding,atKitchen,herdLimit,rootGarden,rootGardenReady,rootGardenGround,canPlantRoots,canHarvestRoots,gardenTicks,gardenYield,plantCapacity,forageLimit,chicken,eggStock,eggCapacity,canTameChicken,canFeedChicken,nearPasture,domesticAnimal,canSetHerdCare,herdCareReserve,type SurvivalNode} from '../packages/world-kernel/survival.js';
import {atBarleyField,canHarvestBarley,ripeBarleyProgress} from '../packages/world-kernel/settlement.js';
import {barley,works} from '../packages/world-kernel/content.js';
import {resourceQuantity,type ResourceQuantity} from '../packages/world-kernel/domain.js';
import {interactionOrigin} from '../packages/world-kernel/locomotion.js';
import {domesticPrefix} from './domestic-target.js';
export type SurvivalIntent=Readonly<{type:'forage'|'tame-goat'|'feed-goat'|'tame-chicken'|'feed-chicken';node:string}|{type:'cook-food';recipe:'trail'|'milk'|'stew'|'egg'}|{type:'harvest-barley'|'plant-roots'|'harvest-roots';crop:ResourceQuantity}>;
// Cache node enumeration independently of camera/simulation frames. The actual
// command still rechecks exact current reach, terrain and ingredient balances.
export function createSurvivalNearby(){
 let prior:readonly unknown[]|undefined,nodes:SurvivalNode[]=[];
 return (w:PhysicalWorld,actor:ActorId)=>{
  const p=interactionOrigin(w,actor),key=[w.seed,w.generator,actor,Math.floor(p.x),Math.floor(p.y),Math.floor(p.z),w.version===2?w.chunks:w.edits,w.survival];
  if(!prior||key.some((v,i)=>v!==prior![i])){prior=key;nodes=localSurvival(w,actor,6);}
  return nodes;
 };
}
// Wildlife is discoverable before husbandry unlocks. A hint never admits a
// command; the same terrain, stock and distance rules still guard taming.
export function wildlifeEncounter(w:PhysicalWorld,actor:ActorId,nodes:readonly SurvivalNode[],tracked?:string){
 if(w.generator!==2)return undefined;
 const p=interactionOrigin(w,actor);
 let target:SurvivalNode|undefined,best=Infinity;
 for(const n of nodes){
  if(n.kind!=='Goat'&&n.kind!=='Chicken')continue;
  const q=survivalPosition(w,n),distance=Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z);
  if(distance>4||!availableSurvival(w,n))continue;
  if(n.id===tracked){target=n;break;}
  if(distance<best){target=n;best=distance;}
 }
 if(!target)return undefined;
 const f=foodStock(w.survival,actor),goat=target.kind==='Goat';
 if(goat?canTame(w,actor,target):canTameChicken(w,actor,target))return undefined;
 const field=!!w.settlement&&w.settlement.plan!=='cottage',name=goat?'Wild goat':'Wild chicken';
 const need=goat?(f.goats+(goatBreeding(w.survival)?.stage==='expecting'?1:0)>=herdLimit?'Herd full':!field?'Plant barley field + cook trail ration':'Cook a trail ration at the cottage'):
  chicken(w.survival,actor)?'One chicken per player':!field?'Plant barley field + gather a root':'Gather a root to tame';
 return {node:target,hint:name+' · '+need};
}
// The discovery button runs this bounded survey on demand, never per frame.
export function findFood(w:PhysicalWorld,actor:ActorId){
 if(w.generator!==2||Object.keys(w.survival?.regrowAt??{}).length>=forageLimit)return undefined;
 const f=foodStock(w.survival,actor),mushrooms=mushroomStock(w.survival,actor);
 return localSurvival(w,actor,24).find(n=>n.kind==='Berries'?f.berries<plantCapacity:n.kind==='Roots'?f.roots<plantCapacity:n.kind==='Mushrooms'?mushrooms<plantCapacity:false);
}
function wildAction(w:PhysicalWorld,actor:ActorId,n:SurvivalNode){
 if(canForage(w,actor,n))return {label:n.kind==='Berries'?'Pick berries +1':n.kind==='Mushrooms'?'Pick mushrooms +1':'Gather roots +1',intent:{type:'forage',node:n.id} as const};
 if(canTameChicken(w,actor,n))return {label:'Tame chicken · 1 root',intent:{type:'tame-chicken',node:n.id} as const};
 if(canTame(w,actor,n))return {label:'Tame goat · 1 ration',intent:{type:'tame-goat',node:n.id} as const};
 return undefined;
}
function gardenAction(w:PhysicalWorld,actor:ActorId){
 const crop=rootGarden(w.survival,actor)?.harvests??resourceQuantity(0);
 if(canHarvestRoots(w,actor))return {label:'Harvest garden · +'+gardenYield+' roots',intent:{type:'harvest-roots',crop} as const};
 if(canPlantRoots(w,actor))return {label:'Plant garden · 1 root',intent:{type:'plant-roots',crop} as const};
 return undefined;
}
function animalAction(w:PhysicalWorld,actor:ActorId,tracked?:string){
 if(!w.survival||!w.settlement?.grain)return undefined;
 const herd=Object.keys(w.survival.herd),bird=chicken(w.survival,actor);
 if(!herd.length&&!bird)return undefined;
 const kitchen=atKitchen(w,actor);if(!kitchen&&!nearPasture(w,actor))return undefined;
 const selected=tracked?.startsWith(domesticPrefix)?tracked.slice(domesticPrefix.length):undefined;
 const goatAction=(node:string)=>({label:'Feed goat · 1 barley',intent:{type:'feed-goat',node} as const});
 const chickenAction=(node:string)=>({label:'Feed chicken · 1 barley',intent:{type:'feed-chicken',node} as const});
 if(selected!==undefined){
  if(herd.includes(selected)&&canFeed(w,actor,selected))return goatAction(selected);
  if(bird?.id===selected&&canFeedChicken(w,actor,selected))return chickenAction(selected);
  return undefined; // never silently feed another animal when a target is selected
 }
 // At the cottage retain the established journal/action priority. In the
 // pasture select the closest actual reachable animal, with stable tie order.
 if(kitchen){const goat=herd.sort().find(node=>canFeed(w,actor,node));if(goat)return goatAction(goat);if(bird&&canFeedChicken(w,actor,bird.id))return chickenAction(bird.id);return undefined;}
 const p=interactionOrigin(w,actor);
 let best:ReturnType<typeof goatAction>|ReturnType<typeof chickenAction>|undefined,distance=Infinity;
 function consider(action:NonNullable<typeof best>){
  const animal=domesticAnimal(w,action.intent.node);if(!animal)return;
  const q=animal.position,d=Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z);
  if(d<distance){best=action;distance=d;}
 }
 for(const node of herd.sort())if(canFeed(w,actor,node))consider(goatAction(node));
 if(bird&&canFeedChicken(w,actor,bird.id))consider(chickenAction(bird.id));
 return best;
}
export function fieldSurvival(w:PhysicalWorld,actor:ActorId,nodes:readonly SurvivalNode[],tracked?:string,feed:ReturnType<typeof animalAction>|null=animalAction(w,actor,tracked)){
 const selected=nodes.find(n=>n.id===tracked),wild=selected?wildAction(w,actor,selected):undefined;
 if(wild)return wild;
 if(tracked?.startsWith(domesticPrefix)&&feed)return feed;
 if(canHarvestBarley(w,actor)&&w.settlement)return {label:'Harvest ripe barley · 1 crop',intent:{type:'harvest-barley',crop:w.settlement.harvests} as const};
 if(feed)return feed;
 const garden=gardenAction(w,actor);if(garden)return garden;
 for(const n of nodes){if(n===selected)continue;const action=wildAction(w,actor,n);if(action)return action;}
 return undefined;
}
export function createFieldSurvival(){
 const nearby=createSurvivalNearby();let key:readonly unknown[]|undefined,field:ReturnType<typeof fieldSurvival>,encounter:ReturnType<typeof wildlifeEncounter>;
 const select=(w:PhysicalWorld,actor:ActorId,tracked?:string)=>{
  const p=interactionOrigin(w,actor),feed=animalAction(w,actor,tracked),inputs=[w.seed,w.generator,actor,p.x,p.y,p.z,w.version===2?w.chunks:w.edits,w.survival,w.settlement?.plan,w.settlement?.harvests,(w.settlement?.progress??0)>=ripeBarleyProgress,w.settlement?.grain,w.settlement?.mill?.flour,rootGardenReady(w,actor),tracked,feed?.intent.type,feed?.intent.node];
  if(!key||inputs.some((v,i)=>v!==key![i])){key=inputs;const nodes=nearby(w,actor);field=fieldSurvival(w,actor,nodes,tracked,feed??null);encounter=wildlifeEncounter(w,actor,nodes,tracked);}
  return field;
 };
 return Object.assign(select,{encounter:()=>encounter});
}
export function kitchenSurvival(w:PhysicalWorld,actor:ActorId){
 const f=foodStock(w.survival,actor),herd=Object.entries(w.survival?.herd??{}),resting=herd.find(([id])=>canFeed(w,actor,id));
 const nutrition=nourishment(w,actor),garden=rootGarden(w.survival,actor),gardenIntent=gardenAction(w,actor);
 const gardenAvailable=!!w.settlement&&w.settlement.plan!=='cottage';
 const gardenStatus=!gardenAvailable?'Build the barley field to unlock your root garden.':
  !rootGardenGround(w,actor)?'Restore the original garden soil and clear the space above it.':
  garden?.plantedAt!==null&&garden?.plantedAt!==undefined?
  rootGardenReady(w,actor)?f.roots>plantCapacity-gardenYield?'Roots ripe · use some roots to make room.':'Roots ripe · harvest at your garden.':
  'Garden growing · '+Math.ceil((gardenTicks-(w.clock-garden.plantedAt))/20)+'s of active play':
  'Plant one gathered root beside the barley field. Harvest '+gardenYield+' roots after 20s of active play.';
 const bird=chicken(w.survival,actor);
 const poultryStatus=!bird?'Find a wild chicken on the map and tame it with one root after planting barley.':bird.ready!==null?'Egg ready in '+Math.ceil((bird.ready-w.clock)/20)+'s of active play':eggStock(w.survival,actor)>=eggCapacity?'Egg storage full · cook an egg meal.':'Chicken grazing · feed one barley at the cottage or beside it to produce an egg.';
 const care=w.settlement?.herdCare,enabled=care?.enabled??false;
 const careStatus=!herd.length?'Tame a goat to assign Rowan herd care.':enabled?'Rowan tends the shared herd after farm deliveries · '+care!.fed+(care!.fed===1?' feed':' feeds')+' · keeps '+herdCareReserve+' barley in reserve.':'Rowan can tend the herd after harvesting. Keeps '+herdCareReserve+' barley for the chapter.';
 const due=herd.flatMap(([,g])=>g.ready===null?[]:[g.ready]);
 const breeding=goatBreeding(w.survival);
 const herdStatus=breeding?breeding.stage==='expecting'?`Nursery · kid arrives in ${Math.ceil((breeding.bornAt-w.clock)/20)}s of active play`:breeding.stage==='kid'?`Young goat · matures in ${Math.ceil((breeding.matureAt-w.clock)/20)}s of active play`:'Herd complete · three adult goats':f.goats<herdLimit?'Raise a kid at the cottage: two resting goats + 2 barley.':'Herd full';
 return {careVisible:herd.length>0,careStatus,careLabel:enabled?'Pause Rowan herd care':'Assign Rowan herd care',care:canSetHerdCare(w,actor,!enabled)?{type:'set-herd-care',enabled:!enabled} as const:undefined,poultryStatus,feedChicken:bird&&canFeedChicken(w,actor,bird.id)?{type:'feed-chicken',node:bird.id} as const:undefined,egg:canCook(w,actor,'egg')?{type:'cook-food',recipe:'egg'} as const:undefined,gardenStatus,gardenLabel:gardenIntent?.label??'Plant or harvest root garden',garden:gardenIntent?.intent,herdStatus,breed:canBreed(w,actor)?{type:'breed-goats'} as const:undefined,nutrition:nutrition.remaining>0?`Nourished · ${Math.ceil(nutrition.remaining/20)}s of active play`:nutrition.started?'Ready for another meal · no penalties':'Eat when you choose · no survival penalties',
  berries:canEat(w,actor,'berries')?{type:'eat-food',food:'berries'} as const:undefined,
  ration:canEat(w,actor,'ration')?{type:'eat-food',food:'ration'} as const:undefined,
  stock:`Barley ${w.settlement?.grain??0} · Berries ${f.berries} · Roots ${f.roots} · Mushrooms ${mushroomStock(w.survival,actor)} · Rations ${f.rations} · Milk ${f.milk} · Goats ${f.goats}/${herdLimit} · Chicken ${bird?1:0}/1 · Eggs ${eggStock(w.survival,actor)}`,
  hint:!w.settlement?'Gather berries, roots and mushrooms using the Valley map, then build a cottage.':atBarleyField(w,actor)&&!atKitchen(w,actor)?canHarvestBarley(w,actor)?'Barley ripe · harvest it directly.':w.settlement.grain===barley.capacity&&(!w.settlement.mill||w.settlement.mill.flour===works.mill.capacity)?'Barley storage full · use your supplies.':'Barley growing · Rowan will harvest automatically.':!atKitchen(w,actor)?'Return to the cottage to cook; feed animals there or beside them in the pasture.':w.settlement.plan==='cottage'?'Cook rations here. Plant a barley field before taming goats.':breeding?.stage==='expecting'?'The parents are resting until the kid arrives.':due.length?`Milk ready in ${Math.ceil((Math.min(...due)-w.clock)/20)}s · feed the herd with barley.`:'Use a ration to tame a wild goat. Feed goats here to produce milk.',
  trail:canCook(w,actor,'trail')?{type:'cook-food',recipe:'trail'} as const:undefined,
  stew:canCook(w,actor,'stew')?{type:'cook-food',recipe:'stew'} as const:undefined,
  milk:canCook(w,actor,'milk')?{type:'cook-food',recipe:'milk'} as const:undefined,
  feed:resting?{type:'feed-goat',node:resting[0]} as const:undefined};
}
