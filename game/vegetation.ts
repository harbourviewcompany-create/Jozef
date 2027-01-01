import {treeCellRandom,treeSlots} from '../packages/world-kernel/woodland.js';
// Original decorative foliage. Seed + canonical column determines appearance,
// not camera motion, clock, save revision or viewport. No simulation writes,
// collision, resource grants or picking overrides are introduced.
import {highestSolidY,supportsRootedVegetation} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import type {camera} from '../packages/presentation/camera.js';
export type Foliage={kind:'pine'|'birch'|'grass';height:number;variant:number};
function hash(seed:number,x:number,z:number){
 let n=(seed|0)^Math.imul(x,0x45d9f3b)^Math.imul(z,0x27d4eb2d);
 n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);
 return (n^(n>>>16))>>>0;
}
export function vegetationAt(seed:number,x:number,z:number):Foliage|undefined{
 const h=hash(seed,x,z),variant=(h>>>8)&3;
 // Keep the initial playable clearing but fill the immediately surrounding land.
 if(Math.abs(x)>2||Math.abs(z)>2){
  if(h%13===0)return {kind:variant===3?'birch':'pine',height:2.2+variant*.45,variant};
 }
 if(h%4===0)return {kind:'grass',height:.24+variant*.065,variant};
 return undefined;
}
// Rolling-world projections share the GPU forest identities. A 2D column
// represents at most one unharvested tree; decorative grass grants nothing.
export function worldVegetationAt(world:PhysicalWorld,x:number,z:number):Foliage|undefined{
 if(world.generator!==2)return vegetationAt(world.seed,x,z);
 const cx=Math.floor(x/16),cz=Math.floor(z/16);
 const slot=treeSlots(treeCellRandom(world.seed,cx,cz),cx,cz).find(t=>Math.floor(t.x)===x&&Math.floor(t.z)===z&&Math.hypot(t.x,t.z)>=8&&!Object.hasOwn(world.woodland?.harvested??{},t.id));
 if(slot)return {kind:slot.variant>.78?'birch':'pine',height:slot.h,variant:Math.floor(slot.variant*4)};
 const plant=vegetationAt(world.seed,x,z);return plant?.kind==='grass'?plant:undefined;
}
const colors={trunk:'#77503b',pine:'#315b39',pineLight:'#668b48',birch:'#759b46',birchLight:'#a6ba63',grass:'#668b3d',grassLight:'#b3c46a'};
/** Vector representation for 2D and isometric terrain surfaces. */
export function paintVegetation(ctx:CanvasRenderingContext2D,x:number,y:number,scale:number,plant:Foliage){
 const h=plant.height*scale;
 if(plant.kind==='grass'){
  ctx.fillStyle=colors.grass;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-h*.65,y-h*.7);ctx.lineTo(x-h*.17,y-h*.43);ctx.lineTo(x+h*.03,y-h);ctx.lineTo(x+h*.19,y-h*.45);ctx.lineTo(x+h*.63,y-h*.8);ctx.closePath();ctx.fill();
  ctx.fillStyle=colors.grassLight;ctx.fillRect(x,y-h*.75,Math.max(1,h*.08),h*.5);return;
 }
 ctx.fillStyle=plant.kind==='birch'?'#d3ba8a':colors.trunk;
 ctx.fillRect(x-h*.055,y-h*.78,h*.11,h*.78);
 if(plant.kind==='birch'){
  ctx.fillStyle=colors.birch;ctx.beginPath();ctx.ellipse(x,y-h*.64,h*.28,h*.32,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=colors.birchLight;ctx.beginPath();ctx.ellipse(x-h*.1,y-h*.72,h*.15,h*.21,0,0,Math.PI*2);ctx.fill();return;
 }
 for(let k=0;k<3;k++){
  const top=y-h+h*k*.21,bottom=top+h*.47,half=h*(.17+k*.07);
  ctx.fillStyle=colors.pine;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-half,bottom);ctx.lineTo(x+half,bottom);ctx.closePath();ctx.fill();
  ctx.fillStyle=colors.pineLight;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-half,bottom);ctx.lineTo(x,bottom-h*.05);ctx.closePath();ctx.fill();
 }
}
type Projector=Pick<ReturnType<typeof camera>,'project'>;
export const VEGETATION_PIXEL_LIMIT=60000;
export const VEGETATION_RADIUS=11;
type PlantColumn=Readonly<{plant:Foliage;ground:number}>;
function sampleColumn(world:PhysicalWorld,x:number,z:number,minY:number,maxY:number):PlantColumn|undefined{
 const plant=worldVegetationAt(world,x,z);if(!plant)return;
 const ground=highestSolidY(world,x,z,minY,maxY);
 if(ground===undefined||!supportsRootedVegetation(world,x,z,ground))return;
 return {plant,ground};
}
// One bounded integer-centred window, owned by the explorer. Reuse across
// fractional movement and look changes only while canonical terrain identity,
// generator, seed and vertical search bounds match. Cache misses as well.
export function createVegetationColumns(){
 const size=VEGETATION_RADIUS*2+1;
 let generation:{woodland:object|undefined;directory:object;seed:number;generator:number|undefined;version:number;cx:number;cz:number;minY:number;maxY:number}|undefined;
 let columns:(PlantColumn|null|undefined)[]=new Array(size*size),samples=0,hits=0,disposed=false;
 function prepare(world:PhysicalWorld,cx:number,cz:number,minY:number,maxY:number){
  if(disposed)throw Error('Vegetation window disposed');
  const directory=world.version===2?world.chunks:world.edits,g=generation;
  if(!g||g.directory!==directory||g.woodland!==world.woodland||g.seed!==world.seed||g.generator!==world.generator||g.version!==world.version||g.cx!==cx||g.cz!==cz||g.minY!==minY||g.maxY!==maxY){
   columns.fill(undefined);generation={woodland:world.woodland,directory,seed:world.seed,generator:world.generator,version:world.version,cx,cz,minY,maxY};
  }
 }
 function read(world:PhysicalWorld,x:number,z:number){
  const g=generation;if(!g)throw Error('Vegetation window not prepared');
  const dx=x-g.cx+VEGETATION_RADIUS,dz=z-g.cz+VEGETATION_RADIUS;
  if(dx<0||dx>=size||dz<0||dz>=size)throw Error('Vegetation column outside window');
  const index=dx*size+dz,prior=columns[index];
  if(prior!==undefined){hits++;return prior??undefined;}
  const column=sampleColumn(world,x,z,g.minY,g.maxY);samples++;columns[index]=column??null;return column;
 }
 return {prepare,read,report:()=>({samples,hits,capacity:columns.length}),dispose(){disposed=true;generation=undefined;columns=[];}};
}
/** Bounded depth-tested raster billboards. Terrain raycasting remains the sole
 * picking authority. Only the published image and presentation depth change. */
export function rasterVegetation(world:PhysicalWorld,center:Position,lens:Projector,pixels:Uint8ClampedArray,depths:Float32Array,width:number,height:number,logicalWidth:number,logicalHeight:number,columns?:ReturnType<typeof createVegetationColumns>){
 const projected:{plant:Foliage;x:number;y:number;depth:number;scale:number}[]=[];
 const cx=Math.floor(center.x),cz=Math.floor(center.z),minY=Math.max(-100000,Math.floor(center.y)-8),maxY=Math.min(99999,Math.floor(center.y)+8);
 if(minY>maxY)return {visible:0,pixels:0,visited:0};
 columns?.prepare(world,cx,cz,minY,maxY);
 for(let x=Math.max(-100000,cx-VEGETATION_RADIUS);x<=Math.min(100000,cx+VEGETATION_RADIUS);x++)for(let z=Math.max(-100000,cz-VEGETATION_RADIUS);z<=Math.min(100000,cz+VEGETATION_RADIUS);z++){
  const distance=(x-center.x)**2+(z-center.z)**2;if(distance>VEGETATION_RADIUS**2||distance<2.25)continue;
  const column=columns?columns.read(world,x,z):sampleColumn(world,x,z,minY,maxY);if(!column)continue;
  const {plant,ground}=column;
  const screen=lens.project({x,y:ground+1,z});if(!screen)continue;
  projected.push({...screen,plant});
 }
 // Nearest first: no far plant can paint over a nearer plant. The fixed pixel
 // work budget is independent of resolution, density, or malicious save data.
 projected.sort((a,b)=>a.depth-b.depth);
 let visited=0,visible=0,painted=0;
 for(const {plant,x,y,depth,scale} of projected){
  const h=plant.height*scale*height/logicalHeight,half=plant.height*scale*width/logicalWidth*(plant.kind==='grass'?.64:.32);
  if(h<1||half<.5)continue;
  const px=x*width/logicalWidth,py=y*height/logicalHeight;
  const left=Math.max(0,Math.floor(px-half)),right=Math.min(width-1,Math.ceil(px+half));
  const top=Math.max(0,Math.floor(py-h)),bottom=Math.min(height-1,Math.ceil(py));
  if(left>right||top>bottom)continue;
  let drawn=false;
  const fog=Math.min(.65,(depth/15)**2);
  for(let j=top;j<=bottom&&visited<VEGETATION_PIXEL_LIMIT;j++)for(let i=left;i<=right&&visited<VEGETATION_PIXEL_LIMIT;i++){
   visited++;
   const v=(j+.5-(py-h))/h,u=(i+.5-px)/half,abs=Math.abs(u);
   if(v<0||v>1)continue;
   let color=0;
   if(plant.kind==='grass'){
    if((Math.abs(u-(1-v)*.63)<.13||Math.abs(u+(1-v)*.68)<.13||Math.abs(u+(1-v)*.13)<.10)&&v>.12)color=u<0?0x789947:0xa1b75a;
   }else if(plant.kind==='birch'){
    if(u*u*1.12+((v-.36)/.34)**2<1)color=u<0?0x91af55:0x598443;
    else if(abs<.17&&v>.32)color=0xc7b58a;
   }else{
    for(let layer=0;layer<3;layer++){
     const t=(v-layer*.21)/.47;
     if(t>=0&&t<=1&&abs<t*(.56+layer*.20))color=u<0?0x608746:0x345e3d;
    }
    if(!color&&abs<.17&&v>.35)color=0x78513b;
   }
   const index=j*width+i;if(!color||(depths[index]??0)<depth)continue;
   const k=index*4;pixels[k]=((color>>16)&255)*(1-fog)+166*fog;pixels[k+1]=((color>>8)&255)*(1-fog)+192*fog;pixels[k+2]=(color&255)*(1-fog)+175*fog;pixels[k+3]=255;depths[index]=depth;painted++;drawn=true;
  }
  if(drawn)visible++;
  if(visited>=VEGETATION_PIXEL_LIMIT)break;
 }
 return {visible,pixels:painted,visited};
}
