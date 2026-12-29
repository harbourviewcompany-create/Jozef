import {validateTerrainIntent} from '../world-kernel/index.js';
import {protectedSite} from '../world-kernel/settlement.js';
import {site} from '../world-kernel/founding.js';
import type {ActorId,Material,Position,World,PhysicalWorld} from '../world-kernel/contracts.js';

// The same protection guard governs runtime command admission and projected
// placement readiness. Receipt replay bypass remains exclusively in Runtime.
export function assertTerrainProtection(w:World|PhysicalWorld,p:Position):void{
 if(!('entities' in w)||!w.beacon)return;
 const q=site(w.seed);
 if(protectedSite(w,p))throw Error('This ground supports the settlement');
 if(p.x===q.x&&p.z===q.z&&Math.abs(p.y-q.y)<=1)throw Error('The beacon stands here');
}
export type PlacementReadiness={ready:true}|{ready:false;reason:string};
// Use only on a selected target, never by scanning every tile per frame.
// The command gateway still performs all validation on current authority.
export function placementReadiness(w:PhysicalWorld,actor:ActorId,position:Position,material:Material):PlacementReadiness{
 try{
  assertTerrainProtection(w,position);
  validateTerrainIntent(w,{type:'build',actor,position,material});
  return {ready:true};
 }catch(error){
  return {ready:false,reason:error instanceof Error?error.message:'Placement unavailable'};
 }
}
