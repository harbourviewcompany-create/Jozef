// Spatial proof for a depth-sentinel sky pass. No GPU attachment is added and
// no triangle is resubmitted. This is deliberately conservative: inability
// to prove separation selects the original sky-first compositor.
import type {Position} from '../packages/world-kernel/contracts.js';
import type {MeshRange} from './frontier-buffers.js';

export type OpaqueBounds={minX:number;minY:number;minZ:number;maxX:number;maxY:number;maxZ:number};

// Bounds describe the actual Float32 vertex payload (not generated terrain
// assumptions or camera-visible geometry). An absent/invalid bound is unsafe.
export function opaqueBounds(data:Float32Array,stride=3):OpaqueBounds|undefined{
 if(data.length===0||stride<3||!Number.isSafeInteger(stride)||data.length%stride)return;
 let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
 for(let i=0;i<data.length;i+=stride){
  const x=data[i]!,y=data[i+1]!,z=data[i+2]!;
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return;
  minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);
  maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);
 }
 return {minX,minY,minZ,maxX,maxY,maxZ};
}

// The terrain shader projects clip z = 1.000834*d - .2000834, w=d.
// A point at depth 180 has window depth < .999862, far below even the
// 16-bit clear-depth rounding interval (1 - .5/65535). The 180-unit ceiling
// includes 2 units of conservative float32 arithmetic allowance. Restrict
// coordinates and angles to finite, moderate magnitudes; outside this domain
// the original path is mandatory. Clipping/interpolation cannot increase
// depth beyond the maximum of the original vertices.
export const SAFE_OPAQUE_DEPTH=180;
const COORD_LIMIT=2**19;
export function separatesClearDepth(bounds:OpaqueBounds|undefined,eye:Position,offset:Position,rotation:number,depthBits:number,yaw:number,pitch:number):boolean{
 if(!bounds||!Number.isSafeInteger(depthBits)||depthBits<16||!Number.isFinite(rotation)||!Number.isFinite(yaw)||!Number.isFinite(pitch)||Math.abs(rotation)>Math.PI*4||Math.abs(yaw)>Math.PI*4||Math.abs(pitch)>Math.PI*2)return false;
 const {minX,minY,minZ,maxX,maxY,maxZ}=bounds;
 if(minX>maxX||minY>maxY||minZ>maxZ)return false;
 if(![minX,minY,minZ,maxX,maxY,maxZ,eye.x,eye.y,eye.z,offset.x,offset.y,offset.z].every(v=>Number.isFinite(v)&&Math.abs(v)<=COORD_LIMIT))return false;
 let x:number,z:number;
 if(rotation===0){
  x=Math.max(Math.abs(minX+offset.x-eye.x),Math.abs(maxX+offset.x-eye.x));
  z=Math.max(Math.abs(minZ+offset.z-eye.z),Math.abs(maxZ+offset.z-eye.z));
 }else{
  // A horizontal rotation preserves radius; bound both horizontal camera
  // separation and the complete rotating local bounding rectangle.
  const radius=Math.hypot(Math.max(Math.abs(minX),Math.abs(maxX)),Math.max(Math.abs(minZ),Math.abs(maxZ)));
  x=Math.hypot(offset.x-eye.x,offset.z-eye.z)+radius;z=0;
 }
 const y=Math.max(Math.abs(minY+offset.y-eye.y),Math.abs(maxY+offset.y-eye.y));
 return Math.hypot(x,y,z)+2<=SAFE_OPAQUE_DEPTH;
}

// Only a contiguous, triangle-aligned prefix may move before the sky. A
// distant or unprovable range terminates the proof, even if later ranges
// happen to be near. Existing visibility runs still control submission.
const ORIGIN={x:0,y:0,z:0};
export function safeOpaquePrefix(ranges:readonly MeshRange[],eye:Position,depthBits:number,yaw:number,pitch:number):number{
 let end=0;
 for(const {first,count,center:[x,y,z],half:[hx,hy,hz]} of ranges){
  if(first!==end||!Number.isSafeInteger(count)||count<=0||count%3||!Number.isSafeInteger(end+count)||hx<0||hy<0||hz<0)break;
  if(!separatesClearDepth({minX:x-hx,minY:y-hy,minZ:z-hz,maxX:x+hx,maxY:y+hy,maxZ:z+hz},eye,ORIGIN,0,depthBits,yaw,pitch))break;
  end+=count;
 }
 return end;
}
