import {frontierTerrainRegion} from './frontier-terrain.js';
import {validRegionBounds,REGION_JOB_VERTICES,type RegionJob,type RegionResult} from './frontier-region-job.js';
type Endpoint={onmessage:((event:MessageEvent<RegionJob>)=>void)|null;postMessage:(message:RegionResult,transfer:Transferable[])=>void};
const port=self as unknown as Endpoint;
port.onmessage=({data:job})=>{
 if(!job||!Number.isSafeInteger(job.id)||job.id<1||!validRegionBounds(job.bounds)||job.terrain?.version!==2)throw Error('Invalid frontier region job');
 let region;
 try{region=frontierTerrainRegion(job.terrain,job.bounds.min,job.bounds.max,undefined,undefined,REGION_JOB_VERTICES);}
 catch(error){
  if(error instanceof Error&&error.message==='Frontier terrain geometry budget exceeded'){port.postMessage({id:job.id,capacity:true},[]);return;}
  throw error;
 }
 const {mesh,rows}=region;
 port.postMessage({id:job.id,region},[mesh.positions.buffer,mesh.normals.buffer,mesh.colors.buffer,rows.buffer]);
};
