import {hasHatchet,validateTreeHarvest} from '../packages/world-kernel/woodland.js';
import {validateStoneCollection} from '../packages/world-kernel/quarry.js';
import {interactionOrigin} from '../packages/world-kernel/locomotion.js';
import {validateTerrainIntent} from '../packages/world-kernel/index.js';
import {assertTerrainProtection} from '../packages/runtime/terrain-preflight.js';
import type {ActorId,PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import type {TerrainTool} from './terrain-inventory.js';
export type TerrainHit=Readonly<{position:Position;adjacent:Position;rock?:string;tree?:string}>;
export type AimView=Readonly<{yaw:number;pitch:number;width:number;height:number}>;
export type AimSelection=Readonly<{actor:ActorId;revision:number;origin:Position;tool:TerrainTool;view:AimView;position:Position;label:string;rock?:string;tree?:string}>;
const same=(a:Position,b:Position)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
const materialName=(m:'dirt'|'stone')=>m==='dirt'?'earth':'stone';
export function aimedTerrain(w:PhysicalWorld,actor:ActorId,tool:TerrainTool,view:AimView,hit:TerrainHit|undefined):{label:string;selection?:AimSelection}{
 if(!hit)return {label:'Aim at terrain'};
 if(hit.tree!==undefined){
  if(tool!=='mine')return {label:'Select Mine to chop wood'};
  if(w.woodland?.version===1)return {label:'Renew forest growth first'};
  try{
   const {tree,position}=validateTreeHarvest(w,actor,hit.tree);
   const label='Chop '+(tree.variant>.78?'birch':'pine')+' (+'+(hasHatchet(w,actor)?2:1)+' wood)';
   return {label,selection:{actor,revision:w.revision,origin:{...interactionOrigin(w,actor)},view:{...view},tool,position,label,tree:hit.tree}};
  }catch(error){return {label:error instanceof Error?error.message:'Tree unavailable'};}
 }
 if(hit.rock!==undefined){
  if(tool!=='mine')return {label:'Select Mine to collect stone'};
  try{const position=validateStoneCollection(w,actor,hit.rock),label='Collect stone';
   return {label,selection:{actor,revision:w.revision,origin:{...interactionOrigin(w,actor)},view:{...view},tool,position,label,rock:hit.rock}};
  }catch(error){return {label:error instanceof Error?error.message:'Stone unavailable'};}
 }
 const position=tool==='mine'?hit.position:hit.adjacent;
 try{
  assertTerrainProtection(w,position);
  const material=validateTerrainIntent(w,tool==='mine'?{type:'mine',actor,position}:{type:'build',actor,position,material:tool});
  const label=(tool==='mine'?'Mine ':'Place ')+materialName(material);
  return {label,selection:{actor,revision:w.revision,origin:{...interactionOrigin(w,actor)},view:{...view},tool,position:{...position},label}};
 }catch(error){
  const reason=error instanceof Error?error.message:'Unavailable';
  return {label:reason==='Invalid action'?(tool==='mine'?'Aim at terrain':'Cannot place here'):reason};
 }
}
export function sameAim(a:AimSelection|undefined,b:AimSelection|undefined):boolean{
 return !!a&&!!b&&a.actor===b.actor&&a.revision===b.revision&&a.tool===b.tool&&a.rock===b.rock&&a.tree===b.tree&&same(a.origin,b.origin)&&same(a.position,b.position)&&a.view.yaw===b.view.yaw&&a.view.pitch===b.view.pitch&&a.view.width===b.view.width&&a.view.height===b.view.height;
}
// Cheap context check during idle presentation. Actual ray and command rules
// are still rechecked on activation, not inferred from this context alone.
export function aimContextCurrent(w:PhysicalWorld,actor:ActorId,tool:TerrainTool,view:AimView,selected:AimSelection):boolean{
 return selected.actor===actor&&selected.revision===w.revision&&selected.tool===tool&&same(selected.origin,interactionOrigin(w,actor))&&selected.view.yaw===view.yaw&&selected.view.pitch===view.pitch&&selected.view.width===view.width&&selected.view.height===view.height;
}
// Rendered aim is a selection, not authorization. Recheck the current ray
// and current command rules before using it; never substitute a new target.
export function resolveAim(w:PhysicalWorld,actor:ActorId,tool:TerrainTool,view:AimView,hit:TerrainHit|undefined,selected:AimSelection){
 const current=aimedTerrain(w,actor,tool,view,hit).selection;
 return sameAim(current,selected)?current?.position:undefined;
}
