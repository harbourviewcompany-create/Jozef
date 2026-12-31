import type {ActorId,Command,PhysicalWorld,Position} from './contracts.js';
import {nextRevision,resourceQuantity} from './domain.js';
import {generatedElevation} from './geography.js';
import {supportsRootedVegetation} from './index.js';
import {interactionOrigin} from './locomotion.js';
import {treeCellRandom,treeSlots} from './woodland.js';
export const QUARRY_LIMIT=2048;
// Preserve the original decorative stream, including the color draw.
export function rockSlots(cell:()=>number,cx:number,cz:number){
 return Array.from({length:2},(_,slot)=>({id:[cx,cz,slot].join(','),x:cx*16+cell()*16,z:cz*16+cell()*16,size:.3+cell()*.65,color:.85+cell()*.3}));
}
export function rockAddress(id:string){
 const [cx,cz,slot]=id.split(',').map(Number);
 if(cx===undefined||cz===undefined||slot===undefined||[cx,cz,slot].join(',')!==id||![cx,cz,slot].every(Number.isSafeInteger)||cx< -6250||cx>=6250||cz< -6250||cz>=6250||slot<0||slot>=2)return;
 return [cx,cz,slot] as const;
}
export function canonicalRock(seed:number,id:string){
 const a=rockAddress(id);if(!a)return;
 const [cx,cz,slot]=a,cell=treeCellRandom(seed,cx,cz);treeSlots(cell,cx,cz);
 const rock=rockSlots(cell,cx,cz)[slot]!;
 return Math.hypot(rock.x,rock.z)>=8?rock:undefined;
}
export function rockRoot(w:PhysicalWorld,rock:{x:number;z:number}):Position{
 const x=Math.floor(rock.x),z=Math.floor(rock.z);return {x,y:generatedElevation(w.seed,x,z,2),z};
}
function distance(p:Position,root:Position){return Math.abs(p.x-root.x)+Math.abs(p.z-root.z)+Math.abs(p.y-root.y-1);}
export function validateStoneCollection(w:PhysicalWorld,actor:ActorId,id:string):Position{
 if(w.generator!==2)throw Error('Stone collection requires Rolling Valley');
 const rock=canonicalRock(w.seed,id);if(!rock||Object.hasOwn(w.quarried??{},id))throw Error('Stone already collected or unavailable');
 const root=rockRoot(w,rock),p=interactionOrigin(w,actor);
 if(distance(p,root)>4)throw Error('Stone out of reach');
 if(!supportsRootedVegetation(w,root.x,root.z,root.y))throw Error('Stone unavailable');
 if(Object.keys(w.quarried??{}).length>=QUARRY_LIMIT)throw Error('Quarry capacity exceeded');
 return root;
}
// Same deterministic regional stream and reach rule as exact scene picking.
// Bounded to at most four cells/eight candidates; never enumerate the world.
export function nearestCollectibleRock(w:PhysicalWorld,actor:ActorId):string|undefined{
 if(w.generator!==2||Object.keys(w.quarried??{}).length>=QUARRY_LIMIT)return;
 const p=interactionOrigin(w,actor);let best:string|undefined,min=Infinity;
 for(let cx=Math.max(-6250,Math.floor((p.x-4)/16));cx<=Math.min(6249,Math.floor((p.x+4)/16));cx++)
 for(let cz=Math.max(-6250,Math.floor((p.z-4)/16));cz<=Math.min(6249,Math.floor((p.z+4)/16));cz++){
  const cell=treeCellRandom(w.seed,cx,cz);treeSlots(cell,cx,cz);
  for(const rock of rockSlots(cell,cx,cz)){
   if(Math.hypot(rock.x,rock.z)<8||Object.hasOwn(w.quarried??{},rock.id))continue;
   const root=rockRoot(w,rock),d=distance(p,root);
   if(d>4||d>min||d===min&&best!==undefined&&rock.id>=best)continue;
   if(!supportsRootedVegetation(w,root.x,root.z,root.y))continue;
   min=d;best=rock.id;
  }
 }
 return best;
}
export function collectStone(w:PhysicalWorld,c:Extract<Command,{type:'collect-stone'}>):PhysicalWorld{
 const fingerprint=JSON.stringify([c.actor,c.type,c.rock,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fingerprint)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision)throw Error('Stale revision');
 validateStoneCollection(w,c.actor,c.rock);
 const stock=w.players[c.actor];
 return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fingerprint},quarried:{...w.quarried,[c.rock]:c.actor},players:{...w.players,[c.actor]:{...stock,stone:resourceQuantity(stock.stone+1)}}};
}
