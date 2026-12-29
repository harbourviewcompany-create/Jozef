import type {Position} from '../packages/world-kernel/contracts.js';
import type {Blueprint} from '../packages/world-kernel/content.js';

export function missingMaterials(cost:Blueprint['cost'],stock:Blueprint['cost']):string {
 return (['dirt','stone','grain'] as const).map(key=>{
  const count=Math.max(0,cost[key]-stock[key]);
  return count?count+' '+({dirt:'earth',stone:'stone',grain:'barley'}[key]):'';
 }).filter(Boolean).join(' and ');
}
export function valleyDirection(p:Position,target:Position):string {
 const dx=target.x-p.x,dz=target.z-p.z,dy=target.y-p.y;
 const parts:string[]=[];
 if(dx)parts.push(Math.abs(dx)+(dx<0?' west':' east'));
 if(dz)parts.push(Math.abs(dz)+(dz<0?' north':' south'));
 if(dy)parts.push(Math.abs(dy)+(dy<0?' down':' up'));
 return parts.join(' · ')||'At the marker';
}
