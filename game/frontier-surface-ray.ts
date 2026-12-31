import type {Position} from '../packages/world-kernel/contracts.js';
/** Exact inverse of the WebGL vertex projection, including its focal constant.
 * Unlike voxel DDA this ray addresses the displayed triangle surface. */
export function frontierSurfaceRay(yaw:number,pitch:number,width:number,height:number,column:number,row:number):Position|undefined{
 if(![yaw,pitch,width,height,column,row].every(Number.isFinite)||width<=0||height<=0||column<0||column>width||row<0||row>height)return;
 const focal=1.856617647*height/2,u=(column-width/2)/focal,v=(row-height/2)/focal;
 const c=Math.cos(pitch),s=Math.sin(pitch),flat=c-v*s;
 const fx=-Math.cos(yaw),fz=-Math.sin(yaw);
 return {x:fx*flat-fz*u,y:-s-v*c,z:fz*flat+fx*u};
}
