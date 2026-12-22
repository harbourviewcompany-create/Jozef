import {barley,plans} from './content.js';
import {entity} from './entities.js';
import {nextRevision,resourceQuantity,tick} from './domain.js';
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
 const trader=w.entities['mira']?.position;
 if(trader&&p.x===trader.x&&Math.abs(trader.y-p.y)<=1)return true;
 const home=plot(w.seed,'cottage');
 const end=w.settlement.plan==='cottage'?home:plot(w.seed,'field');
 return p.x>=end.x&&p.x<=home.x&&Math.abs(p.y-villagePosition(w.seed,p.x).y)<=1;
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
 for(let x=c.plan==='cottage'?home.x:field.x;x<=home.x;x++){
  const p=villagePosition(w.seed,x);
  if(!voxel(w,{...p,y:p.y-1})||voxel(w,p)||voxel(w,{...p,y:p.y+1}))
   throw Error('Restore the ground at x '+x+', y '+(p.y-1)+' and clear two spaces above it');
 }
 const settlement:Settlement={
  version:1,plan:c.plan,builder:old?.builder??c.actor,founded:old?.founded??w.clock,
  grain:resourceQuantity((old?.grain??0)-grain),progress:old?.progress??tick(0),harvests:old?.harvests??resourceQuantity(0)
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
 if(!s||s.plan==='cottage'||s.grain===barley.capacity||ticks===0)return w;
 const total=s.progress+Math.min(ticks,barley.capacity*barley.ticks);
 const produced=Math.min(barley.capacity-s.grain,Math.floor(total/barley.ticks));
 const grain=resourceQuantity(s.grain+produced);
 const settlement={...s,grain,harvests:resourceQuantity(s.harvests+produced),
  progress:tick(grain===barley.capacity?0:total%barley.ticks)};
 const position=farmerPosition(w.seed,settlement);
 if(w.entities['rowan']?.position.x===position.x)return {...w,settlement};
 return {...w,settlement,entities:{...w.entities,rowan:entity('rowan','citizen',position)}};
}
