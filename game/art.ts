export function landscape(ctx:CanvasRenderingContext2D){const g=ctx.createLinearGradient(0,0,0,544);g.addColorStop(0,'#203d54');g.addColorStop(.65,'#b7c6ad');g.addColorStop(1,'#e5bd83');ctx.fillStyle=g;ctx.fillRect(0,0,800,544);ctx.fillStyle='#f6d49a';ctx.beginPath();ctx.arc(640,100,42,0,Math.PI*2);ctx.fill();for(const [color,base,amp,phase] of ([['#78969b',290,105,0],['#4e7779',350,80,2],['#365e59',410,55,4]] as const)){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,544);for(let x=0;x<=800;x+=20)ctx.lineTo(x,base-Math.abs(Math.sin(x/110+phase)*Math.cos(x/210))*amp);ctx.lineTo(800,544);ctx.fill();}}
export function character(ctx:CanvasRenderingContext2D,x:number,y:number,active:boolean){ctx.save();ctx.translate(x,y);ctx.fillStyle='#263c40';ctx.fillRect(-7,15,6,13);ctx.fillRect(2,15,6,13);ctx.fillStyle=active?'#b97c42':'#487d85';ctx.beginPath();ctx.roundRect(-11,-4,22,22,5);ctx.fill();ctx.fillStyle='#e1b58b';ctx.beginPath();ctx.arc(0,-12,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#463a32';ctx.beginPath();ctx.arc(0,-14,9,Math.PI,2*Math.PI);ctx.fill();ctx.fillStyle='#e4c37b';ctx.fillRect(-11,10,22,3);ctx.restore();}

export function ridge(ctx:CanvasRenderingContext2D,offset:number,lit:boolean){
 ctx.save();
 if(lit){
  const glow=ctx.createLinearGradient(0,0,0,270);
  glow.addColorStop(0,'#eb84634d');glow.addColorStop(1,'#ffbf6999');
  ctx.fillStyle=glow;ctx.fillRect(0,0,800,290);
 }
 for(let layer=0;layer<2;layer++){
  ctx.fillStyle=layer?'#183e40':'#35605d';
  for(let i=-2;i<45;i++){
   const x=i*21-((offset*(layer+1)*3)%21),y=268+layer*20-20*Math.cos(x/120+layer);
   const h=32+Math.sin(i*123.53+layer)*18+layer*16;
   ctx.fillRect(x-2,y-h,4,90);
   for(let j=0;j<3;j++){
    ctx.beginPath();ctx.moveTo(x,y-h*1.6+j*12);
    ctx.lineTo(x-11-j*3,y-h*.65+j*10);ctx.lineTo(x+11+j*3,y-h*.65+j*10);ctx.fill();
   }
  }
 }
 ctx.restore();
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
