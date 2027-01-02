import {barley,plans,works} from './content.js';
import {entity} from './entities.js';
import {nextRevision,resourceQuantity,tick} from './domain.js';
import {interactionOrigin} from './locomotion.js';
import {site,nearby} from './founding.js';
import {elevation} from './geography.js';
import {voxel} from './index.js';
import type {Command,PhysicalWorld,Position,Settlement} from './contracts.js';

export function villagePosition(seed:number,x:number):Position{
 return {x,y:elevation(seed,x,0)+1,z:0};
}
export function plot(seed:number,kind:'cottage'|'field'){
 return villagePosition(seed,site(seed).x-(kind==='cottage'?2:5));
}
export function farmerPosition(seed:number,s:Pick<Settlement,'plan'|'progress'>){
 const home=plot(seed,'cottage');
 if(s.plan==='cottage')return home;
 const phase=Math.floor(s.progress*8/barley.ticks);
 return villagePosition(seed,home.x-Math.min(phase,3,8-phase));
}
export function protectedSite(w:PhysicalWorld,p:Position){
 if(!w.settlement||p.z!==0)return false;
 for(const id of ['mira',...Object.keys(works)]){
  const q=w.entities[id]?.position;
  if(q&&p.x===q.x&&Math.abs(q.y-p.y)<=1)return true;
 }
 const home=plot(w.seed,'cottage');
 const end=w.settlement.plan==='cottage'?home:plot(w.seed,'field');
 return p.x>=end.x&&p.x<=home.x&&Math.abs(p.y-villagePosition(w.seed,p.x).y)<=1;
}
// Shared read-only terrain preflight; command execution still validates independently.
export function constructionObstruction(w:PhysicalWorld,plan:'cottage'|'field'|'feast'):Position|undefined{
 const home=plot(w.seed,'cottage'),field=plot(w.seed,'field');
 for(let x=plan==='cottage'?home.x:field.x;x<=home.x;x++){
  const p=villagePosition(w.seed,x);
  if(!voxel(w,{...p,y:p.y-1})||voxel(w,p)||voxel(w,{...p,y:p.y+1}))return p;
 }
 return undefined;
}
export function settle(w:PhysicalWorld,c:Extract<Command,{type:'settle'}>):PhysicalWorld{
 const fp=JSON.stringify([c.type,c.actor,c.plan,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){
  if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');
  return w;
 }
 if(c.revision!==w.revision)throw Error('Stale revision');
 const recipe=plans.get(c.plan),old=w.settlement;
 if(w.beacon?.stage!=='lit'||recipe.requires!==(old?.plan??'light'))throw Error('Finish the previous project');
 if(!nearby(w.entities[c.actor].position,site(w.seed)))throw Error('Return to the beacon');
 const stock=w.players[c.actor],{dirt,stone,grain}=recipe.cost;
 if(stock.dirt<dirt||stock.stone<stone||(old?.grain??0)<grain)throw Error('Gather the required supplies');
 const home=plot(w.seed,'cottage'),field=plot(w.seed,'field');
 const blocked=constructionObstruction(w,c.plan);
 if(blocked)throw Error('Restore the ground at x '+blocked.x+', y '+(blocked.y-1)+' and clear two spaces above it');
 const settlement:Settlement={
  version:1,plan:c.plan,builder:old?.builder??c.actor,founded:old?.founded??w.clock,
  ...(old?.herdCare?{herdCare:old.herdCare}:{}),grain:resourceQuantity((old?.grain??0)-grain),progress:old?.progress??tick(0),harvests:old?.harvests??resourceQuantity(0)
 };
 const entities={...w.entities,cottage:entity('cottage','building',home),rowan:entity('rowan','citizen',farmerPosition(w.seed,settlement)),
  ...(c.plan==='cottage'?{}:{barley:entity('barley','building',field)})};
 return {...w,settlement,entities,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp},
  players:{...w.players,[c.actor]:{dirt:resourceQuantity(stock.dirt-dirt),stone:resourceQuantity(stock.stone-stone)}}};
}

// Equivalent aggregate and per-tick work. A full granary pauses the crop.
export function grow(w:PhysicalWorld,ticks:number):PhysicalWorld{
 if(!Number.isSafeInteger(ticks)||ticks<0)throw Error('Invalid farm time');
 const s=w.settlement;
 if(!s||s.plan==='cottage'||ticks===0)return w;
 if(s.grain===barley.capacity&&(!s.mill||s.mill.flour===works.mill.capacity))return w;
 const space=s.mill?works.mill.capacity-s.mill.flour:0;
 const total=s.progress+Math.min(ticks,(barley.capacity+space)*barley.ticks);
 const produced=Math.min(barley.capacity+space-s.grain,Math.floor(total/barley.ticks));
 const milled=Math.min(space,produced);
 const grain=resourceQuantity(s.grain+produced-milled);
 const settlement={...s,...(s.mill&&milled?{mill:{...s.mill,flour:resourceQuantity(s.mill.flour+milled)}}:{}),grain,harvests:resourceQuantity(s.harvests+produced),
  progress:tick(grain===barley.capacity&&milled===space?0:total%barley.ticks)};
 const position=farmerPosition(w.seed,settlement);
 if(w.entities['rowan']?.position.x===position.x)return {...w,settlement};
 return {...w,settlement,entities:{...w.entities,rowan:entity('rowan','citizen',position)}};
}

// A player may reap the final quarter of an already-grown crop near the
// authored field. Rowan still automatically harvests after the full cycle.
// No separate inventory, clock advance, crop ledger or save migration.
export const ripeBarleyProgress=Math.ceil(barley.ticks*3/4);
export function atBarleyField(w:PhysicalWorld,actor:Command['actor']){
 return w.generator===2&&!!w.settlement&&w.settlement.plan!=='cottage'&&nearby(interactionOrigin(w,actor),plot(w.seed,'field'));
}
export function canHarvestBarley(w:PhysicalWorld,actor:Command['actor']){
 const s=w.settlement;
 return !!s&&s.progress>=ripeBarleyProgress&&s.harvests<Number.MAX_SAFE_INTEGER&&atBarleyField(w,actor)&&
  (s.grain<barley.capacity||!!s.mill&&s.mill.flour<works.mill.capacity);
}
export function harvestBarley(w:PhysicalWorld,c:Extract<Command,{type:'harvest-barley'}>):PhysicalWorld{
 if(w.generator!==2)throw Error('Barley harvest requires Rolling Valley');
 const fp=JSON.stringify([c.actor,c.type,c.crop,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){
  if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');
  return w;
 }
 if(c.revision!==w.revision)throw Error('Stale revision');
 if(!w.settlement||w.settlement.harvests!==c.crop||!canHarvestBarley(w,c.actor))throw Error('Crop not ripe, out of reach or storage full');
 // Reuse the canonical crop/mill accounting exactly; an early harvest
 // advances only the crop's progress, not world time or other deadlines.
 const next=grow(w,barley.ticks-w.settlement.progress);
 if(next.settlement?.harvests!==c.crop+1)throw Error('Barley harvest did not produce exactly one crop');
 return {...next,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp}};
}
