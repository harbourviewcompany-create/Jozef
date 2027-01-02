import type {PhysicalWorld,Position} from './contracts.js';
import {plot} from './settlement.js';
import {generatedElevation} from './geography.js';
import {supportsRootedVegetation,voxel} from './index.js';

// A fixed, bounded set of five lanes south of the cottage. No mutable animal
// entity store, world search, pathfinding worker or new simulation clock.
// Cache only original-ground connectivity, invalidated by immutable terrain.
type Route=Readonly<{start:Position;end:Position}>;
const terrainRoutes=new WeakMap<object,{seed:number;routes:Map<number,Route|null>}>();
export function pastureRoute(w:PhysicalWorld,lane:number):Route|null{
 if(w.generator!==2||!Number.isInteger(lane)||lane< -2||lane>2)return null;
 const source=w.version===2?w.chunks:w.edits;
 let cache=terrainRoutes.get(source);
 if(!cache||cache.seed!==w.seed){cache={seed:w.seed,routes:new Map()};terrainRoutes.set(source,cache);}
 const routes=cache.routes;
 if(routes.has(lane))return routes.get(lane)??null;
 const x=plot(w.seed,'cottage').x+lane,first=Math.abs(lane)===2?3:2;
 function find(first:number,last:number,reserve=false):Route|null{
 let start:Position|undefined,end:Position|undefined,best:Route|null=null;
 // Prefer the longest contiguous supported same-height run; ties keep the
 // nearest to the cottage. A slope or edited column splits a run instead
 // of allowing a goat to float through it. Four columns per lane maximum.
 for(let z=first;z<=last;z++){
  const y=generatedElevation(w.seed,x,z,2)+1;
  if(!supportsRootedVegetation(w,x,z,y-1)||(reserve&&voxel(w,{x,y:y+1,z})!==null)){start=undefined;end=undefined;continue;}
  const p={x,y,z};
  if(!start||!end||y!==end.y){start=p;end=p;}else end=p;
  if(!best||end.z-start.z>best.end.z-best.start.z)best={start,end};
 }
 return best;
 }
 // Keep every existing usable primary route. Only a fully obstructed lane
 // relocates to its own three-column refuge, never through an obstacle.
 const best=find(first,5)??find(6,8,true);
 const route=best?Object.freeze({start:Object.freeze(best.start),end:Object.freeze(best.end)}):null;
 routes.set(lane,route);
 return route;
}
export type PasturePose=Readonly<{position:Position;activity:'grazing'|'standing'|'resting'}>;
// Quarter-cycle dwell / outward walk / dwell / return. The authoritative
// active clock drives translation. The feed duration is a multiple of the
// walk period, so freezing at the feed tick resumes at the identical pose
// on milk/egg completion, even after reload or suspended simulation.
export function pasturePose(w:PhysicalWorld,lane:number,period:number,productionTicks:number,ready:number|null):PasturePose|null{
 if(!Number.isSafeInteger(period)||period<=0||period%4||!Number.isSafeInteger(productionTicks)||productionTicks<=0||productionTicks%period||ready!==null&&(!Number.isSafeInteger(ready)||ready<productionTicks))return null;
 const route=pastureRoute(w,lane);if(!route)return null;
 const time=ready!==null?ready-productionTicks:w.clock;
 const phase=((time%period+(lane+2)*17)%period+period)%period,quarter=period/4;
 const t=phase<quarter?0:phase<2*quarter?(phase-quarter)/quarter:phase<3*quarter?1:(period-phase)/quarter;
 const moving=route.start.z!==route.end.z&&((phase>quarter&&phase<2*quarter)||phase>3*quarter);
 // Fractional coordinates stay on the proven same-height contiguous run.
 // Integer terrain addresses are never passed a fractional coordinate.
 return {position:{x:route.start.x,y:route.start.y,z:route.start.z+(route.end.z-route.start.z)*t},activity:ready!==null?'resting':moving?'grazing':'standing'};
}
