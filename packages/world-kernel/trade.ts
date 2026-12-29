import {barley,caravan} from './content.js';
import {nextRevision,resourceQuantity,tick} from './domain.js';
import {entity} from './entities.js';
import {nearby,site} from './founding.js';
import {voxel} from './index.js';
import {villagePosition,farmerPosition} from './settlement.js';
import type {PhysicalWorld,Command,Settlement,Position} from './contracts.js';

export function marketSite(seed:number){
 return villagePosition(seed,site(seed).x-7);
}
export function marketObstruction(w:PhysicalWorld):Position|undefined{
 const stall=marketSite(w.seed);
 return !voxel(w,{...stall,y:stall.y-1})||voxel(w,stall)||voxel(w,{...stall,y:stall.y+1})?stall:undefined;
}
export function trade(w:PhysicalWorld,c:Extract<Command,{type:'trade'}>):PhysicalWorld{
 const fp=JSON.stringify(['trade',c.actor,c.offer,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){
  if(w.receipts[c.id]!==fp)throw Error('Command ID conflict');
  return w;
 }
 if(c.revision!==w.revision)throw Error('Stale trade');
 const village=w.settlement,position=w.entities[c.actor].position;
 if(village?.plan!=='feast')throw Error('Bake bread before opening the road');
 const stall=marketSite(w.seed);
 const next={...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fp}};
 if(c.offer==='invite'){
  if(village.market||!nearby(position,site(w.seed)))throw Error('Invitation unavailable');
  if(marketObstruction(w))
   throw Error('Restore the trading site at x '+stall.x+', ground y '+(stall.y-1));
  return {...next,entities:{...w.entities,mira:entity('mira','citizen',stall)},
   settlement:{...village,market:{version:1,arrived:w.clock,stone:resourceQuantity(caravan.stone),grain:resourceQuantity(0)}}};
 }
 const market=village.market;
 if(!market||!nearby(position,stall))throw Error('Walk closer to Mira');
 const delta=c.offer==='buy'?1:-1,cost=delta*caravan.barleyPerStone;
 const stock=w.players[c.actor];
 if(market.stone<delta||market.grain+cost<0||stock.stone+delta<0||
    village.grain<cost||village.grain-cost>barley.capacity)throw Error('Trade unavailable');
 const settlement:Settlement={...village,grain:resourceQuantity(village.grain-cost),
  market:{...market,stone:resourceQuantity(market.stone-delta),grain:resourceQuantity(market.grain+cost)}};
 // Selling into the last granary slot ends the current growth cycle.
 const full=settlement.grain===barley.capacity;
 const updated=full?{...settlement,progress:tick(0)}:settlement;
 return {...next,settlement:updated,
  entities:full?{...w.entities,rowan:entity('rowan','citizen',farmerPosition(w.seed,updated))}:w.entities,
  players:{...w.players,[c.actor]:{...stock,stone:resourceQuantity(stock.stone+delta)}}};
}
