// Deterministic visual weather, not an authoritative climate simulation.
function noise(seed:number,index:number){
 let n=Math.imul(seed|0,1597334677)^Math.imul(index|0,3812015801);
 n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296;
}
export function weather(seed:number,tick:number){
 const epoch=Math.floor(tick/900),t=(tick-epoch*900)/900;
 const blend=t*t*(3-2*t);
 const sample=(salt:number)=>noise(seed,epoch+salt)*(1-blend)+noise(seed,epoch+salt+1)*blend;
 return {rain:Math.max(0,(sample(17)-.58)/.42),wind:(sample(91)-.5)*2};
}
export function paintWeather(ctx:CanvasRenderingContext2D,seed:number,tick:number,reduced:boolean){
 const {rain,wind}=weather(seed,tick);
 if(rain<=0)return;
 ctx.save();
 ctx.fillStyle='rgba(78,99,111,'+rain*.12+')';ctx.fillRect(0,0,800,544);
 if(!reduced){
  ctx.strokeStyle='rgba(205,230,237,'+rain*.35+')';ctx.lineWidth=1;
  ctx.beginPath();
  for(let i=0;i<Math.ceil(rain*72);i++){
   const x=((noise(seed,i)*800+tick*wind*2)%840+840)%840-20;
   const y=(noise(seed,i+100)*544+tick*9)%560;
   ctx.moveTo(x,y);ctx.lineTo(x+wind*7,y+12);
  }
  ctx.stroke();
 }
 ctx.restore();
}
