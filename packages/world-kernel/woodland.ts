import type {ActorId,Command,PhysicalWorld,Position,Woodland} from './contracts.js';
import {nextRevision,resourceQuantity,tick} from './domain.js';
import {generatedElevation} from './geography.js';
import {supportsRootedVegetation} from './index.js';
import {interactionOrigin} from './locomotion.js';
export const WOODLAND_LIMIT=2048;
// 30 seconds of active canonical simulation (not wall time).
export const REGROW_TICKS=600;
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
// Direct scene selection and the renewable reducer share this exact admission.
export function validateTreeHarvest(w:PhysicalWorld,actor:ActorId,id:string){
 if(w.generator!==2)throw Error('Wood harvesting requires Rolling Valley');
 const tree=canonicalTree(w.seed,id);
 if(!tree||!reachable(w,actor,tree))throw Error('Tree unavailable or out of reach');
 if(Object.keys(w.woodland?.harvested??{}).length>=WOODLAND_LIMIT)throw Error('Woodland capacity exceeded');
 return {tree,position:root(w,tree)};
}
export function nearestHarvestTree(w:PhysicalWorld,actor:ActorId):string|undefined{
 if(w.generator!==2||Object.keys(w.woodland?.harvested??{}).length>=WOODLAND_LIMIT)return;
 const p=interactionOrigin(w,actor);let best:string|undefined,min=Infinity;
 for(let cx=Math.max(-6250,Math.floor((p.x-4)/16));cx<=Math.min(6249,Math.floor((p.x+4)/16));cx++)
 for(let cz=Math.max(-6250,Math.floor((p.z-4)/16));cz<=Math.min(6249,Math.floor((p.z+4)/16));cz++)
 for(const t of treeSlots(treeCellRandom(w.seed,cx,cz),cx,cz)){
  // The exact same admission as reachable(), but compute the generated
  // root and player origin once per candidate rather than three times.
  if(w.woodland?.harvested[t.id]!==undefined||Math.hypot(t.x,t.z)<8)continue;
  const r=root(w,t),d=Math.abs(p.x-r.x)+Math.abs(p.z-r.z)+Math.abs(p.y-(r.y+1));
  if(d>4||d>min||d===min&&best!==undefined&&t.id>=best)continue;
  if(!supportsRootedVegetation(w,r.x,r.z,r.y))continue;
  min=d;best=t.id;
 }
 return best;
}
export function harvestTree(w:PhysicalWorld,c:Extract<Command,{type:'harvest'}>):PhysicalWorld{
 if(w.generator!==2)throw Error('Wood harvesting requires Rolling Valley');
 const fingerprint=JSON.stringify([c.actor,c.type,c.tree,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fingerprint)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision)throw Error('Stale revision');
 if(w.woodland?.version===2)throw Error('Legacy harvest requires woodland version 1');
 const tree=canonicalTree(w.seed,c.tree);
 if(!tree||!reachable(w,c.actor,tree))throw Error('Tree unavailable or out of reach');
 const old=w.woodland,harvested=old?.harvested??{};
 if(Object.keys(harvested).length>=WOODLAND_LIMIT)throw Error('Woodland capacity exceeded');
 const wood=old?.wood??{p1:resourceQuantity(0),p2:resourceQuantity(0)};
 return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fingerprint},woodland:{version:1,harvested:{...harvested,[c.tree]:c.actor},wood:{...wood,[c.actor]:resourceQuantity(wood[c.actor]+1)}}};
}

// Explicit command versioning keeps every historical version-1 replay exact.
// Migration starts the same deterministic growth period for previous stumps.
type Renewable=Extract<Woodland,{version:2}>;
// The presence of an actor's counter means the stone hatchet is crafted and
// automatically equipped for chopping. Its value is the lifetime bonus wood.
export function hasHatchet(w:PhysicalWorld,actor:ActorId):boolean{
 return w.woodland?.version===2&&w.woodland.hatchets?.[actor]!==undefined;
}
export function canCraftHatchet(w:PhysicalWorld,actor:ActorId):boolean{
 return w.generator===2&&w.woodland?.version===2&&!hasHatchet(w,actor)&&w.woodland.wood[actor]>=1&&w.players[actor].stone>=1;
}
export function craftHatchet(w:PhysicalWorld,c:Extract<Command,{type:'craft-hatchet'}>):PhysicalWorld{
 const fingerprint=JSON.stringify([c.actor,c.type,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fingerprint)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision)throw Error('Stale revision');
 if(!canCraftHatchet(w,c.actor)||w.woodland?.version!==2)throw Error('Need 1 wood and 1 stone; hatchet must not already exist');
 const stock=w.players[c.actor],woodland=w.woodland;
 return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fingerprint},
  players:{...w.players,[c.actor]:{...stock,stone:resourceQuantity(stock.stone-1)}},
  woodland:{...woodland,wood:{...woodland.wood,[c.actor]:resourceQuantity(woodland.wood[c.actor]-1)},hatchets:{...woodland.hatchets,[c.actor]:resourceQuantity(0)}}};
}
function activate(w:PhysicalWorld):Renewable{
 const old=w.woodland;
 if(old?.version===2)return old;
 const harvested=old?.harvested??{},wood=old?.wood??{p1:resourceQuantity(0),p2:resourceQuantity(0)};
 const ids=Object.keys(harvested),due=ids.length?tick(w.clock+REGROW_TICKS):null;
 return {version:2,harvested,wood,regrowAt:due===null?{}:Object.fromEntries(ids.map(id=>[id,due])),nextRegrowth:due};
}
export function renewableWoodland(w:PhysicalWorld,c:Extract<Command,{type:'harvest-renewable'|'renew-woodland'|'chop-hatchet'}>):PhysicalWorld{
 if(w.generator!==2)throw Error('Wood harvesting requires Rolling Valley');
 const fingerprint=JSON.stringify(c.type!=='renew-woodland'?[c.actor,c.type,c.tree,c.revision]:[c.actor,c.type,c.revision]);
 if(Object.hasOwn(w.receipts,c.id)){if(w.receipts[c.id]!==fingerprint)throw Error('Command ID conflict');return w;}
 if(c.revision!==w.revision)throw Error('Stale revision');
 let woodland=activate(w);
 if(c.type==='renew-woodland'){
  if(w.woodland?.version!==1)throw Error('No legacy woodland to renew');
 }else{
  const bonus=c.type==='chop-hatchet';
  if(bonus&&!hasHatchet(w,c.actor))throw Error('Craft a stone hatchet first');
  validateTreeHarvest(w,c.actor,c.tree);
  const due=tick(w.clock+REGROW_TICKS);
  woodland={...woodland,harvested:{...woodland.harvested,[c.tree]:c.actor},wood:{...woodland.wood,[c.actor]:resourceQuantity(woodland.wood[c.actor]+(bonus?2:1))},regrowAt:{...woodland.regrowAt,[c.tree]:due},nextRegrowth:woodland.nextRegrowth??due,...(bonus?{hatchets:{...woodland.hatchets,[c.actor]:resourceQuantity((woodland.hatchets?.[c.actor]??0)+1)}}:{})};
 }
 return {...w,revision:nextRevision(w.revision),receipts:{...w.receipts,[c.id]:fingerprint},woodland};
}
// Constant-time idle path; scan only the bounded active set when its earliest
// deadline is reached. Terrain still decides whether a mature tree is visible.
export function regrowWoodland(w:PhysicalWorld):PhysicalWorld{
 const old=w.woodland;
 if(old?.version!==2||old.nextRegrowth===null||w.clock<old.nextRegrowth)return w;
 const harvested={...old.harvested},regrowAt={...old.regrowAt};let nextRegrowth:Renewable['nextRegrowth']=null;
 for(const [id,due] of Object.entries(regrowAt)){
  if(due<=w.clock){delete harvested[id];delete regrowAt[id];}
  else if(nextRegrowth===null||due<nextRegrowth)nextRegrowth=due;
 }
 return {...w,woodland:{...old,harvested,regrowAt,nextRegrowth}};
}
