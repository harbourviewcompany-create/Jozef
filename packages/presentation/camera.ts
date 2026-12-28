import {voxel} from '../world-kernel/index.js';
import type {TerrainReadModel,Position} from '../world-kernel/contracts.js';

// One generation of the bounded terrain lookup table belongs to exactly one
// camera lens. The current lens may borrow storage; old lenses cannot read
// data from a later camera/world or retain the backing after disposal.
export const RAY_SAMPLE_BYTES=32**3;
export class RaySampleCache {
 private bytes:Uint8Array|undefined=new Uint8Array(RAY_SAMPLE_BYTES);
 private generation=0;
 begin(){
  if(!this.bytes)throw Error('Ray sample cache disposed');
  this.invalidate();this.bytes.fill(0);return this.generation;
 }
 invalidate(){if(this.generation>=Number.MAX_SAFE_INTEGER)throw Error('Ray sample generation exhausted');this.generation++;}
 current(generation:number){return generation===this.generation?this.bytes:undefined;}
 dispose(){this.bytes=undefined;}
}

// Coordinates in the 800 by 544 logical canvas. Both picking and rasterization
// traverse the same voxel faces. The eye is inside the two-cell player volume.
export function camera(world:TerrainReadModel,p:Position,yaw:number,pitch:number,width=800,height=544,samples?:RaySampleCache){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Invalid camera viewport');
 const fx=-Math.cos(yaw),fz=-Math.sin(yaw),rx=-fz,rz=fx;
 const c=Math.cos(pitch),s=Math.sin(pitch),focal=505*height/544;
 const cacheOwner=samples??new RaySampleCache(),generation=cacheOwner.begin();
 // All traversals are bounded to twelve world blocks plus the adjacent grass
 // sample. Interior rays cannot cross the world edge; avoid three abs calls
 // and a max on every DDA step while keeping the exact boundary behavior.
 const interior=Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))<=99984;
 function sample(cache:Uint8Array,x:number,y:number,z:number){
  if(!interior&&Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>100000)return 1;
  const i=((x&31)<<10)|((y&31)<<5)|(z&31);
  const known=cache[i];
  if(known)return known;
  const m=voxel(world,{x,y,z});
  return cache[i]=m===null?1:m==='dirt'?2:3;
 }
 const ox=p.x+.5,oy=p.y+1.62,oz=p.z+.5;
 const originX=Math.floor(ox),originY=Math.floor(oy),originZ=Math.floor(oz);
 type MutablePoint={x:number;y:number;z:number};
 type Hit={position:MutablePoint;adjacent:MutablePoint;depth:number;shade:number;color:number};
 function cast(column:number,row:number,out?:Hit):Hit|undefined{
  const cache=cacheOwner.current(generation);if(!cache)return;
  const u=(column-width/2)/focal,v=(row-height/2)/focal,flat=c-v*s;
  return castDirection(cache,fx*flat+rx*u,-s-v*c,fz*flat+rz*u,out,false);
 }
 function castDirection(cache:Uint8Array,dx:number,dy:number,dz:number,out:Hit|undefined,deferFar:boolean):Hit|undefined{
  const sx=dx<0?-1:1,sy=dy<0?-1:1,sz=dz<0?-1:1;
  const ax=1/Math.abs(dx),ay=1/Math.abs(dy),az=1/Math.abs(dz);
  let x=originX,y=originY,z=originZ;
  let tx=dx===0?Infinity:(sx>0?x+1-ox:ox-x)*ax,ty=dy===0?Infinity:(sy>0?y+1-oy:oy-y)*ay,tz=dz===0?Infinity:(sz>0?z+1-oz:oz-z)*az;
  // A ray with maximum component m has length <= sqrt(3)*m < 2*m.
  // 6/m lies strictly inside the original 12-unit sphere, with a wide
  // float64 margin. Most nearby rays hit before this bound; lazily compute
  // the identical Math.hypot cutoff for every ray that approaches it.
  const maxComponent=deferFar?Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz)):0;
  const canDefer=deferFar&&Number.isFinite(maxComponent)&&maxComponent>=1e-100&&maxComponent<=1e100;
  const safeFar=canDefer?6/maxComponent:-Infinity;
  let far=canDefer?undefined:12/Math.hypot(dx,dy,dz);
  for(let i=0;i<32;i++){
   const depth=Math.min(tx,ty,tz);
   if(depth>safeFar){far??=12/Math.hypot(dx,dy,dz);if(depth>far)return;}
   const a=x,b=y,d=z;
   if(tx===depth){x+=sx;tx+=ax;}
   else if(ty===depth){y+=sy;ty+=ay;}
   else{z+=sz;tz+=az;}
   const m=sample(cache,x,y,z);
   if(m===1)continue;
   const top=b>y,grass=m===2&&sample(cache,x,y+1,z)===1;
   const h=p.y+1.62+depth*dy-y;
   const uFace=a!==x?p.z+.5+depth*dz-z:p.x+.5+depth*dx-x;
   const vFace=b!==y?p.z+.5+depth*dz-z:h;
   const seed=(x*73+y*31+z*53)|0;
   const grain=(Math.floor(uFace*12)*43^Math.floor(vFace*12)*29^seed)&15;
   const shade=(top?1:b<y?.45:a!==x?.82:.68)*(grain===0?1.14:.91+grain*.009)*
    (Math.min(uFace,1-uFace,vFace,1-vFace)<.018?.83:1);
   const color=m===3?0x68869a:grass&&(top||h>.83)?(grain<4?0xb4bd62:0x91ae59):0xb87850;
   if(out){out.position.x=x;out.position.y=y;out.position.z=z;out.adjacent.x=a;out.adjacent.y=b;out.adjacent.z=d;out.depth=depth;out.shade=shade;out.color=color;return out;}
   return {position:{x,y,z},adjacent:{x:a,y:b,z:d},depth,shade,color};
  }
  return;
 }
 // Raster and picking share the exact DDA, material, lighting and face
 // selection. Borrow the generation once for this synchronous write; no
 // new per-pixel arrays or buffers, and no stale generation can mutate output.
 function rasterize(columns:number,rows:number,pixels:Uint8ClampedArray,depths:Float32Array):number{
  const cache=cacheOwner.current(generation);if(!cache)throw Error('Stale raster lens');
  if(!Number.isSafeInteger(columns)||!Number.isSafeInteger(rows)||columns<1||rows<1||columns>400||rows>400||pixels.length!==columns*rows*4||depths.length!==columns*rows)throw Error('Invalid raster buffers');
  const hitBuffer:Hit={position:{x:0,y:0,z:0},adjacent:{x:0,y:0,z:0},depth:0,shade:0,color:0};
  let firstOpaqueRow=0;
  for(let j=0;j<rows;j++){
   const row=(j+.5)*height/rows,v=(row-height/2)/focal,flat=c-v*s;
   const baseX=fx*flat,baseZ=fz*flat,dy=-s-v*c;
   let rowOpaque=true;
   for(let i=0;i<columns;i++){
    const column=(i+.5)*width/columns,u=(column-width/2)/focal;
    const hit=castDirection(cache,baseX+rx*u,dy,baseZ+rz*u,hitBuffer,true);
    const index=j*columns+i,k=index*4;
    depths[index]=hit?.depth??Infinity;
    if(!hit){pixels[k+3]=0;rowOpaque=false;continue;}
    const fog=Math.min(.85,(hit.depth/13)**2),light=hit.shade*(1-fog);
    pixels[k]=(hit.color>>16)*light+166*fog;
    pixels[k+1]=((hit.color>>8)&255)*light+192*fog;
    pixels[k+2]=(hit.color&255)*light+175*fog;
    pixels[k+3]=255;
   }
   if(!rowOpaque)firstOpaqueRow=j+1;
  }
  return firstOpaqueRow;
 }
 function project(q:Position){
  if(!cacheOwner.current(generation))return;
  const x=q.x-p.x,z=q.z-p.z,y=q.y-p.y-1.62;
  const along=x*fx+z*fz,depth=along*c-y*s;
  if(depth<.35||Math.hypot(x,y,z)>12)return;
  const scale=focal/depth;
  return {x:width/2+scale*(x*rx+z*rz),y:height/2-scale*(along*s+y*c),depth,scale};
 }
 return {cast,project,rasterize};
}
