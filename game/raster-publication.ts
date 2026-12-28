import type {RasterResult} from './raster-job.js';

// The result is validated and exclusively owned by RasterWorkerClient. Adopt
// its transferable backing instead of rewriting all opaque color/depth pixels.
// The scalar raster preserves RGB under transparent samples; reproduce those
// bytes exactly, including across successive views, before replacing ownership.
export function adoptRasterFrame(previous:ImageData,result:RasterResult,width:number,height:number):ImageData{
 if(previous.width!==width||previous.height!==height||result.pixels.length!==width*height*4)throw Error('Raster publication shape mismatch');
 const from=previous.data,to=result.pixels;
 for(let k=0;k<to.length;k+=4){
  if(to[k+3]===0){to[k]=from[k]!;to[k+1]=from[k+1]!;to[k+2]=from[k+2]!;}
 }
 return new ImageData(to,width,height);
}
