import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import type {ActorId,Score} from '../packages/world-kernel/contracts.js';
import {flight,keeper} from '../packages/world-kernel/valley.js';
import type {Pose} from './motion.js';
type Brush=CanvasRenderingContext2D;
function shape(c:Brush,fill:string,points:[number,number][]){
 c.beginPath();
 for(const [x,y] of points)c.lineTo(x,y);
 c.closePath();c.fillStyle=fill;c.fill();
}
function disc(c:Brush,x:number,y:number,r:number,fill:string){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
function fir(c:Brush,x:number,y:number,h:number,near:boolean,sway=0){
 c.save();c.translate(x,y);c.scale(h/80,h/80);
 c.fillStyle='#273e42';c.fillRect(-3,-29,6,30);
 c.transform(1,0,sway,1,0,0);
 for(let i=0;i<4;i++){
  const top=-80+i*13,w=9+i*4;
  shape(c,near?'#173c40':'#3b6665',[[0,top],[-w,top+31],[0,top+27],[w,top+31]]);
  shape(c,near?'#316056':'#578479',[[0,top],[0,top+27],[w,top+31],[w*.46,top+20],[w*.6,top+22]]);
 }
 c.restore();
}
// The renderer background surface owns caching; do not allocate a second sky.
export function landscapeBase(c:Brush,lit:boolean){
  const g=c.createLinearGradient(0,0,0,330);
  g.addColorStop(0,lit?'#574663':'#244d70');g.addColorStop(.4,lit?'#f48d67':'#88c8c5');
  g.addColorStop(.65,'#ffdfa1');g.addColorStop(1,'#5c9190');
  c.fillStyle=g;c.fillRect(0,0,800,544);
  const glow=c.createRadialGradient(574,108,28,574,108,190);
  glow.addColorStop(0,'#ffde99ed');glow.addColorStop(1,'#ffe29a00');
  c.fillStyle=glow;c.fillRect(380,0,400,310);
  disc(c,574,108,36,'#fff3c0');
  for(let i=0;i<10;i++){
   const x=(i*239)%830-80,y=30+(i*47)%92;
   shape(c,'#ffe8ce88',[[x,y],[x+46,y-3],[x+62,y-9],[x+83,y-5],[x+93,y-6],[x+110,y],[x+150,y+2],[x+48,y+3]]);
  }
  for(const [x,y,w] of [[-5,124,170],[320,125,154],[740,102,180],[161,58,207],[385,151,144],[860,69,213]] as const){
   shape(c,lit?'#895e70':'#49718a',[[x-w,y+w*.84],[x-w*.48,y+w*.31],[x-w*.4,y+w*.32],[x,y],[x+w,y+w*.85]]);
   shape(c,lit?'#ca7f72':'#74989c',[[x,y],[x+w*.46,y+w*.27],[x+w*.51,y+w*.25],[x+w,y+w*.78],[x+w*.14,y+w*.45],[x+w*.23,y+w*.44]]);
   shape(c,'#d2e3de',[[x-w*.33,y+w*.27],[x,y],[x+w*.29,y+w*.17],[x+w*.16,y+w*.14],[x+w*.14,y+w*.19],[x,y+w*.09],[x-w*.08,y+w*.18],[x-w*.1,y+w*.13]]);
   shape(c,'#fff1cc',[[x,y],[x+w*.29,y+w*.17],[x+w*.14,y+w*.19],[x+w*.02,y+w*.085]]);
  }
  for(let layer=0;layer<3;layer++){
   const ground=(x:number)=>194+layer*34+19*Math.sin(x/97+layer*1.3)+8*Math.cos(x/32);
   c.beginPath();c.moveTo(0,544);
   for(let x=0;x<=810;x+=6)c.lineTo(x,ground(x));
   c.lineTo(810,544);c.fillStyle=layer===0?'#598985':layer===1?'#376966':'#214c4d';c.fill();
   if(layer)for(let x=0;x<=810;x+=11)fir(c,x,ground(x)+8,19+layer*7+Math.sin(x*17)*13,layer===2);
  }
}
export function landscapeDetails(ctx:Brush,lit:boolean,time:number){
 for(let i=0;i<3;i++){
  const x=(476+i*28+time*1.35)%940-60,y=63+12*Math.sin(i*2+time*.015);
  const flap=6*Math.sin(time*.45+i);
  shape(ctx,'#2b5261',[[x-11,y+flap],[x,y],[x+12,y+flap-2],[x,y+4]]);
 }
 if(lit)for(let i=0;i<32;i++){
  const x=(i*239+time*.36)%820-10,y=222+27*Math.sin(i*31+time*.08);
  disc(ctx,x,y,1.55+Math.sin(time*.16+i),'#ffe794cf');
 }
}
export function landscape(ctx:Brush,lit:boolean,time:number){landscapeBase(ctx,lit);landscapeDetails(ctx,lit,time);}
// Rasterize the invariant tree artwork once; animate the original foliage
// transform at composition time. Trunks remain stationary.
export const FOLIAGE_BYTES=128*168*4;
export function createArtResources(createCanvas=()=>document.createElement('canvas'),resources=new RenderingResources()){
 let ridgeFoliage:HTMLCanvasElement|undefined;
 let disposed=false,peakBytes=0;
 let allocation:RenderingAllocation|undefined;
 function foliage(){
 if(disposed)throw Error('Art resources disposed');
 if(ridgeFoliage)return ridgeFoliage;
 const reserved=resources.reserve(FOLIAGE_BYTES,'foliage');
 let layer:HTMLCanvasElement|undefined;
 try{
 layer=createCanvas();layer.width=0;layer.height=0;layer.width=128;layer.height=168;
 const c=layer.getContext('2d');if(!c)throw Error('Foliage canvas unavailable');
 c.scale(2,2);c.translate(32,82);
 for(let i=0;i<4;i++){
  const top=-80+i*13,w=9+i*4;
  shape(c,'#173c40',[[0,top],[-w,top+31],[0,top+27],[w,top+31]]);
  shape(c,'#316056',[[0,top],[0,top+27],[w,top+31],[w*.46,top+20],[w*.6,top+22]]);
 }
 ridgeFoliage=layer;allocation=reserved;peakBytes=FOLIAGE_BYTES;return layer;
 }catch(error){if(layer){layer.width=0;layer.height=0;}reserved.release();throw error;}
}
function ridge(c:Brush,offset:number,wind=0,tick=0){
 const layer=foliage();
 for(let i=-2;i<13;i++){
  const x=i*74-((offset*5)%74);
  if(x>=160&&x<=645)continue;
  const h=120+38*Math.cos(i*13.2),sway=wind*.035+Math.sin(tick*.08+i)*Math.abs(wind)*.025;
  c.save();c.translate(x,306);c.scale(h/80,h/80);
  c.fillStyle='#273e42';c.fillRect(-3,-29,6,30);
  c.transform(1,0,sway,1,0,0);c.drawImage(layer,-32,-82,64,84);c.restore();
 }
}
 return {ridge,dispose(){
  if(disposed)return;disposed=true;
  if(ridgeFoliage){ridgeFoliage.width=0;ridgeFoliage.height=0;}
  ridgeFoliage=undefined;allocation?.release();allocation=undefined;
 },resourceUsage(){return {bytes:ridgeFoliage?FOLIAGE_BYTES:0,peakBytes,disposed};}};
}
export function character(c:Brush,x:number,y:number,active:boolean,pose?:Pose){
 c.save();c.translate(x,y);
 c.beginPath();c.ellipse(0,27,19,5,0,0,Math.PI*2);c.fillStyle='#11263188';c.fill();
 const swing=pose?.swing??0;
 const climbing=pose?.action==='climb';
 c.scale(pose?.facing??1,1);
 for(const side of [-1,1]){
  c.save();c.translate(side*6,12);c.rotate(side*swing*.5);
  c.fillStyle='#172b39';c.fillRect(-4,0,8,14);
  c.fillStyle='#55352e';c.fillRect(-5,10,12,6);
  c.restore();
 }
 c.translate(0,-Math.abs(swing)*2);
 for(const side of [-1,1]){
  c.save();c.translate(side*13,1);c.rotate(climbing?side*2.35-swing*.3:side*.23-swing*.47);
  c.fillStyle=active?'#b44f2e':'#378687';c.fillRect(-4,0,8,12);
  disc(c,0,13,4,'#f4b27b');c.restore();
 }
 c.lineWidth=2.5;c.strokeStyle='#172a32';
 c.fillStyle=active?'#df733b':'#4cabb0';c.beginPath();c.roundRect(-14,-5,28,23,6);c.fill();c.stroke();
 c.fillStyle='#49332f';c.fillRect(-13,9,26,4);
 c.fillStyle='#ffc458';c.fillRect(-3,8,6,6);
 disc(c,0,-14,13,'#302a2a');disc(c,1,-12,10,'#f4b27b');
 c.fillStyle='#302a2a';c.fillRect(-3,-13,3,4);c.fillRect(5,-13,3,4);
 c.fillStyle=active?'#ffc357':'#8af4de';c.fillRect(-13,-22,26,5);c.fillRect(-11,-4,22,5);
 shape(c,active?'#ffc357':'#8af4de',[[-8,-4],[-20,-6+swing*3],[-26,1+swing*3],[-10,2]]);
 c.restore();
}
export function marker(ctx:CanvasRenderingContext2D,x:number,y:number,phase:'site'|'kiln'|'lit',tick:number){
 ctx.save();ctx.translate(x,y);
 if(phase==='site'){
  // A staked foundation and gold pennant read as a place to build, rather
  // than an unexplained floating rectangle. No collision or interaction edit.
  shape(ctx,'#253e38b0',[[-26,-2],[0,-14],[26,-2],[0,10]]);
  ctx.strokeStyle='#ffe6a4';ctx.lineWidth=1.7;ctx.setLineDash([4,3]);
  ctx.beginPath();ctx.moveTo(-26,-2);ctx.lineTo(0,-14);ctx.lineTo(26,-2);ctx.lineTo(0,10);ctx.closePath();ctx.stroke();ctx.setLineDash([]);
  for(const [px,py] of [[-23,-3],[23,-3],[0,7]] as const){ctx.fillStyle='#7c5137';ctx.fillRect(px-2,py-13,4,13);ctx.fillStyle='#f0bd68';ctx.fillRect(px-2,py-13,4,3);}
  ctx.fillStyle='#795032';ctx.fillRect(-2,-55,4,48);
  shape(ctx,'#e8aa46',[[2,-55],[24,-48],[2,-39]]);
  shape(ctx,'#ffe4a0',[[2,-55],[24,-48],[2,-49]]);
 }else{
  // Original masonry kiln: stone plinth, layered fired-clay arch, capped
  // chimney and a dark opening. The canonical beacon stage owns its flame.
  ctx.beginPath();ctx.ellipse(0,3,28,9,0,0,Math.PI*2);ctx.fillStyle='#23352d77';ctx.fill();
  shape(ctx,'#535b56',[[-25,0],[-21,-10],[19,-10],[26,0],[17,7],[-16,7]]);
  shape(ctx,'#a4a194',[[-25,0],[-21,-10],[19,-10],[26,0],[0,3]]);
  ctx.fillStyle='#555650';ctx.fillRect(-17,-2,10,6);ctx.fillRect(8,-2,10,6);
  ctx.beginPath();ctx.moveTo(-21,-8);ctx.lineTo(-21,-22);ctx.quadraticCurveTo(-20,-46,0,-47);ctx.quadraticCurveTo(20,-46,21,-22);ctx.lineTo(21,-8);ctx.closePath();ctx.fillStyle='#8c4b39';ctx.fill();
  ctx.save();ctx.clip();
  for(let row=0;row<5;row++)for(let col=0;col<5;col++){
   const bx=-24+col*12+(row%2)*6,by=-47+row*8;
   ctx.fillStyle=['#bd7752','#d38c60','#a45e44'][(row*7+col*3)%3]!;
   ctx.fillRect(bx,by,11,7);ctx.fillStyle='#e3a27a66';ctx.fillRect(bx+1,by,9,1);
  }
  ctx.restore();
  shape(ctx,'#79503d',[[8,-43],[8,-61],[18,-61],[18,-39]]);
  ctx.fillStyle='#b77b54';ctx.fillRect(7,-62,12,4);ctx.fillStyle='#593d32';ctx.fillRect(6,-64,14,3);
  ctx.beginPath();ctx.moveTo(-11,-8);ctx.lineTo(-11,-20);ctx.quadraticCurveTo(-11,-31,0,-31);ctx.quadraticCurveTo(11,-31,11,-20);ctx.lineTo(11,-8);ctx.closePath();ctx.fillStyle='#4b352e';ctx.fill();
  ctx.strokeStyle='#e1a47a';ctx.lineWidth=2.5;ctx.stroke();ctx.fillStyle='#261f25';ctx.fillRect(-8,-18,16,10);
  if(phase==='lit'){
   const g=ctx.createRadialGradient(0,-20,2,0,-24,68);g.addColorStop(0,'#ffdf8bc0');g.addColorStop(.3,'#ffad5655');g.addColorStop(1,'#f4893600');
   ctx.fillStyle=g;ctx.fillRect(-70,-94,140,140);
   const flicker=2*Math.sin(tick*.35);
   shape(ctx,'#db7436',[[-8,-9],[-7,-19],[-3,-15],[0,-27+flicker],[4,-16],[7,-21],[8,-9]]);
   shape(ctx,'#ffe6a1',[[-4,-9],[-2,-16],[0,-20-flicker*.6],[4,-9]]);
   for(let i=0;i<7;i++){const t=(tick+i*13)%65;ctx.fillStyle=i%2?'#ffd97c':'#f6a24b';ctx.fillRect(Math.sin(t*.09+i)*t*.28+13,-65-t,2,3);}
  }
 }
 ctx.restore();
}

export function villageArt(c:Brush,id:string,x:number,y:number,progress:number,feast:boolean,time:number,remaining=0,scores?:Readonly<Record<ActorId,Score>>){
 c.save();c.translate(x,y);
 if(id==='mill'){
  shape(c,'#e8bf84',[[-25,0],[-14,-70],[14,-70],[25,0]]);
  shape(c,'#a6553c',[[-23,-64],[0,-88],[23,-64]]);
  c.fillStyle='#694134';c.fillRect(-7,-24,14,24);
  c.save();c.translate(0,-59);c.rotate(time*.032);
  for(let i=0;i<4;i++){
   c.rotate(Math.PI/2);
   c.fillStyle='#6f4936';c.fillRect(-2,-53,4,53);
   shape(c,'#fff2c5',[[2,-52],[16,-48],[8,-13],[2,-10]]);
  }
  disc(c,0,0,7,'#533635');disc(c,0,0,4,'#e79a43');c.restore();
 }else if(id==='ellis'){
  c.fillStyle='#1e4243';c.fillRect(-7,-14,5,14);c.fillRect(2,-14,5,14);
  c.fillStyle='#e3d8c2';c.fillRect(-9,-29,18,20);
  c.fillStyle='#995c39';c.fillRect(-7,-22,14,13);
  disc(c,0,-36,10,'#c58456');disc(c,4,-37,1.5,'#2a2b36');
  c.fillStyle='#33485c';c.fillRect(-10,-46,23,6);
  disc(c,10,-13,7,'#e8cb93');
 }else if(id==='pitch'){
  c.fillStyle='#346c52';c.fillRect(-55,-9,110,10);
  c.fillStyle='#244447';c.fillRect(-34,-46,68,40);
  c.fillStyle='#b8d8bb77';
  for(let x=-32;x<=32;x+=8)c.fillRect(x,-45,1,39);
  for(let y=-44;y<-6;y+=8)c.fillRect(-32,y,64,1);
  c.fillStyle='#fff1cc';c.fillRect(-36,-48,72,4);c.fillRect(-36,-48,4,44);c.fillRect(32,-48,4,44);
  const x=keeper(time);
  c.fillStyle='#e36e3b';c.fillRect(x-6,-28,12,20);c.fillRect(x-11,-26,22,5);
  disc(c,x,-33,6,'#edb284');
  for(const id of ['p1','p2'] as const){
   const start=scores?.[id].last;
   if(start===undefined||time<start||time-start>flight)continue;
   const t=(time-start)/flight;
   disc(c,(id==='p1'?46:-46)*(1-t),-5-17*t-42*t*(1-t),5,'#fff8d6');
   disc(c,(id==='p1'?46:-46)*(1-t),-5-17*t-42*t*(1-t),2,'#17353d');
  }
 }else if(id==='cottage'){
  c.fillStyle='#623f35';c.fillRect(-35,-44,70,44);
  c.fillStyle='#dea364';c.fillRect(-30,-39,60,37);
  c.fillStyle='#885546';c.fillRect(14,-77,11,36);
  for(let i=0;i<3;i++){
   const t=(time/2+18*i)%54;
   disc(c,19+Math.sin(t*.07)*6,-82-t,3+t/9,'#fffbe752');
  }
  shape(c,'#472f36',[[-45,-38],[0,-79],[45,-38],[35,-34],[-36,-34]]);
  shape(c,'#ba4e32',[[-43,-43],[0,-82],[43,-43],[28,-43],[0,-66],[-30,-42]]);
  shape(c,'#ef9451',[[-44,-42],[0,-83],[44,-42],[0,-76]]);
  disc(c,0,-51,7,'#f9c065');
  c.fillStyle='#502f2d';c.fillRect(-8,-28,16,28);
  for(const side of [-23,13]){
   c.fillStyle='#ffdf8c';c.fillRect(side,-28,11,14);
   c.fillStyle='#905338';c.fillRect(side+5,-28,2,14);c.fillRect(side,-22,11,2);
  }
  if(feast)for(let i=0;i<9;i++)disc(c,i*10-40,-37+4*Math.sin(i*.4),3,i%2?'#ff8978':'#fff485');
 }else if(id==='barley'){
  c.fillStyle='#603a2f';c.fillRect(-36,-8,72,8);
  for(let i=0;i<22;i++){
   const k=i*3-31,h=8+progress*24+Math.sin(i*13)*4;
   const sway=Math.sin(time*.07+i*.31)*2.5;
   c.fillStyle=progress>.65?'#e7b24d':'#91b65b';c.beginPath();c.moveTo(k,0);c.lineTo(k+sway,-h);c.lineTo(k+sway+2,-h);c.lineTo(k+2,0);c.fill();
   shape(c,progress>.65?'#ffe095':'#a7ce63',[[k+sway,-h],[k+sway+4,-h-9],[k+sway+5,-h-3],[k+sway,-h+4]]);
  }
 }else if(id==='mira'){
  c.fillStyle='#412d32';c.fillRect(-33,-52,4,46);c.fillRect(14,-52,4,46);
  for(let i=0;i<6;i++){
   c.fillStyle=i%2?'#fbe6ad':'#bd4642';c.fillRect(-38+i*10,-54,10,12);
   disc(c,-33+i*10,-42,5,c.fillStyle);
  }
  c.fillStyle='#845039';c.fillRect(-37,-21,58,16);
  c.fillStyle='#e4a854';c.fillRect(-39,-24,62,5);
  for(let i=0;i<remaining;i++)disc(c,-30+i*11,-28,6,'#708ba0');
  for(const x of [-26,11]){disc(c,x,-7,8,'#432e37');disc(c,x,-7,4,'#e7ad59');}
  c.translate(26,0);
  c.fillStyle='#402c33';c.fillRect(-9,-12,7,12);c.fillRect(2,-12,7,12);
  shape(c,'#246070',[[-9,-33],[8,-33],[14,-9],[-13,-9]]);
  disc(c,0,-39,12,'#332734');disc(c,-2,-37,9,'#bb7252');
  disc(c,-6,-38,1.7,'#231e2b');disc(c,1,-38,1.7,'#231e2b');
  c.fillStyle='#efaf45';c.fillRect(-12,-30,23,5);c.fillRect(-14,-47,26,4);
 }else if(id==='rowan'){
  c.scale(.82,.82);
  c.fillStyle='#49352f';c.fillRect(-8,-12,6,12);c.fillRect(3,-12,6,12);
  shape(c,'#ab4c54',[[-8,-30],[7,-30],[14,-9],[-12,-9]]);
  disc(c,0,-35,11,'#603931');disc(c,2,-34,8,'#e6ac73');
  c.fillStyle='#342629';c.fillRect(0,-35,3,3);c.fillRect(6,-35,3,3);
  c.fillStyle='#f7c775';c.fillRect(-17,-43,35,5);c.fillRect(-9,-51,19,9);
  c.fillStyle='#f7e1b1';c.fillRect(-4,-22,12,10);
 }
 c.restore();
}
