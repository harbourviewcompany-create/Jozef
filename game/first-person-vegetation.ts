import {visitFrontierVegetation} from './frontier-assets.js';
import {highestSolidY} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import type {camera} from '../packages/presentation/camera.js';
type Project=ReturnType<typeof camera>['project'];
// Decorative billboards use the canonical column, shared GPU layout and the
// already owned raster/depth buffers. No terrain edits, collision or pick IDs.
export function paintFirstPersonVegetation(w:PhysicalWorld,origin:Position,center:Position,project:Project,
 columns:number,rows:number,logicalWidth:number,logicalHeight:number,pixels:Uint8ClampedArray,depths:Float32Array){
 let painted=0,tests=0;
 const MAX_TESTS=columns*rows*2, sx=columns/logicalWidth,sy=rows/logicalHeight;
 function draw(x:number,z:number,h:number,variant:number,tree:boolean){
  if(tests>=MAX_TESTS)return;
  const dx=x-origin.x-.5,dz=z-origin.z-.5,d=Math.hypot(dx,dz);
  // Don't visually obscure any normally reachable mining/placement target.
  if(d<=4.5||d>11.8||Math.abs(Math.floor(x))>100000||Math.abs(Math.floor(z))>100000)return;
  const top=highestSolidY(w,Math.floor(x),Math.floor(z),Math.max(-100000,center.y-10),Math.min(100000,center.y+14));
  if(top===undefined)return;
  const base=project({x:x-.5,y:top+1,z:z-.5});
  if(!base)return;
  const crown=project({x:x-.5,y:top+1+h,z:z-.5});
  const cx=base.x*sx,by=base.y*sy,ty=crown?crown.y*sy:by-h*base.scale*sy;
  const height=by-ty,half=base.scale*sx*h*.30;
  if(height<1||half<.35||cx+half<0||cx-half>=columns||by<0||ty>=rows)return;
  const depth=base.depth,fog=Math.min(.85,(depth/13)**2);
  for(let y=Math.max(0,Math.floor(ty));y<Math.min(rows,Math.ceil(by));y++){
   if(tests>=MAX_TESTS)return;
   const f=(y+.5-ty)/height;
   if(f<0||f>1)continue;
   // Three tapered fir tiers; a low tapered blade tuft uses the same bounded pass.
   const tier=Math.min(2,Math.floor(f*3.6)),part=(f-tier/3.6)*3.6;
   const canopy=tree&&f<.81,spread=canopy?half*(.22+tier*.31)*Math.max(0,part):tree?half*.13:half*(.15+f*.85);
   if(spread<=0)continue;
   const rgb=canopy?(variant>.78?[104,139,66]:[32+tier*7,81+tier*10,63+tier*6]):tree?[100,71,44]:[78,125,57];
   for(let i=Math.max(0,Math.floor(cx-spread));i<Math.min(columns,Math.ceil(cx+spread));i++){
    if(tests++>=MAX_TESTS)return;
    const k=y*columns+i;
    if(Math.abs(i+.5-cx)>spread||(depths[k]??0)<=depth)continue;
    depths[k]=depth;
    pixels[k*4]=rgb[0]!*(1-fog)+166*fog;pixels[k*4+1]=rgb[1]!*(1-fog)+192*fog;pixels[k*4+2]=rgb[2]!*(1-fog)+175*fog;pixels[k*4+3]=255;painted++;
   }
  }
 }
 visitFrontierVegetation(w.seed,center,{tree:(x,z,h,v)=>draw(x,z,h,v,true),grass:(x,z,h)=>draw(x,z,h,0,false)});
 return {painted,tests:Math.min(tests,MAX_TESTS)};
}
