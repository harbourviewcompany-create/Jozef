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
export const MAX_RAIN_SEGMENTS=72;
export function writeRainSegments(seed:number,tick:number,rain:number,wind:number,target:Float64Array){
 return writeRain(seed,tick,rain,wind,target,false);
}
// Directly write the exact Float32 positions consumed by the GPU. Keep the
// same intermediate double arithmetic as the former raw-segment conversion.
export function writeRainClipVertices(seed:number,tick:number,rain:number,wind:number,target:Float32Array){
 return writeRain(seed,tick,rain,wind,target,true);
}
function writeRain(seed:number,tick:number,rain:number,wind:number,target:Float64Array|Float32Array,clip:boolean){
 const count=Math.ceil(rain*MAX_RAIN_SEGMENTS);
 if(count<0||count>MAX_RAIN_SEGMENTS||target.length<count*4)throw Error('Rain segment capacity exceeded');
 for(let i=0;i<count;i++){
  const x=((noise(seed,i)*800+tick*wind*2)%840+840)%840-20;
  const y=(noise(seed,i+100)*544+tick*9)%560;
  const endX=x+wind*7,endY=y+12;
  if(clip){target[i*4]=x/800*2-1;target[i*4+1]=1-y/544*2;target[i*4+2]=endX/800*2-1;target[i*4+3]=1-endY/544*2;}
  else{target[i*4]=x;target[i*4+1]=y;target[i*4+2]=endX;target[i*4+3]=endY;}
 }
 return count;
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
