import {barley} from '../packages/world-kernel/content.js';
import type {PhysicalWorld} from '../packages/world-kernel/contracts.js';

// Derive appearance from the saved simulation clock. No animation timers.
export function settlementStage(world:PhysicalWorld,id:string,reduced:boolean){
 const s=world.settlement;
 if(!s)return 4;
 if(id==='cottage'&&!reduced&&s.plan==='cottage')
  return Math.max(0,Math.min(4,Math.floor((world.clock-s.founded)/5)));
 if(id==='barley'&&s.grain<barley.capacity)
  return Math.min(4,Math.floor(5*s.progress/barley.ticks));
 return 4;
}
