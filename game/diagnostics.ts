// Session-local aggregates only. Never collect URLs, names, positions or payloads.
import {PERFORMANCE_GATE_VERSION,frameBudgets,assessPerformance,SIMULATION_P95_LIMIT} from './performance-budgets.js';
import {MAX_SURFACE_PIXELS} from './render-surface.js';
import {createEnduranceControl} from './endurance.js';
import {MovementLatency} from './movement-latency.js';
import type {Position} from '../packages/world-kernel/contracts.js';
import {FrameAttribution} from './frame-attribution.js';
import type {createStage} from './stage.js';
// Existing total allocation gate, now also counting renderer-owned foliage.
// Includes two viewport surfaces and the bounded RGBA raster/pixel/depth buffers.
const renderBytesLimit=2*MAX_SURFACE_PIXELS*4+400*400*12;
function samples(){
 const values=new Float64Array(512);
 let count=0,peak=0;
 function add(ms:number){
  if(!Number.isFinite(ms)||ms<0)return;
  values[count++%values.length]=ms;
  peak=Math.max(peak,ms);
 }
 function report(){
  const window=values.slice(0,Math.min(count,values.length)).sort();
  return {count,windowCount:window.length,p99:window[Math.ceil(window.length*.99)-1]??0,p95:window[Math.ceil(window.length*.95)-1]??0,peak:Math.ceil(peak)};
 }
 return {add,report};
}
export function diagnostics(){
 const params=new URLSearchParams(location.search),panel=params.get('profile')==='1',enduranceRequested=params.get('endurance')==='1';
 if(!panel&&!enduranceRequested)return;
 const endurance=enduranceRequested?createEnduranceControl(renderBytesLimit):undefined;
 const trace=params.get('traceFrames')==='1'?new FrameAttribution():undefined;
 const traceWindow=window as Window&{jozefFrameTrace?:()=>ReturnType<FrameAttribution['report']>};
 // Expose raw trace only on explicit diagnostic request, read on demand. Do
 // not serialize hundreds of rows into the visible profile every second.
 if(trace)traceWindow.jozefFrameTrace=()=>trace.report();
 let lastTraceGPU=0,lastTraceRaster=0,traceBackend:'classic'|'valley'|'canvas-first'|'frontier'='classic';
 const output=document.createElement('pre');
 output.id='profile';output.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px';
 if(panel)document.querySelector('main')?.append(output);
 const movements=new MovementLatency();
 const simulation=samples(),input=samples(),frames=samples(),classic=samples(),valley=samples(),walking=samples(),switches=samples(),sync=samples(),recovery=samples();
 let previous:number|undefined,switched:number|undefined,offline:number|undefined;
 let failures=0,resumes=0,losses=0,revision=0,bytes=0,retries=0;
 let renderBytes=0,peakRenderBytes=0,renderSamples=0,underlayPixels=0,peakUnderlayPixels=0;
 type GPUCounters={verticalGenerations:{hits:number;stores:number;evictions:number;rejected:number;retained:number;bytes:number};opaqueMode:string;extendedFrames:number;extendedPrefixIndices:number;boundedSkyFrames:number;boundedSkyFallbacks:number;figureUploads:number;figureCount:number;drawCalls:number;submitted:number;available:number;rebuilds:number;terrainRebuilds:number;decorRebuilds:number;staticUploads:number;staticReuses:number;regions:{regions:number;rebuilds:number;hits:number;bytes:number;disposed:boolean}};
 let frontier:GPUCounters|undefined,displayBacking:ReturnType<ReturnType<typeof createStage>['report']>|undefined;
 function publish(){
  if(document.hidden)return;
  const frame=frames.report(),sim=simulation.report(),latency=input.report(),movement=movements.report();
  const frameGates=frameBudgets(frame.p95,frame.p99,frame.windowCount);
  const common={simulationP95:assessPerformance(sim.p95,sim.windowCount,SIMULATION_P95_LIMIT),inputP95:assessPerformance(latency.p95,latency.windowCount,100),movementSubmissionP95:movement.budget};
  output.textContent=JSON.stringify({performanceGateVersion:PERFORMANCE_GATE_VERSION,frontier,displayBacking,opaqueUnderlay:{omittedPixels:underlayPixels,peakOmittedPixels:peakUnderlayPixels},renderResources:{bytes:renderBytes,peakBytes:peakRenderBytes,limit:renderBytesLimit,samples:renderSamples,status:renderSamples===0?'insufficient-samples':peakRenderBytes<=renderBytesLimit?'pass':'fail'},budgets:{...frameGates.production,...common},previewBudgets:{...frameGates.preview,...common},revision,failures,resumes,losses,retries,bytes,
   simulation:sim,input:latency,inputMetric:'command admission only; not visible latency',movementSubmission:movement,movementMetric:'solo 3D movement admission to first submitted directed transform change; not physical display scanout',frame,classic:classic.report(),valley:valley.report(),walking:walking.report(),
   switches:switches.report(),sync:sync.report(),recovery:recovery.report()},null,1);
 }
 document.addEventListener('visibilitychange',()=>{
  previous=undefined;switched=undefined;trace?.interrupt();
  if(document.hidden){endurance?.interrupt();movements.interrupt();}else resumes++;
 });
 window.addEventListener('error',()=>{failures++;endurance?.error();});
 window.addEventListener('unhandledrejection',()=>{failures++;endurance?.error();});
 const timer=panel?setInterval(publish,1000):undefined;
 window.addEventListener('pagehide',event=>{endurance?.interrupt();trace?.interrupt();movements.interrupt();if(!event.persisted){if(timer!==undefined)clearInterval(timer);if(trace)delete traceWindow.jozefFrameTrace;}});
 if(panel)publish();
 return {
  frame(now:number){
   if(document.hidden)return;
   trace?.begin(now,performance.now());
   if(previous!==undefined)frames.add(now-previous);
   previous=now;endurance?.frame(now);
  },
  simulation(start:number,inFrame=true){const elapsed=performance.now()-start;simulation.add(elapsed);endurance?.simulation(elapsed);if(inFrame)trace?.simulation(elapsed);},
  input(start:number){input.add(performance.now()-start);},
  movementAccepted(id:string,revision:number,started:number,dx:number,dz:number,origin?:Position){movements.accept(id,revision,started,dx,dz,origin);},
  movementRejected(){movements.reject();},
  movementForwarded(){movements.forward();},
  movementCommitted(id:string,revision:number,position:Position){movements.commit(id,revision,performance.now(),position);},
  movementFrame(revision:number,visual:Position){return movements.frame(revision,performance.now(),visual);},
  movementInterrupted(){movements.interrupt();},
  change(){switched=performance.now();trace?.transition();lastTraceGPU=lastTraceRaster=0;},
  draw(view:'classic'|'valley'|'walking',start:number){
   const end=performance.now();
   ({classic,valley,walking})[view].add(end-start);trace?.draw(end-start,traceBackend);
   if(switched!==undefined){switches.add(end-switched);switched=undefined;}
  },
  resources(ownedBytes:number,ownedPeak=ownedBytes,allocations=0,view:'classic'|'valley'|'canvas-first'|'frontier'='classic'){renderBytes=ownedBytes;peakRenderBytes=Math.max(peakRenderBytes,ownedPeak);renderSamples++;endurance?.resources(ownedBytes,allocations,view,ownedPeak);if(trace)traceBackend=view;},
  displayBacking(value:ReturnType<ReturnType<typeof createStage>['report']>){displayBacking=value;},
  opaqueUnderlay(pixels:number){underlayPixels=pixels;peakUnderlayPixels=Math.max(peakUnderlayPixels,pixels);},
  gpu(value:GPUCounters){if(trace){trace.geometry(value.rebuilds>=lastTraceGPU?value.rebuilds-lastTraceGPU:value.rebuilds);lastTraceGPU=value.rebuilds;}frontier={verticalGenerations:value.verticalGenerations,opaqueMode:value.opaqueMode,extendedFrames:value.extendedFrames,extendedPrefixIndices:value.extendedPrefixIndices,boundedSkyFrames:value.boundedSkyFrames,boundedSkyFallbacks:value.boundedSkyFallbacks,figureUploads:value.figureUploads,figureCount:value.figureCount,drawCalls:value.drawCalls,submitted:value.submitted,available:value.available,rebuilds:value.rebuilds,terrainRebuilds:value.terrainRebuilds,decorRebuilds:value.decorRebuilds,staticUploads:value.staticUploads,staticReuses:value.staticReuses,regions:value.regions};},
  traceActive:!!trace,
  rendererStart(){trace?.rendererBegin(performance.now());},
  rendererEnd(){trace?.rendererEnd(performance.now());},
  raster(rebuilds:number){if(trace){trace.geometry(rebuilds>=lastTraceRaster?rebuilds-lastTraceRaster:rebuilds);lastTraceRaster=rebuilds;}},
  finishFrame(){trace?.finish(performance.now());},
  error(){failures++;endurance?.error();},
  loss(){losses++;endurance?.error();},
  interruption(){retries++;offline??=performance.now();},
  response(start:number,body:string,current:number){
   const now=performance.now();
   sync.add(now-start);revision=current;
   bytes+=new TextEncoder().encode(body).byteLength;
   if(offline!==undefined){recovery.add(now-offline);offline=undefined;}
  }
 };
}
export type Profile=ReturnType<typeof diagnostics>;
