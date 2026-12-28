import {RenderingResources,type RenderingAllocation} from './render-resources.js';
export type IndexSpan={first:number;count:number};
type Entry={buffer:WebGLBuffer;lease:RenderingAllocation;count:number;omitted:number};
const MAX_BYTES=192*1024,MAX_ENTRIES=6;
// One optional index-only copy batch per frame. No synchronous readback,
// no new geometry, same triangle order, and no alteration of vertex data.
// The caller owns the bound VAO and restores its original index binding.
export class FrontierCompact {
 private entries=new Map<string,Entry>();private rejected=new Set<string>();
 private epoch=-1;private admitted=false;private bytes=0;
 private builds=0;private hits=0;private savedDraws=0;
 constructor(private readonly gl:WebGL2RenderingContext,private readonly owner:RenderingResources){}
 clear(){
  for(const e of this.entries.values()){try{this.gl.deleteBuffer(e.buffer);}catch{/* Context loss may invalidate native objects. */}finally{e.lease.release();}}
  this.entries.clear();this.rejected.clear();this.bytes=0;
 }
 begin(epoch:number){if(epoch!==this.epoch){this.clear();this.epoch=epoch;}this.admitted=false;}
 lookup(key:string){return this.entries.get(key);}
 build(key:string,source:WebGLBuffer,indexBytes:number,spans:readonly IndexSpan[],omitted:number){
  if(this.admitted||this.rejected.has(key)||spans.length<3||this.entries.size>=MAX_ENTRIES)return;
  const count=spans.reduce((n,s)=>n+s.count,0),size=count*indexBytes;
  if(!count||size>MAX_BYTES-this.bytes||size>this.owner.limit-this.owner.report().bytes)return;
  // Validate ordered disjoint ranges before any native allocation.
  let end=0;for(const s of spans){if(!Number.isSafeInteger(s.first)||!Number.isSafeInteger(s.count)||s.first<end||s.count<=0||s.count%3!==0)return;end=s.first+s.count;}
  this.admitted=true;
  const gl=this.gl;
  if(gl.getError()!==gl.NO_ERROR)throw Error('GPU submission failed before optional compaction');
  const lease=this.owner.reserve(size,'GPU compact static index stream');
  let buffer:WebGLBuffer|null=null;
  try{
   buffer=gl.createBuffer();if(!buffer)throw Error('Compact index allocation unavailable');
   // Establish the new buffer's index type, immediately restore the source
   // VAO binding, then copy only through the neutral COPY targets.
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,source);
   gl.bindBuffer(gl.COPY_READ_BUFFER,source);gl.bindBuffer(gl.COPY_WRITE_BUFFER,buffer);
   gl.bufferData(gl.COPY_WRITE_BUFFER,size,gl.STATIC_DRAW);
   let offset=0;for(const s of spans){const n=s.count*indexBytes;gl.copyBufferSubData(gl.COPY_READ_BUFFER,gl.COPY_WRITE_BUFFER,s.first*indexBytes,offset,n);offset+=n;}
   if(gl.getError()!==gl.NO_ERROR)throw Error('Compact index copy unavailable');
   const entry={buffer,lease,count,omitted};this.entries.set(key,entry);this.bytes+=size;this.builds++;this.savedDraws+=spans.length-1;return entry;
  }catch{if(buffer)gl.deleteBuffer(buffer);lease.release();if(this.rejected.size<MAX_ENTRIES)this.rejected.add(key);return;}
  finally{gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,source);gl.bindBuffer(gl.COPY_READ_BUFFER,null);gl.bindBuffer(gl.COPY_WRITE_BUFFER,null);}
 }
 hit(){this.hits++;}
 report(){return {bytes:this.bytes,entries:this.entries.size,builds:this.builds,hits:this.hits,savedDraws:this.savedDraws};}
 dispose(){this.clear();}
}
