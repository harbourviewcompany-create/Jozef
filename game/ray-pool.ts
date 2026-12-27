import {RaySampleCache,RAY_SAMPLE_BYTES} from '../packages/presentation/camera.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';

// Lazy, bounded and owner-accounted. A GPU lens need not allocate until an
// actual pick; a CPU raster reuses the same byte store across generations.
export class OwnedRayPool {
 private cache:RaySampleCache|undefined;
 private lease:RenderingAllocation|undefined;
 private disposed=false;
 private allocations=0;
 private reuses=0;
 constructor(private readonly owner:RenderingResources){}
 get(){
  if(this.disposed)throw Error('Ray pool disposed');
  if(this.cache){this.reuses++;return this.cache;}
  const lease=this.owner.reserve(RAY_SAMPLE_BYTES,'camera ray sample pool');
  try{this.cache=new RaySampleCache();this.lease=lease;this.allocations++;return this.cache;}
  catch(error){lease.release();throw error;}
 }
 tryGet(){
  if(this.disposed)return;
  if(!this.cache&&this.owner.limit-this.owner.report().bytes<RAY_SAMPLE_BYTES)return;
  return this.get();
 }
 invalidate(){this.cache?.invalidate();}
 // Evict only optional cached pick storage before mandatory GPU geometry/backing
 // replacement. Existing borrowers are invalidated before the lease is dropped.
 drop(){this.cache?.dispose();this.cache=undefined;this.lease?.release();this.lease=undefined;}
 dispose(){if(this.disposed)return;this.disposed=true;this.drop();}
 report(){return {bytes:this.lease?.bytes??0,allocations:this.allocations,reuses:this.reuses,disposed:this.disposed};}
}
