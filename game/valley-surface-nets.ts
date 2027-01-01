import {writeVoxelColumn,VOXEL_AIR,VOXEL_DIRT} from '../packages/world-kernel/index.js';
import type {Position,TerrainReadModel} from '../packages/world-kernel/contracts.js';
import type {TerrainRegion} from './frontier-terrain.js';

const corners=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]] as const;
const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]] as const;
const axes=[[1,0,0],[0,1,0],[0,0,1]] as const;
// Fixed 256-case lookup, generated with the original edge order and Float64
// arithmetic. It is terrain-independent and never holds world data.
const dualOffsets=(()=>{
 const table=new Float64Array(256*3);
 for(let mask=1;mask<255;mask++){
  let x=0,y=0,z=0,n=0;
  for(const [a,b] of edges){
   if(((mask>>a)&1)===((mask>>b)&1))continue;
   const u=corners[a]!,v=corners[b]!;
   x+=(u[0]+v[0])/2;y+=(u[1]+v[1])/2;z+=(u[2]+v[2])/2;n++;
  }
  table[mask*3]=x/n;table[mask*3+1]=y/n;table[mask*3+2]=z/n;
 }
 return table;
})();
export const SURFACE_REGION_VERTEX_LIMIT=45000;
export type SurfaceFace={solid:Position;outward:Position};
export type SurfaceRegion=TerrainRegion&{
 /** One canonical crossing per quad, two successive triangles. Packed x/y/z
  * solid cell then axis*2 + (outward negative ? 1 : 0). */
 sources:Int32Array;
};
type Reserve=(bytes:number)=>()=>void;
type Point=[number,number,number];
/**
 * JW430 dual-grid Surface Nets, derived exclusively from canonical voxels.
 * Sample at voxel centers; a sign-changing edge owns a quad joining its four
 * incident dual cells. A one-cell halo on either side guarantees identical
 * vertices across all three region seams. No noise jitter, density authority,
 * inventory reward, or physics mutation. Source crossing survives smoothing
 * for a future explicit triangle interaction contract.
 * Region owners must release the returned backing; scratch is released here.
 */
export function valleySurfaceRegion(world:TerrainReadModel,min:Position,max:Position,
 reserveScratch:Reserve=()=>()=>{},admit?:(bytes:number)=>void,vertexLimit=SURFACE_REGION_VERTEX_LIMIT):SurfaceRegion{
 const sx=max.x-min.x+1,sy=max.y-min.y+1,sz=max.z-min.z+1;
 if(![min.x,min.y,min.z,max.x,max.y,max.z].every(Number.isSafeInteger)||
  sx<1||sx>16||sy<1||sy>25||sz<1||sz>16||
  [min.x,min.y,min.z].some(v=>v<=-100000)||[max.x,max.y,max.z].some(v=>v>=100000)||
  !Number.isSafeInteger(vertexLimit)||vertexLimit<0||vertexLimit>SURFACE_REGION_VERTEX_LIMIT)throw Error('Invalid surface region');
 const nx=sx+2,ny=sy+2,nz=sz+2,ox=min.x-1,oy=min.y-1,oz=min.z-1;
 const samples=nx*ny*nz,cells=(sx+1)*(sy+1)*(sz+1);
 // All typed scratch backing is admitted before allocation.
 const release=reserveScratch(samples+cells*13);
 try{
  const field=new Uint8Array(samples),dual=new Float32Array(cells*3),present=new Uint8Array(cells);
  const sample=(x:number,y:number,z:number)=>(x-ox)*nz*ny+(z-oz)*ny+y-oy;
  const cell=(x:number,y:number,z:number)=>((x-ox)*(sz+1)+(z-oz))*(sy+1)+y-oy;
  for(let x=ox;x<=max.x+1;x++)for(let z=oz;z<=max.z+1;z++)
   writeVoxelColumn(world,x,z,oy,max.y+1,field,sample(x,oy,z));
  const material=(x:number,y:number,z:number)=>field[sample(x,y,z)]!;
  const solid=(x:number,y:number,z:number)=>material(x,y,z)!==VOXEL_AIR;
  const xStride=nz*ny,zStride=ny,diag=xStride+zStride;
  // Eight fixed-stride loads instead of repeatedly translating coordinates.
  // Carry the lower plane mask to the next Y cell (four shared corners).
  const plane=(i:number)=>(field[i]!==VOXEL_AIR?1:0)|(field[i+xStride]!==VOXEL_AIR?2:0)|
   (field[i+zStride]!==VOXEL_AIR?16:0)|(field[i+diag]!==VOXEL_AIR?32:0);
  for(let x=ox;x<=max.x;x++)for(let z=oz;z<=max.z;z++){
   let offset=sample(x,oy,z),lower=plane(offset),i=cell(x,oy,z);
   for(let y=oy;y<=max.y;y++,i++,offset++){
    const upper=plane(offset+1),mask=lower|(upper<<2);lower=upper;
    if(mask===0||mask===255)continue;
    present[i]=1;const d=mask*3;
    dual[i*3]=x+.5+dualOffsets[d]!;dual[i*3+1]=y+.5+dualOffsets[d+1]!;dual[i*3+2]=z+.5+dualOffsets[d+2]!;
   }
  }
  // Count owned crossings first to admit final backing before allocation.
  let quads=0;
  for(let x=min.x;x<=max.x;x++)for(let z=min.z;z<=max.z;z++){
   let i=sample(x,min.y,z);
   for(let y=min.y;y<=max.y;y++,i++){
    const s=field[i]===VOXEL_AIR;
    if(s!==(field[i+xStride]===VOXEL_AIR))quads++;
    if(s!==(field[i+1]===VOXEL_AIR))quads++;
    if(s!==(field[i+zStride]===VOXEL_AIR))quads++;
   }
  }
  if(quads*6>vertexLimit)throw Error('Surface terrain geometry budget exceeded');
  const floats=quads*18;
  admit?.(floats*12+quads*16+(sx+1)*4);
  const positions=new Float32Array(floats),normals=new Float32Array(floats),colors=new Float32Array(floats),rows=new Uint32Array(sx+1),sources=new Int32Array(quads*4);
  let write=0,face=0;
  function vertex(p:Point):Point{
   const i=cell(...p);if(!present[i])throw Error('Missing dual surface vertex');
   return [dual[i*3]!,dual[i*3+1]!,dual[i*3+2]!];
  }
  function triangle(a:Point,b:Point,c:Point,soil:boolean,tone:number){
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz);
   if(!len)throw Error('Degenerate dual surface triangle');
   const n:Point=[nx/len,ny/len,nz/len];
   if(world.generator===2&&soil&&n[1]>.55){
    // World-space washes computed at mesh creation, constant over each face.
    const x=a[0],z=a[2],sun=.5+.26*Math.sin(x*.238+z*.131)+.22*Math.sin(z*.39-x*.106);
    const light=.96+.04*Math.sin(x*2.17+z*4.73);
    const red=(.133+.337*sun)*light,green=(.34+.219*sun)*light,blue=(.211-.112*sun)*light;
    for(const p of [a,b,c]){
     positions.set(p,write);normals.set(n,write);
     colors[write++]=red;colors[write++]=green;colors[write++]=blue;
    }
    return;
   }
   const color=soil?(n[1]>.55?[.35,.49,.19]:[.39,.27,.17]):[.42,.45,.44];
   for(const p of [a,b,c]){positions.set(p,write);normals.set(n,write);colors.set([color[0]!*tone,color[1]!*tone,color[2]!*tone],write);write+=3;}
  }
  for(let x=min.x;x<=max.x;x++){
   for(let z=min.z;z<=max.z;z++)for(let y=min.y;y<=max.y;y++){
    const s=solid(x,y,z);
    for(let axis=0;axis<3;axis++){
     const a=axes[axis]!,b=axes[(axis+1)%3]!,c=axes[(axis+2)%3]!;
     if(s===solid(x+a[0],y+a[1],z+a[2]))continue;
     const p:Point=[x,y,z];
     const q=vertex([x-b[0]-c[0],y-b[1]-c[1],z-b[2]-c[2]]);
     const r=vertex([x-c[0],y-c[1],z-c[2]]),t=vertex(p),u=vertex([x-b[0],y-b[1],z-b[2]]);
     const root:Point=s?p:[x+a[0],y+a[1],z+a[2]];
     sources.set([...root,axis*2+(s?0:1)],face*4);face++;
     const earth=material(...root)===VOXEL_DIRT,tone=.91+((Math.imul(root[0],73)^Math.imul(root[1],17)^Math.imul(root[2],31))&15)/15*.15;
     if(s){triangle(q,r,t,earth,tone);triangle(q,t,u,earth,tone);}
     else{triangle(q,t,r,earth,tone);triangle(q,u,t,earth,tone);}
    }
   }
   rows[x-min.x+1]=write;
  }
  if(write!==floats||face!==quads)throw Error('Surface terrain cardinality mismatch');
  return {mesh:{positions,normals,colors},rows,sources};
 }finally{release();}
}

export function surfaceFace(region:SurfaceRegion,triangle:number):SurfaceFace|undefined{
 if(!Number.isSafeInteger(triangle)||triangle<0||triangle>=region.mesh.positions.length/9)return;
 const i=Math.floor(triangle/2)*4,code=region.sources[i+3]!;
 const a=axes[Math.floor(code/2)];if(!a||code<0||code>5)return;
 const sign=code%2?-1:1;
 return {solid:{x:region.sources[i]!,y:region.sources[i+1]!,z:region.sources[i+2]!},outward:{x:a[0]*sign,y:a[1]*sign,z:a[2]*sign}};
}

export const SURFACE_RAY_LIMIT=12;
export type SurfaceHit=SurfaceFace&{point:Position;distance:number;triangle:number};
/** Read-only, bounded triangle picking against exactly the emitted mesh.
 * The caller still must prove the presented region generation and submit the
 * canonical source face through the existing reach/occupancy command checks.
 * Do not use this visual hit as physical collision authority. */
export function pickValleySurface(region:SurfaceRegion,origin:Position,direction:Position,maxDistance=8):SurfaceHit|undefined{
 const length=Math.hypot(direction.x,direction.y,direction.z);
 if(![origin.x,origin.y,origin.z,direction.x,direction.y,direction.z,maxDistance].every(Number.isFinite)||
  !Number.isFinite(length)||length<1e-9||maxDistance<=0||maxDistance>SURFACE_RAY_LIMIT)return;
 const x=direction.x/length,y=direction.y/length,z=direction.z/length;
 const vertices=region.mesh.positions;
 if(vertices.length%18!==0||vertices.length/3>SURFACE_REGION_VERTEX_LIMIT||region.sources.length!==vertices.length/18*4)return;
 let best=Infinity,selected=-1;
 for(let i=0;i<vertices.length;i+=9){
  const ax=vertices[i]!,ay=vertices[i+1]!,az=vertices[i+2]!;
  const ux=vertices[i+3]!-ax,uy=vertices[i+4]!-ay,uz=vertices[i+5]!-az;
  const vx=vertices[i+6]!-ax,vy=vertices[i+7]!-ay,vz=vertices[i+8]!-az;
  const hx=y*vz-z*vy,hy=z*vx-x*vz,hz=x*vy-y*vx,det=ux*hx+uy*hy+uz*hz;
  if(Math.abs(det)<1e-10)continue;
  const sx=origin.x-ax,sy=origin.y-ay,sz=origin.z-az,u=(sx*hx+sy*hy+sz*hz)/det;
  if(u<0||u>1)continue;
  const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux,v=(x*qx+y*qy+z*qz)/det;
  if(v<0||u+v>1)continue;
  const t=(vx*qx+vy*qy+vz*qz)/det;
  if(t>=0&&t<=maxDistance&&t<best){best=t;selected=i/9;}
 }
 if(selected<0)return;
 const source=surfaceFace(region,selected);if(!source)return;
 return {...source,triangle:selected,distance:best,point:{x:origin.x+x*best,y:origin.y+y*best,z:origin.z+z*best}};
}
