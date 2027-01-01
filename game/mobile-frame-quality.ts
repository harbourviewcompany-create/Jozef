// JW402: bounded adaptive GPU backing size, not a frame-time gate. The
// logical viewport, camera, inputs and terrain authority do not change.
// Diagnostics with explicit frontier=1 stay fixed unless locomotion preview.
export class MobileFrameQuality{
 private static readonly tiers=[720,640,560,480] as const;
 private tier:0|1|2|3;
 constructor(tier:0|1|2=0,private readonly allowEmergency=false){this.tier=tier;}
 private count=0;private slow=0;private fast=0;private transitions=0;private severe=0;private cooldown=0;
 get pixels(){return MobileFrameQuality.tiers[this.tier]!;}
 observe(ms:number):boolean{
  if(!Number.isFinite(ms)||ms<=0)return false;
  // Respond early to sustained misses, not one isolated long frame.
  // Keep the existing tiers and at least 24 observed frames between drops
  // (8 severe samples plus a 16-frame cooldown after each resize).
  if(this.cooldown>0)this.cooldown--;
  else{this.count++;if(ms>25)this.slow++;if(ms>40)this.severe++;}
  if((this.count>=8&&this.severe>=6&&this.tier<2)||(this.tier===2&&this.allowEmergency&&this.severe>=4)){this.tier++;this.count=this.slow=this.severe=this.fast=0;this.cooldown=16;this.transitions++;return true;}
  if(ms<=19)this.fast++;else this.fast=0;
  if(this.count>=24){
   const slow=this.slow,severe=this.severe;this.count=this.slow=this.severe=0;
   // Only the ordinary adaptive voxel path can enter the emergency tier,
   // and only for recurring actual preview-budget misses at 560px.
   // A 25–40ms interval is not justification for reducing below 560px.
   if((this.tier<2&&(slow>=6||severe>=4))||(this.tier===2&&this.allowEmergency&&severe>=4)){this.tier++;this.fast=0;this.cooldown=16;this.transitions++;return true;}
  }
  // Recover quality only after sustained headroom, avoiding resize churn.
  if(this.fast>=180&&this.tier>0){this.tier--;this.fast=this.count=this.slow=this.severe=0;this.transitions++;return true;}
  return false;
 }
 resetSamples(){this.count=this.slow=this.fast=this.severe=this.cooldown=0;}
 report(){return {pixels:this.pixels,tier:this.tier,transitions:this.transitions};}
}
