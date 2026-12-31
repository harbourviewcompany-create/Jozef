import {frontierTerrainRegion} from './frontier-terrain.js';
import {valleySurfaceRegion,type SurfaceRegion} from './valley-surface-nets.js';
import {validRegionBounds,REGION_JOB_VERTICES,type RegionJob,type RegionResult} from './frontier-region-job.js';
type Endpoint={onmessage:((event:MessageEvent<RegionJob>)=>void)|null;postMessage:(message:RegionResult,transfer:Transferable[])=>void};
const port=self as unknown as Endpoint;
port.onmessage=({data:job})=>{
 if(!job||!Number.isSafeInteger(job.id)||job.id<1||!validRegionBounds(job.bounds)||job.terrain?.version!==2||(job.geometry!==undefined&&job.geometry!=='surface'))throw Error('Invalid frontier region job');
 const surface=job.geometry==='surface',tag=surface?{geometry:'surface' as const}:{};
 let region;
 try{region=surface?valleySurfaceRegion(job.terrain,job.bounds.min,job.bounds.max,undefined,undefined,REGION_JOB_VERTICES):
  frontierTerrainRegion(job.terrain,job.bounds.min,job.bounds.max,undefined,undefined,REGION_JOB_VERTICES);}
 catch(error){
  if(error instanceof Error&&(error.message==='Frontier terrain geometry budget exceeded'||error.message==='Surface terrain geometry budget exceeded')){port.postMessage({id:job.id,capacity:true,...tag},[]);return;}
  throw error;
 }
 const {mesh,rows}=region;
 const transfer:Transferable[]=[mesh.positions.buffer,mesh.normals.buffer,mesh.colors.buffer,rows.buffer];
 if(surface)transfer.push((region as SurfaceRegion).sources.buffer);
 port.postMessage({id:job.id,region,...tag},transfer);
};
