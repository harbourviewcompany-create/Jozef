// Same exact camera as scalar picking and direct Canvas reference.
import {camera,RaySampleCache} from '../packages/presentation/camera.js';
import {validRasterView,type RasterJob,type RasterResult} from './raster-job.js';
const cache=new RaySampleCache();
type WorkerEndpoint={onmessage:((event:MessageEvent<RasterJob>)=>void)|null;postMessage:(message:RasterResult,transfer:Transferable[])=>void};
const port=self as unknown as WorkerEndpoint;
port.onmessage=({data:job})=>{
 if(!job||!Number.isSafeInteger(job.id)||job.id<1||!validRasterView(job.view))throw Error('Invalid raster job');
 const v=job.view,start=performance.now(),pixels=new Uint8ClampedArray(v.columns*v.rows*4),depths=new Float32Array(v.columns*v.rows);
 const lens=camera(job.terrain,v.p,v.yaw,v.pitch,v.width,v.height,cache);
 const opaque=lens.rasterize(v.columns,v.rows,pixels,depths);
 port.postMessage({id:job.id,pixels,depths,opaque,computeMs:performance.now()-start},[pixels.buffer,depths.buffer]);
};
