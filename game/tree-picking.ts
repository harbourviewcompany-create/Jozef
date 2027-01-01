import type {Position} from '../packages/world-kernel/contracts.js';
import {treePickVertices} from './frontier-assets.js';
import {triangleDepth} from './rock-picking.js';
export type TreePick=Readonly<{id:string;x:number;y:number;z:number;h:number;variant:number;grove?:boolean}>;
// Conservative broad phase: original pines and birches fit these extents.
// Only an exact rendered triangle may authorize a scene selection.
function intersects(t:TreePick,o:Position,r:Position,limit:number,minDepth:number){
 let lo=minDepth,hi=limit;
 // Small absolute margin covers Float32 rounding at world-coordinate extrema.
 const radius=t.h*.4+.02;
 for(const [origin,d,min,max] of [[o.x,r.x,t.x-radius,t.x+radius],[o.y,r.y,t.y-.02,t.y+t.h*1.12+.02],[o.z,r.z,t.z-radius,t.z+radius]] as const){
  if(Math.abs(d)<1e-10){if(origin<min||origin>max)return false;continue;}
  const a=(min-origin)/d,b=(max-origin)/d;
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return false;
 }
 return true;
}
// At most five tree slots per 25 cells; no duplicated persistent tree mesh.
export function pickTree(trees:readonly TreePick[],origin:Position,ray:Position,limit:number,minDepth=0){
 let depth=limit,selected:TreePick|undefined;
 for(const t of trees){
  if(!intersects(t,origin,ray,depth,minDepth))continue;
  const hit=triangleDepth(treePickVertices(t),origin,ray,depth,minDepth);
  if(hit!==undefined){depth=hit;selected=t;}
 }
 if(!selected)return;
 const position={x:Math.floor(selected.x),y:selected.y-1,z:Math.floor(selected.z)};
 return {tree:selected.id,position,adjacent:position,depth};
}
