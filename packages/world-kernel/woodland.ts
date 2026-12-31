import type {ActorId,Command,PhysicalWorld,Position} from './contracts.js';
import {nextRevision,resourceQuantity} from './domain.js';
import {generatedElevation} from './geography.js';
import {supportsRootedVegetation} from './index.js';
import {interactionOrigin} from './locomotion.js';
export const WOODLAND_LIMIT=2048;
export function woodlandRandom(seed:number){let n=seed|0;return ()=>{n=Math.imul(n+0x6d2b79f5,1);let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
export function treeCellRandom(seed:number,cx:number,cz:number){return woodlandRandom((seed|0)^Math.imul(cx,0x9e3779b1)^Math.imul(cz,0x85ebca77));}
export function treeSlots(cell:()=>number,cx:number,cz:number){
 return Array.from({length:5},(_,slot)=>({id:[cx,cz,slot].join(','),x:cx*16+cell()*16,z:cz*16+cell()*16,h:3.2+cell()*4.6,variant:cell()}));
}
export function treeAddress(id:string):[number,number,number]|undefined{
 const [cx,cz,slot]=id.split(',').map(Number);
 if(cx===undefined||cz===undefined||slot===undefined||[cx,cz,slot].join(',')!==id||![cx,cz,slot].every(Number.isSafeInteger)||cx < -6250||cx>=6250||cz < -6250||cz>=6250||slot<0||slot>=5)return;
 return [cx,cz,slot];
}
export function canonicalTree(seed:number,id:string){
 const a=treeAddress(id);if(!a)return;
 const [cx,cz,slot]=a,t=treeSlots(treeCellRandom(seed,cx,cz),cx,cz)[slot]!;
 return Math.hypot(t.x,t.z)>=8?t:undefined;
}
function root(w:PhysicalWorld,t:{x:number;z:number}):Position{
 const x=Math.floor(t.x),z=Math.floor(t.z);return {x,y:generatedElevation(w.seed,x,z,2),z};
}
function distance(w:PhysicalWorld,actor:ActorId,t:{x:number;z:number}):number{
 const r=root(w,t),p=interactionOrigin(w,actor);
 return Math.abs(p.x-r.x)+Math.abs(p.z-r.z)+Math.abs(p.y-(r.y+1));
}
function reachable(w:PhysicalWorld,actor:ActorId,t:{id:string;x:number;z:number}):boolean{
 if(w.woodland?.harvested[t.id]!==undefined||distance(w,actor,t)>4||Math.hypot(t.x,t.z)<8)return false;
 const r=root(w,t);return supportsRootedVegetation(w,r.x,r.z,r.y);
}
export function nearestHarvestTree(w:PhysicalWorld,actor:ActorId):string|undefined{
 if(w.generator!==2||Object.keys(w.woodland?.harvested??{}).length>=WOODLAND_LIMIT)return;
 const p=interactionOrigin(w,actor);let best:string|undefined,min=Infinity;
 for(let cx=Math.max(-6250,Math.floor((p.x-4)/16));cx<=Math.min(6249,Math.floor((p.x+4)/16));cx++)
 for(let cz=Math.max(-6250,Math.floor((p.z-4)/16));cz<=Math.min(6249,Math.floor((p.z+4)/16));cz++)
 for(const t of treeSlots(treeCellRandom(w.seed,cx,cz),cx,cz)){
  const d=distance(w,actor,t);if(d<=min&&reachable(w,actor,t)&&(d<min||best===undefined||t.id<best)){min=d;best=t.id;}
 }
 return best;
}
export function harvestTree(w:PhysicalWorld,c:Extract<Command,{type:'harvest'}>):PhysicalWorld{
 if(w.generator!==2)throw Error('Wood harvesting requires Rolling Valley');
 const fingerprint=JSON.stringify([c.actor,c.type,c.tree,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fingerprint)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision)throw Error('Stale revision');
 const tree=canonicalTree(w.seed,c.tree);
 if(!tree||!reachable(w,c.actor,tree))throw Error('Tree unavailable or out of reach');
 const old=w.woodland,harvested=old?.harvested??{};
 if(Object.keys(harvested).length>=WOODLAND_LIMIT)throw Error('Woodland capacity exceeded');
 const wood=old?.wood??{p1:resourceQuantity(0),p2:resourceQuantity(0)};
 return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fingerprint},woodland:{version:1,harvested:{...harvested,[c.tree]:c.actor},wood:{...wood,[c.actor]:resourceQuantity(wood[c.actor]+1)}}};
}
