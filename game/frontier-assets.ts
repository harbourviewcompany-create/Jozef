import type {TreePick} from './tree-picking.js';
import {rockSlots} from '../packages/world-kernel/quarry.js';
import type {RockMesh} from './rock-picking.js';
import {chopAngle} from './woodland-gesture.js';
import {treeCellRandom,treeSlots} from '../packages/world-kernel/woodland.js';
// The Living Frontier, asset library v1. Original procedural geometry; presentation
// only. The caller owns typed arrays/GPU uploads and supplies canonical ground.
export type FrontierMesh={positions:Float32Array;normals:Float32Array;colors:Float32Array};
type Point={x:number;y:number;z:number};
type Color=readonly [number,number,number];
type Triangle=readonly [Point,Point,Point];
export const FRONTIER_ASSET_VERSION=2;
export const MAX_DECOR_TRIANGLES=24000;
const moss:Color=[.29,.44,.27],pine:Color=[.13,.31,.27],leaf:Color=[.43,.57,.31],
 bark:Color=[.31,.21,.15],stone:Color=[.43,.49,.49],timber:Color=[.51,.32,.18],
 plaster:Color=[.77,.68,.48],roof:Color=[.22,.32,.33],snow:Color=[.84,.87,.82];
function tint(c:Color,f:number):Color{return [Math.min(1,c[0]*f),Math.min(1,c[1]*f),Math.min(1,c[2]*f)];}
function finite(...values:number[]){if(!values.every(Number.isFinite))throw Error('Invalid frontier asset coordinates');}
function seedValue(seed:number){if(!Number.isSafeInteger(seed))throw Error('Invalid frontier asset seed');}
function position(p:Point){finite(p.x,p.y,p.z);if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>101000)throw Error('Frontier asset coordinate limit');}
function random(seed:number){let n=seed|0;return ()=>{n=Math.imul(n+0x6d2b79f5,1);let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
class Mesh {
 readonly p:number[]=[];readonly n:number[]=[];readonly c:number[]=[];
 constructor(private readonly limit=MAX_DECOR_TRIANGLES){}
 triangle(a:Point,b:Point,c:Point,color:Color){
  if(this.p.length/9>=this.limit)throw Error('Frontier geometry budget exceeded');
  const ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,bx=c.x-a.x,by=c.y-a.y,bz=c.z-a.z;
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,length=Math.hypot(x,y,z);
  if(length<1e-10)return;
  // Emit the same nine Float32 inputs in original order, without allocating
  // a per-triangle vertex array or repeating the normalized normal division.
  const nx=x/length,ny=y/length,nz=z/length,[r,g,bv]=color;
  this.p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
  this.n.push(nx,ny,nz,nx,ny,nz,nx,ny,nz);
  this.c.push(r,g,bv,r,g,bv,r,g,bv);
 }
 quad(a:Point,b:Point,c:Point,d:Point,color:Color){this.triangle(a,b,c,color);this.triangle(a,c,d,color);}
 box(x:number,y:number,z:number,w:number,h:number,d:number,color:Color,transform?:(p:Point)=>Point){
  const point=(i:number,j:number,k:number)=>{const p={x:x+(i-.5)*w,y:y+j*h,z:z+(k-.5)*d};return transform?transform(p):p;};
  const p000=point(0,0,0),p001=point(0,0,1),p010=point(0,1,0),p011=point(0,1,1),p100=point(1,0,0),p101=point(1,0,1),p110=point(1,1,0),p111=point(1,1,1);
  this.quad(p001,p101,p111,p011,color);this.quad(p100,p000,p010,p110,color);
  this.quad(p000,p001,p011,p010,color);this.quad(p101,p100,p110,p111,color);
  this.quad(p010,p011,p111,p110,color);this.quad(p000,p100,p101,p001,color);
 }
 cone(x:number,y:number,z:number,r:number,h:number,color:Color,sides=7,turn=0){
  const peak={x,y:y+h,z};
  const center={x,y,z},baseColor=tint(color,.72);
  const rim=(i:number)=>{const a=turn+i*Math.PI*2/sides;return {x:x+Math.cos(a)*r,y,z:z+Math.sin(a)*r};};
  let pa=rim(0);
  for(let i=0;i<sides;i++){
   // Do not close with rim(0): the original final angle may round
   // differently. Reuse only the identical interior endpoint.
   const pb=rim(i+1);
   this.triangle(pa,peak,pb,tint(color,.86+(i%3)*.09));
   this.triangle(pa,pb,center,baseColor);pa=pb;
  }
 }
 // Low-poly ellipsoid with outward-facing, flat-shaded facets. The
 // fixed tessellation is deterministic and does not allocate external assets.
 ellipsoid(x:number,y:number,z:number,rx:number,ry:number,rz:number,color:Color,transform?:(p:Point)=>Point,sides=8,rings=4){
  const point=(i:number,j:number)=>{const a=i*Math.PI*2/sides,b=-Math.PI/2+j*Math.PI/rings,c=Math.cos(b);const p={x:x+rx*Math.cos(a)*c,y:y+ry*Math.sin(b),z:z+rz*Math.sin(a)*c};return transform?transform(p):p;};
  // Bounded rows reuse precisely the adjacent trigonometric vertices.
  // Keep the seam at i=sides rather than substituting i=0.
  const row=(j:number)=>Array.from({length:sides+1},(_,i)=>point(i,j));
  let lower=row(0);
  for(let j=0;j<rings;j++){
   const upper=row(j+1);
   for(let i=0;i<sides;i++)this.quad(lower[i]!,upper[i]!,upper[i+1]!,lower[i+1]!,color);
   lower=upper;
  }
 }
 finish():FrontierMesh{return {positions:new Float32Array(this.p),normals:new Float32Array(this.n),colors:new Float32Array(this.c)};}
}
// Alternating long and short branch tips break up the silhouette without
// adding transparent foliage passes. Reused by the exact tree picker.
function grove(mesh:Mesh,x:number,y:number,z:number,h:number,v:number){
 const birch=v>.78,turn=v*31;
 mesh.box(x,y,z,h*.066,h*.71,h*.066,birch?[.8,.71,.52]:[.26,.145,.096]);
 if(birch){
  for(let k=0;k<3;k++){
   const a=turn+k*2.4,dx=Math.cos(a),dz=Math.sin(a),r=k===2?.203:.16;
   const cx=x+h*dx*(k===2?.026:.124),cz=z+h*dz*(k===2?.026:.124);
   const cy=y+h*(.53+k*.115);
   const crown:Color=v>.91?[.82,.39+.15*k,.075]:[.34+.14*k,.53+.09*k,.089];
   const rim=(i:number,upper:boolean)=>{
    const angle=a+(i%5)*Math.PI*.4+(upper?.32:0),radius=r*h*(upper?.78:1);
    return {x:cx+radius*Math.cos(angle),z:cz+radius*Math.sin(angle),y:cy+h*(upper?.125:-.025)};
   };
   for(let i=0;i<5;i++){
    const b=rim(i,false),c=rim(i+1,false),d=rim(i,true),e=rim(i+1,true);
    mesh.triangle(b,c,{x:cx,y:cy-h*.15,z:cz},tint(crown,.58));
    mesh.quad(b,d,e,c,tint(crown,.77+.05*i));
    mesh.triangle(d,{x:cx,y:cy+h*.24,z:cz},e,crown);
   }
  }
 }else{
  for(let k=0;k<3;k++){
   const r=h*(.295-.065*k)*(.81+.23*v),cy=y+h*(.29+.19*k);
   const shade:Color=v<.37?[.055,.265,.235]:[.105,.335,.204];
   const peak={x:x+h*.035*Math.cos(turn),y:cy+h*.41,z:z+h*.035*Math.sin(turn)};
   const tip=(i:number)=>{
    const a=turn+k*1.7+(i%12)*Math.PI/6,f=i%2?.57:1;
    return {x:x+r*f*Math.cos(a),z:z+r*f*Math.sin(a),y:cy+(i%2?.045:-.065)*h};
   };
   for(let i=0;i<12;i++){
    const b=tip(i),c=tip(i+1);
    mesh.triangle(b,peak,c,tint(shade,.72+k*.21+(i%2)*.15));
    mesh.triangle(b,c,{x,y:cy-h*.08,z},tint(shade,.5+k*.13));
   }
  }
 }
}
function tree(mesh:Mesh,x:number,y:number,z:number,h:number,variant:number){
 const birch=variant>.78;
 mesh.box(x,y,z,h*.075,h*.79,h*.075,birch?[.74,.71,.57]:bark);
 if(birch){
  mesh.cone(x,y+h*.4,z,h*.24,h*.42,tint(leaf,.85+variant*.2),7,variant);
  mesh.cone(x+h*.1,y+h*.58,z,h*.2,h*.38,leaf,7,variant+.4);
  mesh.box(x+h*.055,y+h*.53,z,h*.13,h*.035,h*.065,bark);
 }else for(let i=0;i<4;i++)mesh.cone(x,y+h*(.2+i*.165),z,h*(.29-i*.052),h*.4,tint(pine,.8+i*.1+variant*.18),7,variant);
}
// Reconstruct only a ray candidate, using exactly the same Float32 vertices.
export function treePickVertices(t:TreePick):Float32Array{
 const mesh=new Mesh();(t.grove?grove:tree)(mesh,t.x,t.y,t.z,t.h,t.variant);return new Float32Array(mesh.p);
}
function boulder(mesh:Mesh,x:number,y:number,z:number,size:number,color:Color){
 const top={x:x-size*.15,y:y+size,z:z+size*.12},bottom={x,y:y-size*.1,z};
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,b=(i+1)*Math.PI/3;
  const p={x:x+Math.cos(a)*size*.72,y:y+size*.22,z:z+Math.sin(a)*size*.55},q={x:x+Math.cos(b)*size*.72,y:y+size*.22,z:z+Math.sin(b)*size*.55};
  mesh.triangle(p,top,q,tint(color,.8+(i%3)*.12));mesh.triangle(p,q,bottom,tint(color,.7));
 }
}
/** Bounded decorative vegetation grounded on the caller's canonical terrain.
 * The fixed eight-block spawn radius stays clear of tree/rock interactions.
 * Distant skyline is a visual backdrop at radius 130+, never collision authority.
 * No river is invented: waterMesh is an explicit separate caller-authorized asset.
 */
export type FrontierOccluderSink=(minX:number,minY:number,minZ:number,maxX:number,maxY:number,maxZ:number)=>void;
export function createFrontierDecor(seed:number,center:Point,ground:(x:number,z:number)=>number,occluder?:FrontierOccluderSink,rootSupported?:(x:number,z:number,ground:number)=>boolean,treeVisible?:(id:string)=>boolean,rockVisible?:(id:string)=>boolean,rockSink?:(rock:RockMesh)=>void,treeSink?:(tree:TreePick)=>void,rich=false):FrontierMesh{
 seedValue(seed);position(center);
 const mesh=new Mesh(),r=random(seed),baseX=Math.floor(center.x/16)*16,baseZ=Math.floor(center.z/16)*16;
 const report=(start:number)=>{
  if(!occluder)return;let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for(let i=start;i<mesh.p.length;i+=3){const x=mesh.p[i]!,y=mesh.p[i+1]!,z=mesh.p[i+2]!;minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);}
  occluder(Math.fround(minX),Math.fround(minY),Math.fround(minZ),Math.fround(maxX),Math.fround(maxY),Math.fround(maxZ));
 };
 const height=(x:number,z:number)=>{const y=ground(Math.floor(x),Math.floor(z));finite(y);if(Math.abs(y)>100000)throw Error('Invalid frontier ground');return y;};
 // Absolute cell identity, not camera position, owns each original asset.
 // Fixed 5×5 cells bound density and memory independently of travel distance.
 // Separate cell streams prevent one skipped asset from changing any neighbor.
 for(let cx=baseX/16-2;cx<=baseX/16+2;cx++)for(let cz=baseZ/16-2;cz<=baseZ/16+2;cz++){
  const cell=treeCellRandom(seed,cx,cz);
  for(const {id,x,z,h,variant} of treeSlots(cell,cx,cz)){
   if(Math.hypot(x,z)<8||treeVisible&&!treeVisible(id))continue;
   const y=height(x,z);if(rootSupported&&!rootSupported(Math.floor(x),Math.floor(z),y))continue;
   const start=mesh.p.length;(rich?grove:tree)(mesh,x,y,z,h,variant);report(start);
   if(treeSink)treeSink({id,x,y,z,h,variant,...(rich?{grove:true}:{})});
  }
  for(const {id,x,z,size,color} of rockSlots(cell,cx,cz)){
   if(Math.hypot(x,z)<8||rockVisible&&!rockVisible(id))continue;
   const y=height(x,z);
   if(rockVisible&&rootSupported&&!rootSupported(Math.floor(x),Math.floor(z),y))continue;
   const start=mesh.p.length;boulder(mesh,x,y,z,size,tint(stone,color));report(start);
   if(rockSink)rockSink({id,position:{x:Math.floor(x),y:y-1,z:Math.floor(z)},vertices:new Float32Array(mesh.p.slice(start))});
  }
  for(let i=0;i<12;i++){
   const x=cx*16+cell()*16,z=cz*16+cell()*16,y=height(x,z),h=.15+cell()*.4,turn=cell()*Math.PI;
   const supported=!rootSupported||rootSupported(Math.floor(x),Math.floor(z),y);
   if(rich&&supported){
    // Fan six blades around each existing rooted clump without affecting the seed stream.
    for(let k=0;k<6;k++){
     const a=turn+k*2.4,dx=Math.cos(a),dz=Math.sin(a),r=.12+k*.068;
     const px=x+r*dx,pz=z+r*dz;
     mesh.triangle({x:px-.065*dz,y:y-.025,z:pz+.065*dx},
      {x:px+.14*dx,y:y+h*(.6+k*.09),z:pz+.14*dz},
      {x:px+.065*dz,y:y-.025,z:pz-.065*dx},[.18,.34,.11]);
     mesh.c[mesh.c.length-6]=.51;mesh.c[mesh.c.length-5]=.66;mesh.c[mesh.c.length-4]=.03125;
    }
   }
   if(rich&&supported&&h>.4){
    const bloom:Color=turn<1?[.93,.57,.09]:turn<2?[.72,.48,.88]:[.99,.93,.68];
    for(let i=-1;i<=1;i+=2){
     const px=x+i*.13,pz=z+i*.067,py=y+h*(i===0?.85:.6);
     mesh.triangle({x:px-.035,y,z:pz},{x:px,y:py,z:pz},{x:px+.035,y,z:pz},moss);
     mesh.cone(px,py-.04,pz,.073,.085,bloom,4,turn);
    }
   }
   for(let j=0;j<2;j++){
    const color=tint(moss,.85+cell()*.4);if(!supported)continue;
    const a=turn+j*Math.PI/2,dx=Math.cos(a)*.13,dz=Math.sin(a)*.13;
    mesh.triangle({x:x-dx,y,z:z-dz},{x:x+dx*.3,y:y+h,z:z+dz*.3},{x:x+dx,y,z:z+dz},color);
   }
  }
 }
 // Deliberate mountain composition: three alternating layers of broad, faceted
 // peaks. Snowcaps use the same triangles at their upper quarter, no texture.
 for(let i=0;i<22;i++){
  const angle=i*Math.PI*2/22+.12,distance=136+(i%3)*24,x=baseX+Math.cos(angle)*distance,z=baseZ+Math.sin(angle)*distance;
  const y=center.y-18,h=28+r()*35,radius=20+r()*17,peak={x:x+radius*.18,y:y+h,z:z-radius*.14};
  for(let side=0;side<7;side++){
   const a=side*Math.PI*2/7,b=(side+1)*Math.PI*2/7;
   const pa={x:x+Math.cos(a)*radius,y,z:z+Math.sin(a)*radius},pb={x:x+Math.cos(b)*radius,y,z:z+Math.sin(b)*radius};
   const snowA={x:peak.x+(pa.x-peak.x)*.24,y:peak.y+(pa.y-peak.y)*.24,z:peak.z+(pa.z-peak.z)*.24};
   const snowB={x:peak.x+(pb.x-peak.x)*.24,y:peak.y+(pb.y-peak.y)*.24,z:peak.z+(pb.z-peak.z)*.24};
   mesh.quad(pa,snowA,snowB,pb,tint([.34,.44,.49],.73+(side%3)*.12));
   mesh.triangle(snowA,peak,snowB,tint(snow,.84+(side%3)*.08));
  }
 }
 return mesh.finish();
}
function roofMesh(mesh:Mesh,x:number,y:number,z:number,w:number,d:number){
 const a={x:x-w/2,y,z:z-d/2},b={x:x+w/2,y,z:z-d/2},c={x:x+w/2,y,z:z+d/2},e={x:x-w/2,y,z:z+d/2};
 const peakA={x,y:y+.85,z:z-d/2},peakB={x,y:y+.85,z:z+d/2};
 mesh.quad(a,peakA,peakB,e,roof);mesh.quad(peakA,b,c,peakB,tint(roof,1.2));
 mesh.triangle(a,b,peakA,plaster);mesh.triangle(e,peakB,c,plaster);
}
/** Canonical building visual; caller must supply the entity's actual identity
 * and position. This function never creates a building in the simulation. */
export function buildingMesh(kind:string,x:number,y:number,z:number,stage=4):FrontierMesh{
 if(!Number.isInteger(stage)||stage<0||stage>4)throw Error('Invalid building stage');
 finite(x,y,z);const mesh=new Mesh(4000);
 if(kind==='pitch'){
  const line:Color=[.94,.92,.78];
  mesh.box(x,y,z,4,.05,2.6,[.19,.43,.22]);
  for(const side of [-1,1]){
   mesh.box(x,y+.05,z+side*1.2,3.8,.016,.04,line);
   const gx=x+side*1.86;
   mesh.box(gx,y+.05,z,.04,.016,2.4,line);
   for(const end of [-1,1])mesh.box(gx,y+.06,z+end*.55,.06,.76,.06,line);
   mesh.box(gx,y+.82,z,.06,.06,1.16,line);
  }
  mesh.box(x,y+.05,z,.04,.016,2.4,line);
 }else if(kind==='farm'||kind==='field'||kind==='barley'){
  const growth=kind==='barley'?.2+stage*.2:1;
  mesh.box(x,y,z,2.8,.08,2.4,[.26,.18,.11]);
  for(let row=0;row<4;row++)for(let col=0;col<6;col++){
   const px=x-1.1+col*.44,pz=z-.85+row*.56;
   mesh.box(px,y+.08,pz,.04,.42*growth,.04,leaf);
   mesh.cone(px,y+.08+.18*growth,pz,.11*growth,.25*growth,stage<3?leaf:[.75,.67,.30],4);
  }
 }else if(kind==='kiln'||kind==='beacon'){
  mesh.box(x,y,z,1.2,1.1,1.2,stone);mesh.box(x,y+1.1,z,.7,1.1,.7,tint(stone,.82));
  mesh.box(x,y+.12,z+.606,.5,.68,.035,[.13,.12,.10]);
  mesh.box(x,y+.18,z+.63,.3,.14,.03,[.96,.51,.17]);
 }else if(kind==='market'||kind==='store'){
  for(const dx of [-1,1])for(const dz of [-.7,.7])mesh.box(x+dx,y,z+dz,.12,1.7,.12,bark);
  mesh.box(x,y+.6,z,2.2,.15,1.5,timber);roofMesh(mesh,x,y+1.7,z,2.5,1.8);
  for(let i=0;i<4;i++)mesh.box(x-.75+i*.5,y+.75,z,.32,.26,.4,i%2?moss:[.74,.46,.2]);
 }else{
  mesh.box(x,y,z,2.7,.32,2.3,stone);
  if(kind==='cottage'&&stage===0)return mesh.finish();
  mesh.box(x,y+.32,z,2.4,1.65,2.0,plaster);
  for(const dx of [-1.17,1.17])for(const dz of [-.97,.97])mesh.box(x+dx,y+.3,z+dz,.16,1.7,.16,timber);
  if(kind==='cottage'&&stage===1)return mesh.finish();
  for(let level=0;level<5;level++)mesh.box(x,y+.4+level*.3,z+1.012,2.4,.065,.04,timber);
  if(kind==='cottage'&&stage===2)return mesh.finish();
  mesh.box(x,y+.32,z+1.045,.6,1.1,.06,[.27,.19,.13]);
  for(const dx of [-.76,.76]){mesh.box(x+dx,y+1.05,z+1.045,.42,.5,.05,[.94,.69,.3]);mesh.box(x+dx,y+1.05,z+1.08,.035,.5,.025,timber);}
  if(kind==='cottage'&&stage===3)return mesh.finish();
  roofMesh(mesh,x,y+1.97,z,2.95,2.55);mesh.box(x+.72,y+2.2,z-.4,.36,.85,.4,stone);
  mesh.box(x,y+.05,z+1.25,1.1,.16,.55,timber);
  if(kind==='mill'){
   mesh.box(x+1.42,y+.7,z,.15,1.1,.15,timber);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,py=y+1.2+Math.cos(a)*.7,pz=z+Math.sin(a)*.7;
    mesh.box(x+1.45,py,pz,.18,.18,.24,timber);
   }
  }
 }
 return mesh.finish();
}
/** Two original family silhouettes. true is Daddy, false Jozef; do not use the
 * boolean for local/remote identity. Limbs rotate about hip/shoulder joints. */
export function characterMesh(daddy:boolean,phase:number):FrontierMesh{
 finite(phase);const mesh=new Mesh(1500),scale=daddy?1:.78,coat:Color=daddy?[.29,.39,.43]:[.64,.39,.19],skin:Color=[.83,.61,.43];
 const limb=(x:number,y:number,z:number,w:number,h:number,d:number,color:Color,angle=0,pivot=y+h)=>{
  mesh.box(x,y,z,w,h,d,color,p=>({x:p.x*scale,y:(pivot+(p.y-pivot)*Math.cos(angle)-(p.z-z)*Math.sin(angle))*scale,z:(z+(p.y-pivot)*Math.sin(angle)+(p.z-z)*Math.cos(angle))*scale}));
 };
 const swing=Math.sin(phase)*.42;
 limb(-.16,.12,0,.19,.63,.23,[.20,.25,.26],swing);limb(.16,.12,0,.19,.63,.23,[.20,.25,.26],-swing);
 limb(-.16,.03,.035,.23,.15,.32,[.22,.17,.12],swing,.75);limb(.16,.03,.035,.23,.15,.32,[.22,.17,.12],-swing,.75);
 limb(0,.74,0,.6,.65,.33,coat);limb(0,.79,-.24,.4,.48,.18,[.36,.25,.14]);
 limb(-.4,.85,0,.18,.52,.2,coat,-swing);limb(.4,.85,0,.18,.52,.2,coat,swing);
 limb(-.4,.77,.04,.16,.16,.16,skin,-swing,1.37);limb(.4,.77,.04,.16,.16,.16,skin,swing,1.37);
 limb(0,1.4,0,.21,.13,.22,skin);limb(0,1.49,0,.38,.41,.36,skin);
 limb(0,1.81,-.02,.4,.12,.38,daddy?[.23,.18,.13]:[.34,.23,.13]);
 if(daddy){limb(0,1.45,.17,.32,.17,.04,[.31,.21,.14]);limb(0,1.36,.17,.26,.07,.04,[.72,.36,.20]);}
 else{limb(0,1.85,0,.5,.065,.48,[.39,.46,.27]);limb(0,1.91,-.02,.38,.12,.34,[.39,.46,.27]);}
 for(const x of [-.09,.09])limb(x,1.69,.185,.045,.05,.025,[.12,.17,.16]);
 return mesh.finish();
}
/** JW401: original rounded, readable family silhouettes for the adventure
 * profile. Compatible with the same canonical feet, heading and figure owner.
 * No character/model bytes from the standalone reference are copied. */
export function adventureCharacterMesh(daddy:boolean,phase:number,hatchet=false,chop=0):FrontierMesh{
 finite(phase);const mesh=new Mesh(1500),scale=daddy?1:.78;
 const coat:Color=daddy?[.17,.36,.49]:[.19,.52,.31],skin:Color=[.86,.65,.46],leather:Color=[.35,.21,.12],hair:Color=daddy?[.23,.19,.17]:[.46,.27,.12];
 const swing=Math.sin(phase)*.45;
 const transform=(angle:number,pivot:number,z0=0)=>(p:Point)=>({x:p.x*scale,y:(pivot+(p.y-pivot)*Math.cos(angle)-(p.z-z0)*Math.sin(angle))*scale,z:(z0+(p.y-pivot)*Math.sin(angle)+(p.z-z0)*Math.cos(angle))*scale});
 const round=(x:number,y:number,z:number,rx:number,ry:number,rz:number,color:Color,angle=0,pivot=y)=>mesh.ellipsoid(x,y,z,rx,ry,rz,color,transform(angle,pivot));
 const block=(x:number,y:number,z:number,w:number,h:number,d:number,color:Color)=>mesh.box(x,y,z,w,h,d,color,transform(0,0));
 for(const sign of [-1,1]){
  const a=sign*swing;
  // The stance shoe remains planted at canonical foot Y. The swing shoe
  // lifts only on its own half-cycle; the rounded leg follows the ankle.
  const ankleY=.13+Math.max(0,a)*.20,ankleZ=a*.58;
  const hipY=.66,dy=hipY-ankleY,dz=-ankleZ;
  const legAngle=Math.atan2(dz,dy),legLength=Math.hypot(dy,dz);
  round(sign*.17,(hipY+ankleY)/2,ankleZ/2,.13,legLength/2+.065,.15,[.25,.28,.28],legAngle);
  round(sign*.17,ankleY,ankleZ+.075,.17,.13,.23,leather);
  const arm=sign===1&&chop!==0?-chopAngle(chop):-a;
  round(sign*.39,.98,0,.15,.33,.17,coat,arm,1.24);
  round(sign*.42,.73,.03,.135,.145,.14,skin,arm,1.24);
  if(sign===1&&hatchet){
   const held=transform(arm,1.24);
   mesh.box(.42,.35,.10,.075,.65,.075,leather,held);
   mesh.box(.42,.31,.17,.18,.17,.24,[.55,.58,.57],held);
   mesh.box(.42,.32,.285,.16,.12,.045,[.76,.79,.75],held);
  }
 }
 round(0,.96,0,.38,.39,.26,coat);
 block(0,.66,0,.65,.095,.43,leather);block(0,.68,.23,.17,.07,.05,[.84,.66,.29]);
 round(0,1.57,0,.37,.37,.32,skin);
 round(0,1.78,-.035,.39,.23,.335,hair);
 for(const x of [-.33,.33])round(x,1.55,0,.095,.12,.09,skin);
 for(const x of [-.13,.13])block(x,1.60,.304,.075,.075,.022,[.07,.09,.08]);
 round(0,1.51,.32,.07,.065,.065,skin);
 if(daddy){round(0,1.40,.226,.25,.125,.14,hair);block(0,1.83,0,.76,.07,.67,[.18,.25,.29]);}
 else{round(0,1.80,-.08,.38,.18,.34,hair);block(-.27,1.51,-.10,.15,.34,.33,hair);}
 block(0,1.42,.325,.115,.024,.014,[.51,.30,.18]);
 round(0,1.03,-.30,.28,.32,.14,leather);
 return mesh.finish();
}

/** Explicit surface asset only: caller must establish a real watercourse before
 * placing it. No ground deformation, collision, agriculture or water resource is
 * inferred by this mesh. width/length are bounded and planes are two-sided. */
export function waterMesh(x:number,y:number,z:number,width:number,length:number,phase=0):FrontierMesh{
 finite(x,y,z,width,length,phase);if(width<=0||length<=0||width>64||length>128)throw Error('Invalid water surface bounds');
 const mesh=new Mesh(3000),segments=Math.min(48,Math.ceil(length));
 for(let i=0;i<segments;i++){
  const za=z-length/2+i*length/segments,zb=z-length/2+(i+1)*length/segments;
  const color:Color=i%6===0?[.49,.7,.66]:[.18,.45+.03*Math.sin(phase+i),.49];
  const a={x:x-width/2,y,z:za},b={x:x+width/2,y,z:za},c={x:x+width/2,y,z:zb},d={x:x-width/2,y,z:zb};
  mesh.quad(a,d,c,b,color);mesh.quad(b,c,d,a,color);
 }
 return mesh.finish();
}

// Separate rigid geometry keeps pitch and play equipment resident across ticks.
export function pitchPiece(piece:'keeper'|'ball'):FrontierMesh{
 const m=new Mesh(160);
 if(piece==='ball'){
  m.ellipsoid(0,0,0,.09,.09,.09,[.98,.92,.74]);
  m.ellipsoid(0,.075,0,.044,.022,.044,[.15,.19,.24],undefined,5,2);
 }else{
  const jersey:Color=[.93,.38,.12];
  for(const side of [-1,1]){
   m.box(0,0,side*.067,.1,.19,.08,[.14,.19,.25]);
   m.box(0,.31,side*.16,.09,.09,.16,jersey);
   m.box(.01,.30,side*.25,.10,.11,.07,[.97,.90,.72]);
  }
  m.box(0,.16,0,.15,.27,.22,jersey);
  m.ellipsoid(0,.52,0,.105,.115,.105,[.72,.48,.31]);
 }
 return m.finish();
}

// Original faceted survival props. Shared by all identical species; no foliage
// alpha passes, physics objects, additional terrain meshes or texture loads.
export function survivalMesh(kind:'Berries'|'Roots'|'Goat'|'Kid'|'Mushrooms'|'RootSprouts'|'Chicken'):FrontierMesh{
 const m=new Mesh(200);
 if(kind==='Goat'||kind==='Kid'){
  const fur:Color=[.8,.72,.56],dark:Color=[.33,.25,.18];
  // Broader faceted flank, tapered face, eyes, muzzle and beard: a goat
  // reads as an animal rather than a rectangular resource marker. Keep the
  // established ground plane, dimensions, species buffer and 200-triangle cap.
  m.ellipsoid(0,.53,0,.26,.225,.45,fur,undefined,6,3);
  for(const x of [-.16,.16])for(const z of [-.28,.28])m.box(x,0,z,.105,.38,.12,dark);
  m.ellipsoid(0,.70,-.46,.17,.20,.18,fur,undefined,6,3);
  m.box(0,.56,-.65,.20,.13,.17,[.54,.43,.32]);
  for(const x of [-.105,.105]){
   m.cone(x,.84,-.45,.048,.18,dark,4);
   m.box(x*1.65,.70,-.44,.16,.07,.13,fur,p=>({...p,y:p.y-Math.abs(p.x)*.23+.04}));
   m.box(Math.sign(x)*.154,.735,-.53,.026,.042,.048,[.11,.085,.06]);
  }
  m.cone(0,.54,-.57,.058,-.12,dark,4);
  m.box(0,.63,.43,.10,.14,.13,dark);
 }else if(kind==='Chicken'){
  const feather:Color=[.87,.79,.62],wing:Color=[.67,.5,.32],red:Color=[.71,.2,.12],beak:Color=[.89,.58,.15];
  m.ellipsoid(0,.25,0,.15,.15,.20,feather,undefined,6,3);
  m.ellipsoid(0,.425,-.12,.088,.10,.086,feather,undefined,5,3);m.box(0,.42,-.235,.105,.065,.1,beak);
  for(const side of [-1,1])m.box(side*.080,.453,-.145,.019,.025,.025,[.13,.09,.07]);
  m.box(0,.52,-.12,.07,.06,.12,red);m.box(.12,.21,.02,.07,.12,.22,wing);m.box(-.12,.21,.02,.07,.12,.22,wing);
  m.cone(0,.33,.2,.12,.16,wing,4);
  for(const x of [-.07,.07])m.box(x,0,0,.045,.12,.05,beak);
 }else if(kind==='RootSprouts'){
  for(const [x,z] of [[-.21,-.09],[.18,.13],[.2,-.23]] as const)m.cone(x,0,z,.075,.14,[.38,.62,.22],4);
 }else if(kind==='Mushrooms'){
  for(const [x,z,h] of [[-.23,-.09,.24],[.18,.12,.32],[.22,-.27,.17]] as const){
   m.box(x,0,z,.095,h,.095,[.84,.74,.54]);
   m.cone(x,h-.025,z,.18,.115,[.62,.28,.22],6);
  }
 }else if(kind==='Berries'){
  m.cone(0,0,0,.43,.58,[.25,.47,.18],6);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;m.box(Math.cos(a)*.23,.25+ (i%2)*.08,Math.sin(a)*.23,.12,.12,.12,[.74,.12,.22]);}
 }else{
  m.cone(0,0,0,.17,.2,[.83,.45,.15],5);
  for(let i=0;i<3;i++)m.cone(Math.cos(i*2.1)*.12,.11,Math.sin(i*2.1)*.12,.15,.34,[.38,.62,.22],4);
 }
 const mesh=m.finish();
 // A kid uses the same grounded silhouette at a smaller scale and an owned
 // species buffer; uniform scaling preserves the existing unit normals.
 if(kind==='Kid')for(let i=0;i<mesh.positions.length;i++)mesh.positions[i]=mesh.positions[i]!*.62;
 return mesh;
}
