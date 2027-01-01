import {FrontierRegionPrefetch} from './frontier-region-prefetch.js';
import {indexFrontierSpans,type MeshSpan,type IndexedFrontierMesh} from './frontier-buffers.js';
import {RenderingDependencies} from '../packages/presentation/dependencies.js';
import {terrainDependencies,voxel} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,Position} from '../packages/world-kernel/contracts.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import {frontierTerrainRegion,MAX_TERRAIN_VERTICES,type TerrainMesh,type TerrainRegion} from './frontier-terrain.js';
import {valleySurfaceRegion,pickValleySurface,SURFACE_RAY_LIMIT,type SurfaceRegion,type SurfaceHit} from './valley-surface-nets.js';
const SIZE=16,MAX_REGIONS=16,HALO_BYTES=(SIZE+2)*(SIZE+2)*27;
type Bounds={min:Position;max:Position};
type SurfaceAssembly={center:Position;radius:number;proof:readonly unknown[];keys:readonly string[]};
function surfaceProof(world:PhysicalWorld,c:Position,r:number){
 return [world.seed,world.generator,world.version,...terrainDependencies(world,{x:c.x-r-1,y:c.y-11,z:c.z-r-1},{x:c.x+r+1,y:c.y+15,z:c.z+r+1})];
}
const equal=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
// Each Surface Nets region may extend half a voxel past its owned crossing.
function intersects(b:Bounds,origin:Position,direction:Position,limit:number){
 let near=0,far=limit;
 for(const k of ['x','y','z'] as const){
  const lo=b.min[k]-.5,hi=b.max[k]+1.5,o=origin[k],d=direction[k];
  if(d===0){if(o<lo||o>hi)return false;continue;}
  const a=(lo-o)/d,z=(hi-o)/d;near=Math.max(near,Math.min(a,z));far=Math.min(far,Math.max(a,z));
  if(near>far)return false;
 }
 return true;
}
type Entry={bounds:Bounds;graph:RenderingDependencies<'source'|'geometry'>;region?:TerrainRegion;lease?:RenderingAllocation};
const regionKey=({min,max}:Bounds)=>`${min.x},${min.y},${min.z}:${max.x},${max.y},${max.z}`;
function partition(center:Position,radius:number):Bounds[]{
 const loX=center.x-radius,hiX=center.x+radius,loZ=center.z-radius,hiZ=center.z+radius,loY=center.y-10,hiY=center.y+14;
 const result:Bounds[]=[];
 for(let x=loX;x<=hiX;){const endX=Math.min(hiX,(Math.floor(x/SIZE)+1)*SIZE-1);
  for(let z=loZ;z<=hiZ;){const endZ=Math.min(hiZ,(Math.floor(z/SIZE)+1)*SIZE-1);
   result.push({min:{x,y:loY,z},max:{x:endX,y:hiY,z:endZ}});z=endZ+1;
  }x=endX+1;
 }
 if(result.length>MAX_REGIONS)throw Error('Frontier region capacity exceeded');return result;
}
/** Bounded renderer-local regional CPU geometry. Canonical chunk identity plus
 * a one-voxel halo are the only change tokens. No serialized worlds or terrain
 * authority. One aggregate GPU upload keeps native draw count/order unchanged. */
export class FrontierRegions{
 private readonly entries=new Map<string,Entry>();
 private surfaceAssembly:SurfaceAssembly|undefined;
 private disposed=false;private building=false;private rebuilds=0;private hits=0;private packedBuilds=0;private avoidedAssemblyBytes=0;private packedBytes=0;private nextKey:string|undefined;
 constructor(private readonly owner:RenderingResources,private readonly prefetch?:FrontierRegionPrefetch,private readonly trimOther?:()=>void,private readonly geometry:'voxel'|'surface'='voxel'){
  // Never mix representations under an identical regional proof.
  if(prefetch&&prefetch.geometry!==geometry)throw Error('Frontier regions require matching worker geometry');
 }
 private reserve(bytes:number,label:string){
  if(bytes>this.owner.limit-this.owner.report().bytes){this.prefetch?.trim();this.trimOther?.();}
  return this.owner.reserve(bytes,label);
 }
 prepareNext(world:PhysicalWorld,center:Position|undefined){
  if(this.disposed||!this.prefetch)return;
  const key=center?['next',center.x,center.y,center.z].join(','):undefined;
  if(key!==this.nextKey){this.nextKey=key;this.prefetch.prepare(world,[]);return;}
  // Require a repeated forecast before spending worker time. A quickly
  // changing direction or height cannot churn new workers every frame.
  this.prefetch.prepare(world,center?partition(center,24).filter(b=>!this.entries.get(regionKey(b))?.region):[]);
 }
 trimPrefetch(){this.prefetch?.trim();}
 private release(entry:Entry){entry.lease?.release();delete entry.lease;delete entry.region;}
 private retire(entry:Entry){this.release(entry);entry.graph.dispose();}
 private withRows<T>(world:PhysicalWorld,center:Position,radius:number,consume:(spans:readonly MeshSpan[],floats:number)=>T):T{
  if(this.disposed)throw Error('Frontier regions disposed');if(this.building)throw Error('Reentrant frontier regions');
  if(!Number.isSafeInteger(radius)||radius<1||radius>24||![center.x,center.y,center.z].every(Number.isSafeInteger))throw Error('Invalid frontier region center');
  this.building=true;this.surfaceAssembly=undefined;
  let halo:Uint8Array|undefined,haloLease:RenderingAllocation|undefined;
  try{
   const bounds=partition(center,radius),keys=bounds.map(regionKey),keep=new Set(keys);
   // Retire out-of-window regions before admitting new ones; unbounded travel
   // cannot grow this cache. Partial failures cannot publish a frame.
   for(const [key,entry] of this.entries)if(!keep.has(key)){this.retire(entry);this.entries.delete(key);}
   const ordered:Entry[]=[];let floats=0;
   for(let i=0;i<bounds.length;i++){
    const b=bounds[i]!,key=keys[i]!;let entry=this.entries.get(key);
    if(!entry){entry={bounds:b,graph:new RenderingDependencies<'source'|'geometry'>({source:[],geometry:['source']})};this.entries.set(key,entry);}
    const {min,max}=b;
    const tokens=terrainDependencies(world,{x:min.x-1,y:min.y-1,z:min.z-1},{x:max.x+1,y:max.y+1,z:max.z+1});
    entry.graph.observe('source',[world.seed,world.generator,world.version,...tokens]);
    if(!entry.graph.isDirty('geometry'))this.hits++;
    entry.graph.execute(['geometry'],node=>{
     if(node!=='geometry')return;
     const cached=this.prefetch?.take(world,b);
     if(cached){this.release(entry!);entry!.region=cached.region;entry!.lease=cached.lease;this.rebuilds++;return;}
     let lease:RenderingAllocation|undefined;
     try{
      const admit=(bytes:number)=>{lease=this.reserve(bytes,'frontier regional mesh');};
      let region:TerrainRegion;
      if(this.geometry==='surface'){
       region=valleySurfaceRegion(world,min,max,bytes=>{
        const scratch=this.reserve(bytes,'surface regional scratch');return ()=>scratch.release();
       },admit);
      }else{
       if(!halo){haloLease=this.reserve(HALO_BYTES,'frontier column halo');halo=new Uint8Array(HALO_BYTES);}
       region=frontierTerrainRegion(world,min,max,admit,halo);
      }
      if(!lease)throw Error('Missing regional allocation');
      this.release(entry!);entry!.region=region;entry!.lease=lease;this.rebuilds++;
     }catch(error){lease?.release();throw error;}
    });
    if(!entry.region)throw Error('Missing frontier region');
    floats+=entry.region.mesh.positions.length;
    if(floats/3>MAX_TERRAIN_VERTICES)throw Error('Frontier terrain geometry budget exceeded');
    ordered.push(entry);
   }
   const spans:MeshSpan[]=[];let emitted=0;
   for(let x=center.x-radius;x<=center.x+radius;x++)for(const entry of ordered){
    const {bounds:{min,max},region}=entry;if(x<min.x||x>max.x||!region)continue;
    const row=x-min.x,start=region.rows[row]!,end=region.rows[row+1]!;
    if(end>start){spans.push({mesh:region.mesh,start,end});emitted+=end-start;}
   }
   if(emitted!==floats)throw Error('Frontier region assembly mismatch');
   const result=consume(spans,floats);
   if(this.geometry==='surface')this.surfaceAssembly={center:{...center},radius,proof:surfaceProof(world,center,radius),keys};
   return result;
  }finally{haloLease?.release();this.building=false;}
 }
 withMesh<T>(world:PhysicalWorld,center:Position,radius:number,consume:(mesh:TerrainMesh)=>T):T{
  return this.withRows(world,center,radius,(spans,floats)=>{
   const scratch=this.reserve(floats*12,'frontier aggregate staging mesh');
   try{
    const out={positions:new Float32Array(floats),normals:new Float32Array(floats),colors:new Float32Array(floats)};let offset=0;
    for(const {mesh,start,end} of spans){for(const channel of ['positions','normals','colors'] as const)out[channel].set(mesh[channel].subarray(start,end),offset);offset+=end-start;}
    return consume(out);
   }finally{scratch.release();}
  });
 }
 withPackedMesh<T>(world:PhysicalWorld,center:Position,radius:number,consume:(packed:IndexedFrontierMesh)=>T):T{
  return this.withRows(world,center,radius,(spans,floats)=>{
   const count=floats/3;
   // Reserve worst-case interleaved and index backing (including possible
   // Uint32 -> Uint16 conversion) before allocation. Retain through upload.
   const bytes=count*(36+(count<=65536?2:6));
   const scratch=this.reserve(bytes,'frontier streamed GPU packing');
   this.packedBytes=bytes;
   try{
    const packed=indexFrontierSpans(spans,count,true);
    const result=consume(packed);this.packedBuilds++;this.avoidedAssemblyBytes+=floats*12;return result;
   }finally{this.packedBytes=0;scratch.release();}
  });
 }
 /** Borrow the exact successfully consumed mesh generation, never old retained
  * region arrays. A rebuild, failed consumer, resize/disposal by the renderer,
  * or different canonical dependency identity cannot expose a stale hit. */
 surfacePicker(world:PhysicalWorld,center:Position,radius:number){
  const stamp=this.surfaceAssembly;
  if(this.disposed||this.building||!stamp||stamp.radius!==radius||
   stamp.center.x!==center.x||stamp.center.y!==center.y||stamp.center.z!==center.z||
   !equal(stamp.proof,surfaceProof(world,center,radius)))return;
  return (origin:Position,direction:Position,limit=SURFACE_RAY_LIMIT):SurfaceHit|undefined=>{
   if(this.disposed||this.building||this.surfaceAssembly!==stamp)return;
   const length=Math.hypot(direction.x,direction.y,direction.z);
   if(![origin.x,origin.y,origin.z,length,limit].every(Number.isFinite)||length<1e-9||limit<=0||limit>SURFACE_RAY_LIMIT)return;
   const ray={x:direction.x/length,y:direction.y/length,z:direction.z/length};
   let best:SurfaceHit|undefined;
   for(const key of stamp.keys){
    const entry=this.entries.get(key),region=entry?.region as SurfaceRegion|undefined;
    if(!entry||!region||!region.sources)return;
    if(!intersects(entry.bounds,origin,ray,best?.distance??limit))continue;
    const hit=pickValleySurface(region,origin,ray,best?.distance??limit);
    if(hit&&(!best||hit.distance<best.distance))best=hit;
   }
   if(!best)return;
   const {solid,outward}=best,adjacent={x:solid.x+outward.x,y:solid.y+outward.y,z:solid.z+outward.z};
   if(voxel(world,solid)===null||voxel(world,adjacent)!==null)return;
   return best;
  };
 }
 report(){let bytes=0;for(const e of this.entries.values())bytes+=e.lease?.bytes??0;return {regions:this.entries.size,rebuilds:this.rebuilds,hits:this.hits,packedBuilds:this.packedBuilds,avoidedAssemblyBytes:this.avoidedAssemblyBytes,packedBytes:this.packedBytes,prefetch:this.prefetch?.report()??null,bytes,disposed:this.disposed};}
 dispose(){if(this.disposed)return;if(this.building)throw Error('Cannot dispose frontier regions during build');this.disposed=true;this.surfaceAssembly=undefined;this.prefetch?.dispose();for(const e of this.entries.values())this.retire(e);this.entries.clear();}
}
