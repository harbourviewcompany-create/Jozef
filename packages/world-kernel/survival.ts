import type {ActorId,Command,PhysicalWorld,Position,Survival,SurvivalKind,SurvivalStock,Nourishment,Pantry,GoatBreeding,RootGarden,Chicken} from './contracts.js';
import {nextRevision,resourceQuantity,tick} from './domain.js';
import {woodlandRandom} from './woodland.js';
import {generatedElevation} from './geography.js';
import {supportsRootedVegetation} from './index.js';
import {interactionOrigin} from './locomotion.js';
import {plot,constructionObstruction} from './settlement.js';
import {plans} from './content.js';
import {nearby} from './founding.js';
import {pasturePose,type PasturePose} from './pasture.js';

export const eggTicks=200,eggCapacity=6;
export const gardenTicks=400,gardenYield=3;
export const kidId='kid-1',breedingBarley=2,breedingTicks=400,kidGrowthTicks=300;
export const forageLimit=256,herdLimit=3,foodCapacity=12,plantCapacity=24,forageTicks=400,milkTicks=240;
export type SurvivalNode=Readonly<{id:string;kind:SurvivalKind;x:number;z:number}>;
// Optional nourishment is active-world time, not wall time; no locomotion,
// damage or forced difficulty change. A fresh serving replaces a low timer.
export const berryNourishmentTicks=300,rationNourishmentTicks=1200;
const emptyNutrition=():Nourishment=>({berriesEaten:resourceQuantity(0),rationsEaten:resourceQuantity(0),fedUntil:null,lastFood:null});
const mealTicks=(food:'berries'|'ration')=>food==='berries'?berryNourishmentTicks:rationNourishmentTicks;
const kinds=['Berries','Roots','Goat'] as const;
const actors=['p1','p2'] as const;
const emptyPantry=():Pantry=>({mushroomsPicked:resourceQuantity(0),stews:resourceQuantity(0)});
export const goatBreeding=(s:Survival|undefined):GoatBreeding|undefined=>s?.version===3||s?.version===4||(s?.version===5||s?.version===6)?s.breeding??undefined:undefined;
export const mushroomStock=(s:Survival|undefined,actor:ActorId)=>(s?.version===4||s?.version===5||s?.version===6)?s.pantry[actor].mushroomsPicked-s.pantry[actor].stews:0;
function withPantry(s:Survival):Extract<Survival,{version:4|5|6}> {
 return s.version===4||s.version===5||s.version===6?s:{...s,version:4,nutrition:s.version!==1?s.nutrition:{p1:emptyNutrition(),p2:emptyNutrition()},breeding:goatBreeding(s)??null,pantry:{p1:emptyPantry(),p2:emptyPantry()}};
}
const emptyGarden=():RootGarden=>({harvests:resourceQuantity(0),plantedAt:null});
export const rootGarden=(s:Survival|undefined,actor:ActorId):RootGarden|undefined=>(s?.version===5||s?.version===6)?s.gardens[actor]:undefined;
function withGarden(s:Survival):Extract<Survival,{version:5|6}>{
 return s.version===5||s.version===6?s:{...withPantry(s),version:5,gardens:{p1:emptyGarden(),p2:emptyGarden()}};
}
export const chicken=(s:Survival|undefined,actor:ActorId):Chicken|null=>s?.version===6?s.poultry[actor]:null;
export function eggStock(s:Survival|undefined,actor:ActorId){const c=chicken(s,actor);return c?c.feeds-c.eggMeals-(c.ready===null?0:1):0;}
function withPoultry(s:Survival):Extract<Survival,{version:6}>{
 return s.version===6?s:{...withGarden(s),version:6,poultry:{p1:null,p2:null}};
}
export function rootGardenPosition(w:PhysicalWorld,actor:ActorId):Position{
 const x=plot(w.seed,'field').x+(actor==='p1'?0:1),z=1;
 return {x,y:generatedElevation(w.seed,x,z,2)+1,z};
}
export function rootGardenReady(w:PhysicalWorld,actor:ActorId){
 const row=rootGarden(w.survival,actor);
 return row?.plantedAt!==null&&row?.plantedAt!==undefined&&w.clock-row.plantedAt>=gardenTicks;
}
export function rootGardenGround(w:PhysicalWorld,actor:ActorId){
 const p=rootGardenPosition(w,actor);return supportsRootedVegetation(w,p.x,p.z,p.y-1);
}
function atRootGarden(w:PhysicalWorld,actor:ActorId){
 return w.generator===2&&!!w.settlement&&w.settlement.plan!=='cottage'&&nearby(interactionOrigin(w,actor),rootGardenPosition(w,actor))&&rootGardenGround(w,actor);
}
export function canPlantRoots(w:PhysicalWorld,actor:ActorId){
 const row=rootGarden(w.survival,actor);
 return !!w.survival&&(row?.plantedAt??null)===null&&(row?.harvests??0)<Math.floor(Number.MAX_SAFE_INTEGER/gardenYield)&&foodStock(w.survival,actor).roots>=1&&w.clock<=Number.MAX_SAFE_INTEGER-gardenTicks&&atRootGarden(w,actor);
}
export function canHarvestRoots(w:PhysicalWorld,actor:ActorId){
 return rootGardenReady(w,actor)&&foodStock(w.survival,actor).roots<=plantCapacity-gardenYield&&atRootGarden(w,actor);
}
const zero=():SurvivalStock=>({berriesPicked:resourceQuantity(0),rootsPicked:resourceQuantity(0),meals:resourceQuantity(0),milkMeals:resourceQuantity(0)});
const initial=():Survival=>({version:1,stock:{p1:zero(),p2:zero()},regrowAt:{},nextRegrowth:null,herd:{},feeds:resourceQuantity(0)});
// Independent seed stream: never shift existing tree, rock or terrain slots.
export function survivalSlots(seed:number,cx:number,cz:number):SurvivalNode[]{
 const rng=woodlandRandom((seed|0)^Math.imul(cx,0x4d3b7c31)^Math.imul(cz,0x719b31a5)^0x516f1247);
 const nodes:SurvivalNode[]=kinds.map((kind,i)=>({id:[cx,cz,i].join(','),kind,x:cx*16+2+i*5+Math.floor(rng()*3),z:cz*16+2+Math.floor(rng()*12)}));
 // Sparse fungi use a separate stream and unused slot; preserve all prior species exactly.
 if((cx+cz)%2===0){const fungi=woodlandRandom((seed|0)^Math.imul(cx,0x53d81629)^Math.imul(cz,0x1b56c4e9)^0x286deacf);nodes.push({id:[cx,cz,3].join(','),kind:'Mushrooms',x:cx*16+15,z:cz*16+2+Math.floor(fungi()*12)});}
 // Birds use a new sparse slot and an independent seed stream.
 if((cx-cz)%3===0){const bird=woodlandRandom((seed|0)^Math.imul(cx,0x21c74571)^Math.imul(cz,0x11c82f59)^0x643a24df);nodes.push({id:[cx,cz,4].join(','),kind:'Chicken',x:cx*16,z:cz*16+2+Math.floor(bird()*12)});}
 return nodes.filter(n=>Math.hypot(n.x,n.z)>=8);
}
export function survivalAddress(id:string){
 const [x,z,i]=id.split(',').map(Number);
 if(x===undefined||z===undefined||i===undefined||[x,z,i].join(',')!==id||![x,z,i].every(Number.isSafeInteger)||x< -6250||x>=6250||z< -6250||z>=6250||i<0||i>4)return;
 return [x,z,i] as const;
}
export function canonicalSurvival(seed:number,id:string){const a=survivalAddress(id);return a?survivalSlots(seed,a[0],a[1]).find(n=>n.id===id):undefined;}
export function survivalPosition(w:PhysicalWorld,n:SurvivalNode):Position{return {x:n.x,y:generatedElevation(w.seed,n.x,n.z,2)+1,z:n.z};}
export function availableSurvival(w:PhysicalWorld,n:SurvivalNode){
 return w.generator===2&&!(n.kind==='Chicken'&&actors.some(a=>chicken(w.survival,a)?.id===n.id))&&!Object.hasOwn(n.kind==='Goat'?w.survival?.herd??{}:w.survival?.regrowAt??{},n.id)&&supportsRootedVegetation(w,n.x,n.z,survivalPosition(w,n).y-1);
}
export function localSurvival(w:PhysicalWorld,actor:ActorId,radius:number){
 if(w.generator!==2)return [];
 if(!Number.isFinite(radius)||radius<0||radius>24)throw Error('Invalid survival survey radius');
 const p=interactionOrigin(w,actor),nodes:SurvivalNode[]=[];
 for(let x=Math.max(-6250,Math.floor((p.x-radius)/16));x<=Math.min(6249,Math.floor((p.x+radius)/16));x++)
 for(let z=Math.max(-6250,Math.floor((p.z-radius)/16));z<=Math.min(6249,Math.floor((p.z+radius)/16));z++)
  for(const n of survivalSlots(w.seed,x,z))if(Math.hypot(n.x-p.x,n.z-p.z)<=radius&&availableSurvival(w,n))nodes.push(n);
 return nodes.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)||(a.id<b.id?-1:a.id>b.id?1:0));
}
export function foodStock(s:Survival|undefined,actor:ActorId){
 const bird=chicken(s,actor),p=s?.stock[actor]??zero(),garden=rootGarden(s,actor),herd=Object.values(s?.herd??{}),nutrition=s&&s.version!==1?s.nutrition[actor]:undefined;
 return {berries:p.berriesPicked-p.meals-p.milkMeals-(bird?.eggMeals??0)-(nutrition?.berriesEaten??0),roots:p.rootsPicked-p.meals-(bird?1:0)+(garden?(gardenYield-1)*garden.harvests-(garden.plantedAt===null?0:1):0),rations:p.meals+p.milkMeals+(bird?.eggMeals??0)+((s?.version===4||s?.version===5||s?.version===6)?s.pantry[actor].stews:0)-(herd.filter(g=>g.owner===actor).length-(s?.herd[kidId]?.owner===actor?1:0))-(nutrition?.rationsEaten??0),
 milk:(s?.feeds??0)-herd.filter(g=>g.ready!==null).length-actors.reduce((n,id)=>n+(s?.stock[id].milkMeals??0),0),goats:herd.length};
}
export function nourishment(w:PhysicalWorld,actor:ActorId){
 const n=w.survival&&w.survival.version!==1?w.survival.nutrition[actor]:undefined;
 return {started:n?.fedUntil!==null&&n?.fedUntil!==undefined,remaining:Math.max(0,(n?.fedUntil??0)-w.clock)};
}
export function canEat(w:PhysicalWorld,actor:ActorId,food:'berries'|'ration'){
 const f=foodStock(w.survival,actor);
 return w.generator===2&&(food==='berries'?f.berries:f.rations)>0&&nourishment(w,actor).remaining<=mealTicks(food)/4;
}
export function atKitchen(w:PhysicalWorld,actor:ActorId){return !!w.settlement&&nearby(interactionOrigin(w,actor),plot(w.seed,'cottage'));}
// Shared canonical animal read model for both presentation and admission.
// Existing kitchen feeding remains valid: historical commands need not be
// migrated. Direct pasture feeding uses the same deterministic position.
export function domesticAnimal(w:PhysicalWorld,id:string):PasturePose|null{
 if(!w.settlement||w.generator!==2)return null;
 const goat=w.survival&&Object.hasOwn(w.survival.herd,id)?w.survival.herd[id]:undefined;
 if(goat){const lane=Object.keys(w.survival!.herd).sort().indexOf(id)-1;return pasturePose(w,lane,120,milkTicks,goat.ready);}
 for(const actor of actors){const bird=chicken(w.survival,actor);if(bird?.id===id)return pasturePose(w,actor==='p1'?-2:2,100,eggTicks,bird.ready);}
 return null;
}
export function nearPasture(w:PhysicalWorld,actor:ActorId){
 if(w.generator!==2||!w.settlement||!w.survival)return false;
 if(!Object.keys(w.survival.herd).length&&!chicken(w.survival,'p1')&&!chicken(w.survival,'p2'))return false;
 const p=interactionOrigin(w,actor),home=plot(w.seed,'cottage');
 // All lanes fit within +/-2 X and +2..+8 Z. A cheap conservative
 // rejection prevents ground queries for far-away players.
 return Math.abs(p.x-home.x)<=4&&p.z>=0&&p.z<=10;
}
export function atDomesticAnimal(w:PhysicalWorld,actor:ActorId,id:string){
 if(!nearPasture(w,actor))return false;
 const animal=domesticAnimal(w,id);
 return !!animal&&nearby(interactionOrigin(w,actor),animal.position);
}

function reachable(w:PhysicalWorld,actor:ActorId,n:SurvivalNode){
 const p=interactionOrigin(w,actor),q=survivalPosition(w,n);
 return Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z)<=4;
}
export function canForage(w:PhysicalWorld,actor:ActorId,n:SurvivalNode){const f=foodStock(w.survival,actor);return n.kind!=='Goat'&&n.kind!=='Chicken'&&availableSurvival(w,n)&&reachable(w,actor,n)&&Object.keys(w.survival?.regrowAt??{}).length<forageLimit&&(n.kind==='Berries'?f.berries:n.kind==='Mushrooms'?mushroomStock(w.survival,actor):f.roots)<plantCapacity;}
export function canTame(w:PhysicalWorld,actor:ActorId,n:SurvivalNode){const f=foodStock(w.survival,actor);return n.kind==='Goat'&&availableSurvival(w,n)&&reachable(w,actor,n)&&!!w.settlement&&w.settlement.plan!=='cottage'&&f.rations>=1&&f.goats+(goatBreeding(w.survival)?.stage==='expecting'?1:0)<herdLimit;}
export function canTameChicken(w:PhysicalWorld,actor:ActorId,n:SurvivalNode){
 return n.kind==='Chicken'&&availableSurvival(w,n)&&reachable(w,actor,n)&&!!w.settlement&&w.settlement.plan!=='cottage'&&!chicken(w.survival,actor)&&foodStock(w.survival,actor).roots>=1;
}
export function canFeedChicken(w:PhysicalWorld,actor:ActorId,id:string){
 const c=chicken(w.survival,actor);
 return !!c&&c.id===id&&c.ready===null&&c.feeds<Number.MAX_SAFE_INTEGER&&w.clock<=Number.MAX_SAFE_INTEGER-eggTicks&&eggStock(w.survival,actor)<eggCapacity&&w.generator===2&&(atKitchen(w,actor)||atDomesticAnimal(w,actor,id))&&!!w.settlement&&w.settlement.plan!=='cottage'&&w.settlement.grain>=1;
}
export function canCook(w:PhysicalWorld,actor:ActorId,recipe:'trail'|'milk'|'stew'|'egg'){
 const f=foodStock(w.survival,actor);return w.generator===2&&atKitchen(w,actor)&&f.rations<foodCapacity&&(recipe==='stew'?mushroomStock(w.survival,actor)>=1&&!!w.settlement&&w.settlement.plan!=='cottage'&&w.settlement.grain>=1:f.berries>=1&&(recipe==='trail'?f.roots>=1:recipe==='egg'?eggStock(w.survival,actor)>=1:f.milk>=1));
}
export function canBreed(w:PhysicalWorld,actor:ActorId){
 const s=w.survival;
 return w.generator===2&&atKitchen(w,actor)&&!!s&&!goatBreeding(s)&&Object.keys(s.herd).length===2&&Object.values(s.herd).every(g=>g.ready===null)&&!!w.settlement&&w.settlement.plan!=='cottage'&&w.settlement.grain>=breedingBarley;
}
// Player and resident feeding share the exact same eligibility and debit.
function eligibleGoatFeed(w:PhysicalWorld,id:string){
 const s=w.survival,goat=s&&Object.hasOwn(s.herd,id)?s.herd[id]:undefined,breeding=goatBreeding(s);
 return (!breeding||breeding.stage!=='expecting')&&(id!==kidId||breeding?.stage==='adult')&&w.generator===2&&!!goat&&goat.ready===null&&!!w.settlement&&w.settlement.plan!=='cottage'&&w.settlement.grain>=1&&!!s&&s.feeds<Number.MAX_SAFE_INTEGER&&w.clock<=Number.MAX_SAFE_INTEGER-milkTicks&&s.feeds-s.stock.p1.milkMeals-s.stock.p2.milkMeals<foodCapacity;
}
export function canFeed(w:PhysicalWorld,actor:ActorId,id:string){return eligibleGoatFeed(w,id)&&(atKitchen(w,actor)||atDomesticAnimal(w,actor,id));}
function beginGoatFeed(s:Survival,id:string,clock:number):Survival{
 const goat=s.herd[id]!;
 return {...s,feeds:resourceQuantity(s.feeds+1),herd:{...s.herd,[id]:{...goat,ready:tick(clock+milkTicks)}}};
}
// Keep the three barley required for the Founding Valley bread chapter.
// Rowan may assign one delivered grain to the shared herd after each crop;
// no new resources or unauthorised personal poultry spending.
export const herdCareReserve=plans.get('feast').cost.grain;
export function canSetHerdCare(w:PhysicalWorld,actor:ActorId,enabled:boolean){
 const s=w.settlement;
 return w.generator===2&&!!s&&s.plan!=='cottage'&&s.builder===actor&&!!w.survival&&Object.keys(w.survival.herd).length>0&&atKitchen(w,actor)&&(s.herdCare?.enabled??false)!==enabled;
}
export function setHerdCare(w:PhysicalWorld,c:Extract<Command,{type:'set-herd-care'}>):PhysicalWorld{
 const fp=JSON.stringify([c.actor,c.type,c.enabled,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision)throw Error('Stale revision');
 if(!canSetHerdCare(w,c.actor,c.enabled))throw Error('Only the settlement builder at the cottage can change herd care; setting already active or unavailable');
 const s=w.settlement!,old=s.herdCare,herdCare={version:1 as const,enabled:c.enabled,started:old?.started??w.clock,changes:resourceQuantity((old?.changes??0)+1),fed:old?.fed??resourceQuantity(0),lastFed:old?.lastFed??null};
 return {...w,settlement:{...s,herdCare},revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp}};
}
// Invoked only by the canonical active-tick scheduler, after farm delivery
// and survival maturity. The legacy player harvest command does not trigger it.
export function residentHerdCare(before:PhysicalWorld,w:PhysicalWorld):PhysicalWorld{
 const s=w.settlement,care=s?.herdCare,prior=before.settlement,survival=w.survival;
 if(!care?.enabled||!s||!prior||!survival||s.harvests<=prior.harvests||s.grain<=prior.grain||s.grain<=herdCareReserve)return w;
 const home=plot(w.seed,'cottage'),position=w.entities['rowan']?.position;
 if(!position||position.x!==home.x||position.y!==home.y||position.z!==home.z||constructionObstruction(w,s.plan))return w;
 const ids=Object.keys(survival.herd).sort();
 // Deterministic rotating priority, bounded by the existing three-goat limit.
 for(let i=0;i<ids.length;i++){
  const id=ids[(care.fed+i)%ids.length]!;
  if(!eligibleGoatFeed(w,id)||!domesticAnimal(w,id))continue;
  return {...w,survival:beginGoatFeed(survival,id,w.clock),settlement:{...s,grain:resourceQuantity(s.grain-1),herdCare:{...care,fed:resourceQuantity(care.fed+1),lastFed:w.clock}}};
 }
 return w;
}
export type SurvivalCommand=Extract<Command,{type:'forage'|'cook-food'|'tame-goat'|'feed-goat'|'eat-food'|'breed-goats'|'plant-roots'|'harvest-roots'|'tame-chicken'|'feed-chicken'}>;
export function survivalAction(w:PhysicalWorld,c:SurvivalCommand):PhysicalWorld{
 if(w.generator!==2)throw Error('Survival requires Rolling Valley');
 const fp=JSON.stringify([c.actor,c.type,'node' in c?c.node:'food' in c?c.food:'recipe' in c?c.recipe:'crop' in c?c.crop:null,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision)throw Error('Stale revision');
 const s=w.survival??initial(),p=s.stock[c.actor];let survival:Survival=s,settlement=w.settlement;
 if(c.type==='forage'){
  const node=canonicalSurvival(w.seed,c.node);if(!node||!canForage(w,c.actor,node))throw Error('Plant unavailable, out of reach or inventory full');
  const due=tick(w.clock+forageTicks),schedule={regrowAt:{...s.regrowAt,[node.id]:due},nextRegrowth:s.nextRegrowth??due};
  if(node.kind==='Mushrooms'){const v=withPantry(s),row=v.pantry[c.actor];survival={...v,...schedule,pantry:{...v.pantry,[c.actor]:{...row,mushroomsPicked:resourceQuantity(row.mushroomsPicked+1)}}};}
  else{const key=node.kind==='Berries'?'berriesPicked':'rootsPicked';survival={...s,...schedule,stock:{...s.stock,[c.actor]:{...p,[key]:resourceQuantity(p[key]+1)}}};}
 }else if(c.type==='plant-roots'||c.type==='harvest-roots'){
  const row=rootGarden(s,c.actor)??emptyGarden(),planting=c.type==='plant-roots';
  if(c.crop!==row.harvests||!(planting?canPlantRoots(w,c.actor):canHarvestRoots(w,c.actor)))throw Error('Root garden unavailable, out of reach, not ripe or storage full');
  const v=withGarden(s),updated:RootGarden=planting?{...row,plantedAt:w.clock}:{harvests:resourceQuantity(row.harvests+1),plantedAt:null};
  survival={...v,gardens:{...v.gardens,[c.actor]:updated}};
 }else if(c.type==='tame-chicken'){
  const node=canonicalSurvival(w.seed,c.node);if(!node||!canTameChicken(w,c.actor,node))throw Error('Need a nearby wild chicken, one root and barley field');
  const v=withPoultry(s);
  survival={...v,poultry:{...v.poultry,[c.actor]:{id:node.id,feeds:resourceQuantity(0),eggMeals:resourceQuantity(0),ready:null}}};
 }else if(c.type==='feed-chicken'){
  if(!settlement||s.version!==6||!canFeedChicken(w,c.actor,c.node))throw Error('Feed your resting chicken one barley at the cottage or in its pasture');
  const bird=s.poultry[c.actor]!;
  survival={...s,poultry:{...s.poultry,[c.actor]:{...bird,feeds:resourceQuantity(bird.feeds+1),ready:tick(w.clock+eggTicks)}}};
  settlement={...settlement,grain:resourceQuantity(settlement.grain-1)};
 }else if(c.type==='eat-food'){
  if(!canEat(w,c.actor,c.food))throw Error('No food available or still nourished');
  const nutrition=s.version!==1?s.nutrition:{p1:emptyNutrition(),p2:emptyNutrition()},n=nutrition[c.actor],key=c.food==='berries'?'berriesEaten':'rationsEaten';
  const updated={...nutrition,[c.actor]:{...n,[key]:resourceQuantity(n[key]+1),fedUntil:tick(w.clock+mealTicks(c.food)),lastFood:c.food}};
  survival=s.version===3||s.version===4||s.version===5||s.version===6?{...s,nutrition:updated}:{...s,version:2,nutrition:updated};
 }else if(c.type==='cook-food'){
  if(!canCook(w,c.actor,c.recipe))throw Error('Bring ingredients to the cottage kitchen');
  if(c.recipe==='stew'){
   if(!settlement||(s.version!==4&&s.version!==5&&s.version!==6))throw Error('Bring mushrooms and barley to the cottage kitchen');
   const row=s.pantry[c.actor];survival={...s,pantry:{...s.pantry,[c.actor]:{...row,stews:resourceQuantity(row.stews+1)}}};settlement={...settlement,grain:resourceQuantity(settlement.grain-1)};
  }else if(c.recipe==='egg'){
   if(s.version!==6||!s.poultry[c.actor])throw Error('Bring an egg and berries to the cottage');
   const bird=s.poultry[c.actor]!;survival={...s,poultry:{...s.poultry,[c.actor]:{...bird,eggMeals:resourceQuantity(bird.eggMeals+1)}}};
  }else{const key=c.recipe==='trail'?'meals':'milkMeals';survival={...s,stock:{...s.stock,[c.actor]:{...p,[key]:resourceQuantity(p[key]+1)}}};}
 }else if(c.type==='tame-goat'){
  const node=canonicalSurvival(w.seed,c.node);if(!node||!canTame(w,c.actor,node))throw Error('Need a nearby wild goat, trail ration and barley field');
  survival={...s,herd:{...s.herd,[node.id]:{owner:c.actor,ready:null}}};
 }else if(c.type==='breed-goats'){
  if(!settlement||!canBreed(w,c.actor)||goatBreeding(s))throw Error('Bring two resting goats and two barley to the cottage');
  const [parentA,parentB]=Object.keys(s.herd).sort();
  if(!parentA||!parentB)throw Error('Two adult goats required');
  const bornAt=tick(w.clock+breedingTicks),matureAt=tick(bornAt+kidGrowthTicks);
  const breeding:GoatBreeding={owner:c.actor,parentA,parentB,bornAt,matureAt,stage:'expecting'};
  survival=s.version===4||s.version===5||s.version===6?{...s,breeding}:{...s,version:3,nutrition:s.version!==1?s.nutrition:{p1:emptyNutrition(),p2:emptyNutrition()},breeding};
  settlement={...settlement,grain:resourceQuantity(settlement.grain-breedingBarley)};
 }else{
  if(!settlement||!canFeed(w,c.actor,c.node))throw Error('Feed a resting goat at the cottage or in its pasture with one barley');
  survival=beginGoatFeed(s,c.node,w.clock);
  settlement={...settlement,grain:resourceQuantity(settlement.grain-1)};
 }
 return {...w,...(settlement?{settlement}:{}),survival,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp}};
}
// Autonomous milk and plant growth run on active canonical ticks, including replay.
// The only scan on an idle tick is the at-most-three-goat herd.
export function growSurvival(w:PhysicalWorld):PhysicalWorld{
 const s=w.survival;if(!s)return w;let next=s;
 if(s.nextRegrowth!==null&&s.nextRegrowth<=w.clock){
  const regrowAt={...s.regrowAt};let nextRegrowth:Survival['nextRegrowth']=null;
  for(const [id,due] of Object.entries(regrowAt)){if(due<=w.clock)delete regrowAt[id];else if(nextRegrowth===null||due<nextRegrowth)nextRegrowth=due;}
  next={...next,regrowAt,nextRegrowth};
 }
 for(const [id,goat] of Object.entries(s.herd))if(goat.ready!==null&&goat.ready<=w.clock)next={...next,herd:{...next.herd,[id]:{...goat,ready:null}}};
 if((next.version===3||next.version===4||next.version===5||next.version===6)&&next.breeding){const b=next.breeding;
  if(b.stage==='expecting'&&w.clock>=b.bornAt)next={...next,breeding:{...b,stage:'kid'},herd:{...next.herd,[kidId]:{owner:b.owner,ready:null}}};
  if(w.clock>=b.matureAt&&b.stage!=='adult')next={...next,breeding:{...b,stage:'adult'}};
 }
 if(next.version===6)for(const actor of actors){const bird:Chicken|null=next.poultry[actor];if(bird?.ready!==null&&bird?.ready!==undefined&&bird.ready<=w.clock)next={...next,poultry:{...next.poultry,[actor]:{...bird,ready:null}}};}
 return next===s?w:{...w,survival:next};
}
