// JW402: bounded adaptive GPU backing size, not a frame-time gate. The
// logical viewport, camera, inputs and terrain authority do not change.
// Diagnostics with explicit frontier=1 stay fixed unless locomotion preview.
export class MobileFrameQuality{
 private static readonly tiers=[720,640,560] as const;
 private tier=0;private count=0;private slow=0;private fast=0;private transitions=0;
 get pixels(){return MobileFrameQuality.tiers[this.tier]!;}
 observe(ms:number):boolean{
  if(!Number.isFinite(ms)||ms<=0)return false;
  this.count++;if(ms>25)this.slow++;
  if(ms<=19)this.fast++;else this.fast=0;
  if(this.count>=24){
   const slow=this.slow;this.count=this.slow=0;
   if(slow>=6&&this.tier<MobileFrameQuality.tiers.length-1){this.tier++;this.fast=0;this.transitions++;return true;}
  }
  // Recover quality only after sustained headroom, avoiding resize churn.
  if(this.fast>=180&&this.tier>0){this.tier--;this.fast=this.count=this.slow=0;this.transitions++;return true;}
  return false;
 }
 resetSamples(){this.count=this.slow=this.fast=0;}
 report(){return {pixels:this.pixels,tier:this.tier,transitions:this.transitions};}
}
