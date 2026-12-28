import {RAY_SAMPLE_BYTES} from '../packages/presentation/camera.js';
import type {TerrainReadModel} from '../packages/world-kernel/contracts.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import {captureRasterTerrain,validRasterView,validRasterResult,type RasterJob,type RasterResult,type RasterView} from './raster-job.js';
type Endpoint=Pick<Worker,'onmessage'|'onerror'|'onmessageerror'|'postMessage'|'terminate'>;
type Pending={id:number;view:RasterView;lease:RenderingAllocation;timer:ReturnType<typeof setTimeout>;result?:RasterResult};
// Exactly one generation owns work/transfer buffers. A consumer may copy
// or synchronously replace an equally sized, independently admitted backing
// before this lease is released. Retaining unaccounted buffers is forbidden.
export class RasterWorkerClient {
 private worker:Endpoint|undefined;
 private cacheLease:RenderingAllocation|undefined;
 private pending:Pending|undefined;
 private generation=0;
 private disposed=false;
 private consuming=false;
 private failure:string|undefined;
 constructor(private readonly owner:RenderingResources,private readonly wake:()=>void,private readonly makeWorker:()=>Endpoint=()=>new Worker(new URL('./raster-worker.js',import.meta.url),{type:'module'}),private readonly timeoutMs=2000){
  if(!Number.isFinite(timeoutMs)||timeoutMs<=0)throw Error('Invalid raster timeout');
 }
 private retireWorker(){
  const worker=this.worker;this.worker=undefined;
  if(worker){worker.onmessage=worker.onerror=worker.onmessageerror=null;worker.terminate();}
  this.cacheLease?.release();this.cacheLease=undefined;
 }
 private retireJob(){
  const p=this.pending;this.pending=undefined;
  if(p){clearTimeout(p.timer);p.lease.release();}
 }
 private fail(message:string){
  if(this.disposed)return;
  this.failure=message;this.retireJob();this.retireWorker();this.wake();
 }
 private prepare(){
  if(this.worker)return true;
  if(this.owner.limit-this.owner.report().bytes<RAY_SAMPLE_BYTES)return false;
  const lease=this.owner.reserve(RAY_SAMPLE_BYTES,'raster worker ray sample pool');
  try{
   const worker=this.makeWorker();this.worker=worker;this.cacheLease=lease;
   worker.onmessage=event=>{
    if(this.worker!==worker||this.disposed)return;
    const p=this.pending;
    if(!p||p.result||!validRasterResult(event.data,p.id,p.view)){this.fail('Invalid or duplicate raster worker result');return;}
    clearTimeout(p.timer);p.result=event.data;this.wake();
   };
   worker.onerror=event=>{event.preventDefault();if(this.worker===worker)this.fail('Raster worker error: '+event.message);};
   worker.onmessageerror=()=>{if(this.worker===worker)this.fail('Raster worker message error');};
   return true;
  }catch(error){this.retireWorker();lease.release();this.failure=String(error);return false;}
 }
 warm(){return !this.disposed&&!this.failure&&this.prepare();}
 submit(world:TerrainReadModel,view:RasterView):number|undefined{
  if(this.disposed||this.failure||this.pending||this.consuming||!validRasterView(view))return;
  const terrain=captureRasterTerrain(world,view.p);
  if(!terrain)return; // explicit admission fallback; never truncate input
  const bytes=view.columns*view.rows*8;
  if(this.owner.limit-this.owner.report().bytes<bytes+(this.worker?0:RAY_SAMPLE_BYTES))return;
  if(!this.prepare()||!this.worker)return;
  if(this.generation>=Number.MAX_SAFE_INTEGER){this.fail('Raster worker generation exhausted');return;}
  const id=++this.generation,lease=this.owner.reserve(bytes,'raster worker transferable image and depth');
  const ownedView={...view,p:{...view.p}};
  const timer=setTimeout(()=>{if(this.pending?.id===id)this.fail('Raster worker deadline exceeded');},this.timeoutMs);
  this.pending={id,view:ownedView,lease,timer};
  const job:RasterJob={id,terrain,view:ownedView};
  try{this.worker.postMessage(job);return id;}
  catch(error){this.fail('Raster worker submission failed: '+String(error));return;}
 }
 consume(id:number,apply:(result:RasterResult)=>void):boolean{
  const p=this.pending;if(this.disposed||!p||p.id!==id||!p.result)return false;
  // Remove generation before callback; keep the allocation admitted until
  // the callback copies or adopts into an existing admitted backing.
  // Reentrant submission is blocked while the generations coexist.
  this.pending=undefined;this.consuming=true;
  try{apply(p.result);return true;}finally{this.consuming=false;p.lease.release();}
 }
 cancel(){
  if(this.disposed)return;
  const running=this.pending&&!this.pending.result;this.retireJob();
  if(running)this.retireWorker();
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.retireJob();this.retireWorker();}
 report(){return {disposed:this.disposed,failure:this.failure,generation:this.generation,pending:this.pending?.id,ready:!!this.pending?.result,bytes:(this.cacheLease?.bytes??0)+(this.pending?.lease.bytes??0)};}
}
