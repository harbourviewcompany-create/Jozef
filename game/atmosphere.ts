// Presentation only: the shared simulation clock determines the same light for both players.
export function atmosphere(tick:number){
 const phase=((tick%2400)+2400)%2400/2400;
 const sun=Math.max(0,Math.sin(phase*Math.PI*2));
 const twilight=Math.pow(1-Math.abs(Math.sin(phase*Math.PI*2)),4);
 return {sun,twilight,night:1-sun};
}
export function paintAtmosphere(ctx:CanvasRenderingContext2D,tick:number){
 const {sun,twilight,night}=atmosphere(tick);
 ctx.save();
 ctx.fillStyle='rgba(18,32,67,'+(night*.32)+')';
 ctx.fillRect(0,0,800,544);
 const glow=ctx.createLinearGradient(0,0,0,544);
 glow.addColorStop(0,'rgba(255,177,98,'+(twilight*.12)+')');
 glow.addColorStop(.65,'rgba(255,218,151,'+(sun*.045)+')');
 glow.addColorStop(1,'rgba(255,218,151,0)');
 ctx.fillStyle=glow;ctx.fillRect(0,0,800,544);
 ctx.restore();
}
