import {terrainDependencies} from '../packages/world-kernel/index.js';
import type {PhysicalWorld} from '../packages/world-kernel/contracts.js';
import type {TerrainRegion} from './frontier-terrain.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import {captureRegionTerrain,regionKey,regionBytes,validRegionBounds,validRegionResult,REGION_JOB_BYTES,SURFACE_JOB_BYTES,type RegionGeometry,type RegionBounds,type RegionJob} from './frontier-region-job.js';
type Endpoint=Pick<Worker,'onmessage'|'onerror'|'onmessageerror'|'postMessage'|'terminate'>;
type Proof=readonly unknown[];
type Ready={proof:Proof;region:TerrainRegion;lease:RenderingAllocation};
type Pending={id:number;key:string;bounds:RegionBounds;proof:Proof;lease:RenderingAllocation;timer:ReturnType<typeof setTimeout>};
const MAX_READY=4, FOREGROUND_HEADROOM=512*1024;
const equal=(a:Proof,b:Proof)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
function proof(world:PhysicalWorld,b:RegionBounds):Proof{
 const {min,max}=b;return [world.seed,world.generator,world.version,...terrainDependencies(world,{x:min.x-1,y:min.y-1,z:min.z-1},{x:max.x+1,y:max.y+1,z:max.z+1})];
}
/** Opportunistic worker, never authoritative. One in-flight job, four ready
 * exact regions, and explicit backing admission. Render never waits for it. */
export class FrontierRegionPrefetch{
 private worker:Endpoint|undefined;private pending:Pending|undefined;
 private readonly ready=new Map<string,Ready>();private readonly skipped=new Map<string,Proof>();
 private plan:{directory:object;seed:number;generator:number|undefined;version:number;keys:string;wanted:Map<string,{bounds:RegionBounds;proof:Proof}>}|undefined;
 private id=0;private closed=false;private failure:string|undefined;
 private captures=0;private submitted=0;private completed=0;private hits=0;private rejected=0;private cancelled=0;
 constructor(private readonly owner:RenderingResources,private readonly makeWorker:()=>Endpoint=()=>new Worker(new URL('./frontier-region-worker.js',import.meta.url),{type:'module'}),private readonly timeout=2000,readonly geometry:RegionGeometry='voxel'){}
 private retireWorker(){
  const worker=this.worker;this.worker=undefined;
  if(worker){worker.onmessage=worker.onerror=worker.onmessageerror=null;worker.terminate();}
 }
 private retirePending(){
  const p=this.pending;this.pending=undefined;
  if(p){clearTimeout(p.timer);p.lease.release();}
 }
 private fail(reason:string){this.failure=reason;this.plan=undefined;this.retirePending();this.retireWorker();for(const r of this.ready.values())r.lease.release();this.ready.clear();this.skipped.clear();}
 private prepareWorker(){
  if(this.worker)return true;
  try{
   const worker=this.makeWorker();this.worker=worker;
   worker.onmessage=event=>{
    if(this.closed||this.worker!==worker)return;
    const p=this.pending;
    if(!p||!validRegionResult(event.data,p.id,p.bounds,this.geometry)){this.fail('Invalid frontier worker result');return;}
    clearTimeout(p.timer);this.pending=undefined;
    const r=event.data;
    if('capacity' in r){p.lease.release();this.skipped.set(p.key,p.proof);this.rejected++;return;}
    try{
     p.lease.resize(regionBytes(r.region),()=>{});
     this.ready.set(p.key,{proof:p.proof,region:r.region,lease:p.lease});this.completed++;
    }catch(error){p.lease.release();this.fail(String(error));}
   };
   worker.onerror=event=>{event.preventDefault();if(this.worker===worker)this.fail('Frontier worker error');};
   worker.onmessageerror=()=>{if(this.worker===worker)this.fail('Frontier worker message error');};
   return true;
  }catch(error){this.fail(String(error));return false;}
 }
 prepare(world:PhysicalWorld,bounds:readonly RegionBounds[]){
  if(this.closed||this.failure)return;
  const directory=world.version===2?world.chunks:world.edits,keys=bounds.map(regionKey).join('|');
  if(!this.plan||this.plan.directory!==directory||this.plan.seed!==world.seed||this.plan.generator!==world.generator||this.plan.version!==world.version||this.plan.keys!==keys){
   const wanted=new Map<string,{bounds:RegionBounds;proof:Proof}>();
   for(const b of bounds)if(validRegionBounds(b))wanted.set(regionKey(b),{bounds:b,proof:proof(world,b)});
   this.plan={directory,seed:world.seed,generator:world.generator,version:world.version,keys,wanted};
  }
  const wanted=this.plan.wanted;
  for(const [key,r] of this.ready){const w=wanted.get(key);if(!w||!equal(r.proof,w.proof)){r.lease.release();this.ready.delete(key);}}
  for(const [key,old] of this.skipped){const w=wanted.get(key);if(!w||!equal(old,w.proof))this.skipped.delete(key);}
  if(this.pending){const w=wanted.get(this.pending.key);if(!w||!equal(w.proof,this.pending.proof)){this.cancelled++;this.retirePending();this.retireWorker();}}
  if(this.pending||this.ready.size>=MAX_READY)return;
  for(const [key,w] of wanted){
   if(this.ready.has(key)||this.skipped.has(key))continue;
   const jobBytes=this.geometry==='surface'?SURFACE_JOB_BYTES:REGION_JOB_BYTES;
   if(this.owner.limit-this.owner.report().bytes<jobBytes+FOREGROUND_HEADROOM)return; // before snapshot allocation
   this.captures++;const terrain=captureRegionTerrain(world,w.bounds);
   if(!terrain){this.skipped.set(key,w.proof);this.rejected++;continue;}
   if(!this.prepareWorker()||!this.worker)return;
   if(this.id>=Number.MAX_SAFE_INTEGER){this.fail('Frontier worker generation exhausted');return;}
   const lease=this.owner.reserve(jobBytes,'frontier worker result and halo');
   const id=++this.id,timer=setTimeout(()=>{if(this.pending?.id===id)this.fail('Frontier worker deadline exceeded');},this.timeout);
   this.pending={id,key,bounds:w.bounds,proof:w.proof,lease,timer};
   const job:RegionJob={id,bounds:w.bounds,terrain,...(this.geometry==='surface'?{geometry:'surface' as const}:{})};
   try{this.worker.postMessage(job);this.submitted++;}catch(error){this.fail(String(error));}
   return;
  }
 }
 take(world:PhysicalWorld,b:RegionBounds):{region:TerrainRegion;lease:RenderingAllocation}|undefined{
  if(this.closed||this.failure||!validRegionBounds(b))return;
  const key=regionKey(b),r=this.ready.get(key);if(!r)return;
  this.ready.delete(key);
  if(!equal(r.proof,proof(world,b))){r.lease.release();this.rejected++;return;}
  this.hits++;return {region:r.region,lease:r.lease};
 }
 // GPU admission always takes precedence over speculative worker ownership.
 trim(){this.plan=undefined;this.retirePending();this.retireWorker();for(const r of this.ready.values())r.lease.release();this.ready.clear();this.skipped.clear();}
 dispose(){if(this.closed)return;this.closed=true;this.trim();}
 report(){return {captures:this.captures,submitted:this.submitted,completed:this.completed,hits:this.hits,rejected:this.rejected,cancelled:this.cancelled,ready:this.ready.size,pending:!!this.pending,failure:this.failure??null,bytes:(this.pending?.lease.bytes??0)+[...this.ready.values()].reduce((n,r)=>n+r.lease.bytes,0),disposed:this.closed};}
}
