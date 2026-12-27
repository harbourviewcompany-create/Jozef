// Session-local aggregates only. Never collect URLs, names, positions or payloads.
import {MAX_SURFACE_PIXELS} from './render-surface.js';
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
 if(new URLSearchParams(location.search).get('profile')!=='1')return;
 const output=document.createElement('pre');
 output.id='profile';output.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px';
 document.querySelector('main')?.append(output);
 const simulation=samples(),input=samples(),frames=samples(),classic=samples(),valley=samples(),walking=samples(),switches=samples(),sync=samples(),recovery=samples();
 let previous:number|undefined,switched:number|undefined,offline:number|undefined;
 let failures=0,resumes=0,losses=0,revision=0,bytes=0,retries=0;
 let renderBytes=0,peakRenderBytes=0,renderSamples=0;
 let frontier:{figureUploads:number;figureCount:number;drawCalls:number;submitted:number;available:number;rebuilds:number}|undefined;
 const budgets={frameP95:33.4,frameP99:66.7,simulationP95:4,inputP95:100};
 function assess(value:ReturnType<ReturnType<typeof samples>['report']>,metric:'p95'|'p99',limit:number){return {limit,observed:value[metric],samples:value.windowCount,status:value.windowCount<120?'insufficient-samples':value[metric]<=limit?'pass':'fail'};}
 function publish(){
  if(document.hidden)return;
  const frame=frames.report(),sim=simulation.report(),latency=input.report();
  output.textContent=JSON.stringify({frontier,renderResources:{bytes:renderBytes,peakBytes:peakRenderBytes,limit:renderBytesLimit,samples:renderSamples,status:renderSamples===0?'insufficient-samples':peakRenderBytes<=renderBytesLimit?'pass':'fail'},budgets:{frameP95:assess(frame,'p95',budgets.frameP95),frameP99:assess(frame,'p99',budgets.frameP99),simulationP95:assess(sim,'p95',budgets.simulationP95),inputP95:assess(latency,'p95',budgets.inputP95)},revision,failures,resumes,losses,retries,bytes,
   simulation:sim,input:latency,frame,classic:classic.report(),valley:valley.report(),walking:walking.report(),
   switches:switches.report(),sync:sync.report(),recovery:recovery.report()},null,1);
 }
 document.addEventListener('visibilitychange',()=>{
  previous=undefined;switched=undefined;
  if(!document.hidden)resumes++;
 });
 window.addEventListener('error',()=>failures++);
 window.addEventListener('unhandledrejection',()=>failures++);
 const timer=setInterval(publish,1000);
 window.addEventListener('pagehide',event=>{if(!event.persisted)clearInterval(timer);});
 publish();
 return {
  frame(now:number){
   if(document.hidden)return;
   if(previous!==undefined)frames.add(now-previous);
   previous=now;
  },
  simulation(start:number){simulation.add(performance.now()-start);},
  input(start:number){input.add(performance.now()-start);},
  change(){switched=performance.now();},
  draw(view:'classic'|'valley'|'walking',start:number){
   const end=performance.now();
   ({classic,valley,walking})[view].add(end-start);
   if(switched!==undefined){switches.add(end-switched);switched=undefined;}
  },
  resources(ownedBytes:number,ownedPeak=ownedBytes){renderBytes=ownedBytes;peakRenderBytes=Math.max(peakRenderBytes,ownedPeak);renderSamples++;},
  gpu(value:{figureUploads:number;figureCount:number;drawCalls:number;submitted:number;available:number;rebuilds:number}){frontier={figureUploads:value.figureUploads,figureCount:value.figureCount,drawCalls:value.drawCalls,submitted:value.submitted,available:value.available,rebuilds:value.rebuilds};},
  error(){failures++;},
  loss(){losses++;},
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
