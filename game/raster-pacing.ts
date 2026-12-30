// Existing adaptive raster tiers, not a performance-gate waiver. During a
// walk, reduce immediately after multiple measured costly renders instead
// of keeping an overloaded raster for three seconds per level. Never raise
// detail in the middle of movement: a new backing allocation can hitch.
export function rasterPacing(){
 let slow=0,fast=0,changed=-Infinity;
 return {
  reset(now:number){slow=fast=0;changed=now;},
  observe(ms:number){
   if(!Number.isFinite(ms)||ms<0)return;
   slow=ms>24?slow+1:0;fast=ms<9?fast+1:0;
  },
  next(now:number,tier:number,maxTier:number,moving:boolean):number|undefined{
   const since=now-changed;
   if(slow>=3&&tier>0&&since>=(moving?200:3000))return tier-1;
   if(!moving&&fast>=30&&tier<maxTier&&since>=3000)return tier+1;
   return;
  }
 };
}
