// Shared admission authority for explicitly owned backing stores. Estimates cover
// RGBA canvas pixels and typed arrays, not browser-managed GPU/heap overhead.
export const RENDER_BYTES_LIMIT=9_292_800;
export class RenderingResources {
 private bytes=0;
 private peakBytes=0;
 private allocations=0;
 constructor(readonly limit=RENDER_BYTES_LIMIT){
  if(!Number.isSafeInteger(limit)||limit<0)throw Error('Invalid rendering resource limit');
 }
 private validate(bytes:number){if(!Number.isSafeInteger(bytes)||bytes<0)throw Error('Invalid rendering allocation');}
 reserve(bytes:number,label='rendering'){
  this.validate(bytes);
  const grow=(delta:number)=>{
   if(delta>this.limit-this.bytes)throw Error('Rendering resource budget exceeded: '+label);
   this.bytes+=delta;this.peakBytes=Math.max(this.peakBytes,this.bytes);
  };
  grow(bytes);this.allocations++;
  let current=bytes,released=false,resizing=false;
  return {
   get bytes(){return released?0:current;},
   // For a backing store resized in place: admit its maximum before changing it.
   // The callback must discard old backing before allocating replacement backing.
   // Failed callbacks roll accounting back; callers must release damaged backing.
   resize:(next:number,apply:()=>void)=>{
    this.validate(next);
    if(released)throw Error('Rendering allocation released');
    if(resizing)throw Error('Reentrant rendering allocation resize');
    const extra=Math.max(0,next-current);
    grow(extra);resizing=true;
    try{apply();this.bytes-=Math.max(0,current-next);current=next;}
    catch(error){this.bytes-=extra;throw error;}
    finally{resizing=false;}
   },
   release:()=>{
    if(released)return;
    if(resizing)throw Error('Cannot release rendering allocation during resize');
    released=true;this.bytes-=current;this.allocations--;current=0;
   },
  };
 }
 report(){return {bytes:this.bytes,peakBytes:this.peakBytes,limit:this.limit,allocations:this.allocations};}
}
export type RenderingAllocation=ReturnType<RenderingResources['reserve']>;
