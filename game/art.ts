type Brush=CanvasRenderingContext2D;
function shape(c:Brush,fill:string,points:[number,number][]){
 c.beginPath();
 for(const [x,y] of points)c.lineTo(x,y);
 c.closePath();c.fillStyle=fill;c.fill();
}
function disc(c:Brush,x:number,y:number,r:number,fill:string){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
function fir(c:Brush,x:number,y:number,h:number,near:boolean){
 c.save();c.translate(x,y);c.scale(h/80,h/80);
 c.fillStyle='#273e42';c.fillRect(-3,-29,6,30);
 for(let i=0;i<4;i++){
  const top=-80+i*13,w=9+i*4;
  shape(c,near?'#173c40':'#3b6665',[[0,top],[-w,top+31],[0,top+27],[w,top+31]]);
  shape(c,near?'#316056':'#578479',[[0,top],[0,top+27],[w,top+31],[w*.46,top+20],[w*.6,top+22]]);
 }
 c.restore();
}
// Cache the two light states. Only the foreground tracks the camera.
let sky:HTMLCanvasElement|undefined,daylight=false;
export function landscape(ctx:Brush,lit:boolean){
 if(!sky||daylight!==lit){
  daylight=lit;sky=document.createElement('canvas');sky.width=800;sky.height=544;
  const c=sky.getContext('2d');
  if(!c)throw Error('Landscape canvas unavailable');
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
  for(let i=0;i<3;i++){
   const x=416+i*28,y=63+12*Math.sin(i*2);
   shape(c,'#2b5261',[[x-10,y-4],[x,y],[x+12,y-6],[x,y+4]]);
  }
  for(let layer=0;layer<3;layer++){
   const ground=(x:number)=>194+layer*34+19*Math.sin(x/97+layer*1.3)+8*Math.cos(x/32);
   c.beginPath();c.moveTo(0,544);
   for(let x=0;x<=810;x+=6)c.lineTo(x,ground(x));
   c.lineTo(810,544);c.fillStyle=layer===0?'#598985':layer===1?'#376966':'#214c4d';c.fill();
   if(layer)for(let x=0;x<=810;x+=11)fir(c,x,ground(x)+8,19+layer*7+Math.sin(x*17)*13,layer===2);
  }
 }
 ctx.drawImage(sky,0,0);
}
export function ridge(c:Brush,offset:number){
 for(let i=-2;i<13;i++){
  const x= i*74-((offset*5)%74);
  if(x<160||x>645)fir(c,x,306,120+38*Math.cos(i*13.2),true);
 }
}
export function character(c:Brush,x:number,y:number,active:boolean){
 c.save();c.translate(x,y);
 c.beginPath();c.ellipse(0,27,19,5,0,0,Math.PI*2);c.fillStyle='#11263188';c.fill();
 c.fillStyle='#172b39';c.fillRect(-10,11,8,16);c.fillRect(3,11,8,16);
 c.fillStyle='#55352e';c.fillRect(-11,22,10,6);c.fillRect(2,22,11,6);
 c.lineWidth=2.5;c.strokeStyle='#172a32';
 c.fillStyle=active?'#df733b':'#4cabb0';c.beginPath();c.roundRect(-14,-5,28,23,6);c.fill();c.stroke();
 c.fillStyle='#49332f';c.fillRect(-13,9,26,4);
 c.fillStyle='#ffc458';c.fillRect(-3,8,6,6);
 disc(c,0,-14,13,'#302a2a');disc(c,1,-12,10,'#f4b27b');
 c.fillStyle='#302a2a';c.fillRect(-3,-13,3,4);c.fillRect(5,-13,3,4);
 c.fillStyle=active?'#ffc357':'#8af4de';c.fillRect(-13,-22,26,5);c.fillRect(-11,-4,22,5);
 c.fillRect(-11,-1,5,7);
 c.restore();
}
export function marker(ctx:CanvasRenderingContext2D,x:number,y:number,phase:'site'|'kiln'|'lit',tick:number){
 ctx.save();ctx.translate(x,y);
 if(phase==='site'){
  ctx.strokeStyle='#ffe6a4';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.strokeRect(-15,-33,30,33);
  ctx.fillStyle='#ffcb64';ctx.beginPath();ctx.moveTo(0,-40);ctx.lineTo(-9,-53);ctx.lineTo(9,-53);ctx.fill();
 }else{
  ctx.fillStyle='#543737';ctx.fillRect(-18,-11,36,11);
  ctx.fillStyle='#cd7650';ctx.fillRect(-15,-24,30,15);ctx.fillRect(-10,-30,20,5);
  ctx.fillStyle=phase==='lit'?'#ffc254':'#352a34';ctx.fillRect(-6,-16,12,14);
  if(phase==='lit'){
   const g=ctx.createRadialGradient(0,-37,2,0,-37,86);
   g.addColorStop(0,'#ffefad');g.addColorStop(.27,'#ffad5688');g.addColorStop(1,'#f4893600');
   ctx.fillStyle=g;ctx.fillRect(-90,-127,180,180);
   for(let i=0;i<14;i++){
    const t=(tick+i*11)%90;
    ctx.fillStyle=i%2?'#fff0a2':'#ffb54c';
    ctx.fillRect(Math.sin(t*.07+i)*t*.38,-35-t,3,4);
   }
  }
 }
 ctx.restore();
}
