import type {Position} from '../packages/world-kernel/contracts.js';
export type RockMesh=Readonly<{id:string;position:Position;vertices:Float32Array}>;
// Actual submitted triangle positions, bounded to two rocks per 5x5 cell.
export function pickRock(meshes:readonly RockMesh[],origin:Position,ray:Position,limit:number,minDepth=0){
 let depth=limit,selected:RockMesh|undefined;
 for(const mesh of meshes){
  const t=triangleDepth(mesh.vertices,origin,ray,depth,minDepth);
  if(t!==undefined){depth=t;selected=mesh;}
 }
 return selected?{rock:selected.id,position:selected.position,adjacent:selected.position,depth}:undefined;
}
// Shared exact triangle intersection for submitted world resource geometry.
export function triangleDepth(v:Float32Array,origin:Position,ray:Position,limit:number,minDepth=0){
 let depth=limit;
  for(let i=0;i<v.length;i+=9){
   const ax=v[i]!,ay=v[i+1]!,az=v[i+2]!,ux=v[i+3]!-ax,uy=v[i+4]!-ay,uz=v[i+5]!-az,vx=v[i+6]!-ax,vy=v[i+7]!-ay,vz=v[i+8]!-az;
   const hx=ray.y*vz-ray.z*vy,hy=ray.z*vx-ray.x*vz,hz=ray.x*vy-ray.y*vx,det=ux*hx+uy*hy+uz*hz;
   if(Math.abs(det)<1e-10)continue;
   const sx=origin.x-ax,sy=origin.y-ay,sz=origin.z-az,u=(sx*hx+sy*hy+sz*hz)/det;
   if(u<0||u>1)continue;
   const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux,b=(ray.x*qx+ray.y*qy+ray.z*qz)/det;
   if(b<0||u+b>1)continue;
   const t=(vx*qx+vy*qy+vz*qz)/det;
   if(t>=minDepth&&t<depth)depth=t;
  }
 return depth<limit?depth:undefined;
}
