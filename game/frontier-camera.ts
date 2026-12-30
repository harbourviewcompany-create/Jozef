import {voxel} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';

// Capacity matches the versioned decor generator: 136 trees + 52 boulders.
// Bounds use the actual Float32 geometry; they are visual occluders, NOT
// simulation collision, resources, or independent terrain authority.
export const MAX_CAMERA_OCCLUDERS=188;
export const CAMERA_OCCLUDER_BYTES=MAX_CAMERA_OCCLUDERS*6*Float32Array.BYTES_PER_ELEMENT;
const MARGIN=.18, RETREAT=.025, MIN_FRACTION=.04;
const FOCUS_HEIGHT=1.45;
export type FrontierArm='standard'|'explore'|'overlook';
const arms={standard:{distance:7.5,lift:2.2},explore:{distance:6.4,lift:2.7},overlook:{distance:11,lift:6.2}} as const;
export type CameraSolution={eye:Position;fraction:number;terrainBlocked:boolean;decorBlocked:boolean;anchorObstructed:boolean;clearanceLimited:boolean;voxelQueries:number};

function entry(ox:number,oy:number,oz:number,dx:number,dy:number,dz:number,minX:number,minY:number,minZ:number,maxX:number,maxY:number,maxZ:number,margin:number){
 let lo=0,hi=1;
 minX-=margin;minY-=margin;minZ-=margin;maxX+=margin;maxY+=margin;maxZ+=margin;
 if(dx===0){if(ox<minX||ox>maxX)return Infinity;}else{const a=(minX-ox)/dx,b=(maxX-ox)/dx;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return Infinity;}
 if(dy===0){if(oy<minY||oy>maxY)return Infinity;}else{const a=(minY-oy)/dy,b=(maxY-oy)/dy;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return Infinity;}
 if(dz===0){if(oz<minZ||oz>maxZ)return Infinity;}else{const a=(minZ-oz)/dz,b=(maxZ-oz)/dz;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return Infinity;}
 return lo;
}
export function originalFrontierEye(p:Position,yaw:number,third:boolean,arm:FrontierArm='standard'):Position{
 const distance=third?arms[arm].distance:0;
 return {x:p.x+.5+Math.cos(yaw)*distance,y:p.y+1.62+(third?arms[arm].lift:0),z:p.z+.5+Math.sin(yaw)*distance};
}
/** Resolve the original spring arm toward the model's upper body. A conservative
 * slab intersection guarantees no crossing of a known occluder when enough
 * clearance exists. The eye moves along the existing arm; yaw and pitch stay
 * controlled by the player. No new world collision or gameplay command. */
export function resolveFrontierCamera(world:PhysicalWorld,p:Position,yaw:number,bounds:Float32Array,count:number,arm:FrontierArm='standard'):CameraSolution{
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z)||!Number.isFinite(yaw)||!Number.isSafeInteger(count)||count<0||count>MAX_CAMERA_OCCLUDERS||count*6>bounds.length)throw Error('Invalid frontier camera input');
 const desired=originalFrontierEye(p,yaw,true,arm),ox=p.x+.5,oy=p.y+FOCUS_HEIGHT,oz=p.z+.5,dx=desired.x-ox,dy=desired.y-oy,dz=desired.z-oz;
 let nearest=1,terrainBlocked=false,decorBlocked=false,anchorObstructed=false,voxelQueries=0;
 // Test the small swept bounding prism before asking the canonical world for
 // any voxel. Arm dimensions bound the sweep independent of world size.
 const minX=Math.max(-100000,Math.ceil(Math.min(ox,desired.x)-MARGIN)-1),maxX=Math.min(100000,Math.floor(Math.max(ox,desired.x)+MARGIN));
 const minY=Math.max(-100000,Math.ceil(Math.min(oy,desired.y)-MARGIN)-1),maxY=Math.min(100000,Math.floor(Math.max(oy,desired.y)+MARGIN));
 const minZ=Math.max(-100000,Math.ceil(Math.min(oz,desired.z)-MARGIN)-1),maxZ=Math.min(100000,Math.floor(Math.max(oz,desired.z)+MARGIN));
 // For the conservative padding-only case at the origin, do not retract if
 // the actual segment travels away from that object (e.g. a nearby wall).
 const test=(ax:number,ay:number,az:number,bx:number,by:number,bz:number)=>{
  const hit=entry(ox,oy,oz,dx,dy,dz,ax,ay,az,bx,by,bz,MARGIN);
  if(hit===0){const raw=entry(ox,oy,oz,dx,dy,dz,ax,ay,az,bx,by,bz,0);if(raw===Infinity)return Infinity;}
  return hit;
 };
 for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++)for(let y=minY;y<=maxY;y++){
  const hit=test(x,y,z,x+1,y+1,z+1);if(hit===Infinity||hit>nearest)continue;
  voxelQueries++;if(voxel(world,{x,y,z})===null)continue;
  // If the animated focus begins inside solid terrain (or on a boundary)
  // no swept-arm proof can be made; retain a diagnostic instead of silently
  // treating a valid world voxel as air for interaction.
  if(ox>x&&ox<x+1&&oy>y&&oy<y+1&&oz>z&&oz<z+1){anchorObstructed=true;continue;}
  nearest=Math.min(nearest,hit);terrainBlocked=true;
 }
 for(let i=0;i<count*6;i+=6){
  const ax=bounds[i]!,ay=bounds[i+1]!,az=bounds[i+2]!,bx=bounds[i+3]!,by=bounds[i+4]!,bz=bounds[i+5]!;
  // Decorative geometry has no collision authority; a player can occupy a
  // tree's bounding volume. Retraction alone cannot clear that condition.
  if(ox>=ax&&ox<=bx&&oy>=ay&&oy<=by&&oz>=az&&oz<=bz){anchorObstructed=true;continue;}
  const hit=test(ax,ay,az,bx,by,bz);if(hit===Infinity||hit>nearest)continue;
  nearest=Math.min(nearest,hit);decorBlocked=true;
 }
 const blocked=terrainBlocked||decorBlocked;
 const safe=blocked?Math.max(0,nearest-RETREAT):1;
 const clearanceLimited=blocked&&safe<MIN_FRACTION;
 const fraction=clearanceLimited?MIN_FRACTION:safe;
 const eye=fraction===1?desired:{x:ox+dx*fraction,y:oy+dy*fraction,z:oz+dz*fraction};
 return {eye,fraction,terrainBlocked,decorBlocked,anchorObstructed,clearanceLimited,voxelQueries};
}

/** Single renderer-owned fixed-capacity visual bounds, rebuilt in the same
 * transaction as decor. A failed upload can neither publish nor reuse bounds
 * from a partially generated scene. Static eyes reuse their solved arm. */
export class FrontierCameraOcclusion{
 private data:Float32Array|undefined;private lease:RenderingAllocation|undefined;
 private count=0;private ready=false;private building=false;private disposed=false;
 private rebuilds=0;private solves=0;private hits=0;
 private cached:{directory:object;seed:number;generator:number|undefined;version:number;x:number;y:number;z:number;yaw:number;arm:FrontierArm;value:CameraSolution}|undefined;
 constructor(private readonly owner:RenderingResources){}
 begin(){
  if(this.disposed||this.building)throw Error('Frontier camera occluders unavailable');
  this.ready=false;this.cached=undefined;this.count=0;
  if(!this.data){const lease=this.owner.reserve(CAMERA_OCCLUDER_BYTES,'frontier camera occluders');try{this.data=new Float32Array(MAX_CAMERA_OCCLUDERS*6);this.lease=lease;}catch(error){lease.release();throw error;}}
  this.building=true;
 }
 append(minX:number,minY:number,minZ:number,maxX:number,maxY:number,maxZ:number){
  const data=this.data;if(!this.building||!data||this.count>=MAX_CAMERA_OCCLUDERS)throw Error('Frontier camera occluder capacity exceeded');
  if(![minX,minY,minZ,maxX,maxY,maxZ].every(Number.isFinite)||minX>maxX||minY>maxY||minZ>maxZ||Math.max(Math.abs(minX),Math.abs(minY),Math.abs(minZ),Math.abs(maxX),Math.abs(maxY),Math.abs(maxZ))>101100)throw Error('Invalid frontier camera occluder');
  const i=this.count++*6;data[i]=minX;data[i+1]=minY;data[i+2]=minZ;data[i+3]=maxX;data[i+4]=maxY;data[i+5]=maxZ;
 }
 commit(){if(!this.building)throw Error('No camera occlusion reconstruction');this.building=false;this.ready=true;this.rebuilds++;}
 abort(){this.lease?.release();this.lease=undefined;this.data=undefined;this.building=false;this.ready=false;this.count=0;this.cached=undefined;}
 resolve(world:PhysicalWorld,p:Position,yaw:number,arm:FrontierArm='standard'){
  if(this.disposed||!this.ready||!this.data)throw Error('Frontier camera occluders not committed');
  const directory=world.version===2?world.chunks:world.edits,c=this.cached;
  if(c&&c.directory===directory&&c.seed===world.seed&&c.generator===world.generator&&c.version===world.version&&c.x===p.x&&c.y===p.y&&c.z===p.z&&c.yaw===yaw&&c.arm===arm){this.hits++;return c.value;}
  const value=resolveFrontierCamera(world,p,yaw,this.data,this.count,arm);Object.freeze(value.eye);Object.freeze(value);this.solves++;
  this.cached={directory,seed:world.seed,generator:world.generator,version:world.version,x:p.x,y:p.y,z:p.z,yaw,arm,value};return value;
 }
 invalidate(){this.cached=undefined;}
 report(){return {bytes:this.lease?.bytes??0,count:this.count,ready:this.ready,rebuilds:this.rebuilds,solves:this.solves,hits:this.hits,last:this.cached?.value??null,disposed:this.disposed};}
 dispose(){if(this.disposed)return;this.abort();this.disposed=true;}
}
