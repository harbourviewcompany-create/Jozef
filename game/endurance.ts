// Opt-in local evidence recorder. No save contents, network requests, device IDs,
// command payloads, or telemetry are recorded. Ordinary play allocates nothing.
import {PERFORMANCE_GATE_VERSION,frameBudgets,assessPerformance,SIMULATION_P95_LIMIT} from './performance-budgets.js';
export const ENDURANCE_DURATION_MS=30*60*1000;
const MAX_SAMPLES=432_001; // 240Hz for 30 minutes; overflow is a failed capture.
const MEMORY_LIMIT=16*1024*1024;
type View='classic'|'valley'|'canvas-first'|'frontier';
function samples(){
 const values=new Float64Array(MAX_SAMPLES);let count=0,overflow=false;
 return {add(value:number){if(!Number.isFinite(value)||value<0){overflow=true;return;}if(count>=values.length){overflow=true;return;}values[count++]=value;},
  summary(){const sorted=values.subarray(0,count).sort(),at=(q:number)=>sorted[Math.ceil(count*q)-1]??null;return {samples:count,p95:at(.95),p99:at(.99),peak:sorted[count-1]??null,overflow};}};
}
export class EnduranceCapture{
 private readonly frames=samples();private readonly simulations=samples();
 private started:number|undefined;private previous:number|undefined;private stopped=false;private interruptions=0;private errors=0;
 private minBytes=Infinity;private peakBytes=0;private peakAllocations=0;private resourceSamples=0;
 private readonly views:Partial<Record<View,{samples:number;lastBytes:number;peakBytes:number;lastAllocations:number;peakAllocations:number}>>={};
 start(now:number){if(this.started!==undefined||!Number.isFinite(now))throw Error('Invalid endurance start');this.started=now;}
 frame(now:number){if(this.started===undefined||this.stopped)return false;if(this.previous!==undefined)this.frames.add(now-this.previous);this.previous=now;return now-this.started>=ENDURANCE_DURATION_MS;}
 simulation(ms:number){if(this.started!==undefined&&!this.stopped)this.simulations.add(ms);}
 interrupt(){if(this.started!==undefined&&!this.stopped){this.interruptions++;this.previous=undefined;}}
 error(){if(this.started!==undefined&&!this.stopped)this.errors++;}
 resources(bytes:number,allocations:number,view:View,ownedPeak=bytes){if(this.started===undefined||this.stopped)return;
  this.minBytes=Math.min(this.minBytes,bytes);this.peakBytes=Math.max(this.peakBytes,ownedPeak);this.peakAllocations=Math.max(this.peakAllocations,allocations);this.resourceSamples++;
  const v=this.views[view]??={samples:0,lastBytes:bytes,peakBytes:0,lastAllocations:allocations,peakAllocations:0};
  v.samples++;v.lastBytes=bytes;v.peakBytes=Math.max(v.peakBytes,bytes);v.lastAllocations=allocations;v.peakAllocations=Math.max(v.peakAllocations,allocations);
 }
 stop(now:number,resourceLimit:number){
  if(this.started===undefined||this.stopped)throw Error('Invalid endurance stop');this.stopped=true;
  const duration=now-this.started,frame=this.frames.summary(),simulation=this.simulations.summary();
  const gates=frameBudgets(frame.p95,frame.p99,frame.samples),simulationP95=assessPerformance(simulation.p95,simulation.samples,SIMULATION_P95_LIMIT);
  const minimumFrames=Math.floor(ENDURANCE_DURATION_MS/66.7);
  const complete=duration>=ENDURANCE_DURATION_MS&&!this.interruptions&&!frame.overflow&&!simulation.overflow&&frame.samples>=minimumFrames;
  return {durationMs:duration,requiredDurationMs:ENDURANCE_DURATION_MS,minimumFrames,complete,interruptions:this.interruptions,errors:this.errors,frame,simulation,
   performanceGateVersion:PERFORMANCE_GATE_VERSION,budgets:{...gates.production,simulationP95},previewBudgets:{...gates.preview,simulationP95},
   resources:{samples:this.resourceSamples,minBytes:this.resourceSamples?this.minBytes:null,peakBytes:this.peakBytes,peakAllocations:this.peakAllocations,limit:resourceLimit,status:!this.resourceSamples?'insufficient-samples':this.peakBytes<=resourceLimit?'pass':'fail',views:this.views},
   // Aggregate counts are evidence, not proof of zero leaks across transitions.
   lifecycleLeaks:'requires transition-specific comparison',inputToVisible:'not measured'};
 }
}
type MemoryResult={bytes:number|null;status:string};
async function memory():Promise<MemoryResult>{
 const perf=performance as Performance&{measureUserAgentSpecificMemory?:()=>Promise<{bytes:number}>};
 if(typeof perf.measureUserAgentSpecificMemory!=='function'||!crossOriginIsolated)return {bytes:null,status:'unavailable (API or isolation not supported)'};
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const r=await Promise.race([perf.measureUserAgentSpecificMemory(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('memory deadline')),5000);})]);
  return Number.isFinite(r.bytes)&&r.bytes>=0?{bytes:r.bytes,status:'user-agent memory proxy'}:{bytes:null,status:'invalid measurement'};
 }catch{return {bytes:null,status:'unavailable or timed out'};}finally{if(timer!==undefined)clearTimeout(timer);}
}
export function createEnduranceControl(resourceLimit:number){
 const button=document.createElement('button');button.id='endurance-record';button.type='button';button.textContent='Start 30-min test';
 button.style.cssText='position:absolute;z-index:6;left:50%;top:max(4px,env(safe-area-inset-top));transform:translateX(-50%);min-height:44px;padding:6px 12px;background:#10282d;color:#fff;border:1px solid #bdcba9;border-radius:10px';
 document.querySelector('main')?.append(button);
 let active:EnduranceCapture|undefined,baseline:MemoryResult|undefined,report:object|undefined,ending=false;
 async function stop(now:number){
  if(!active||ending)return;ending=true;const capture=active.stop(now,resourceLimit);
  button.disabled=true;button.textContent='Finalizing test…';const final=await memory();active=undefined;
  const growth=baseline?.bytes!=null&&final.bytes!=null?final.bytes-baseline.bytes:null;
  report={...capture,environment:{userAgent:navigator.userAgent,dpr:devicePixelRatio,width:screen.width,height:screen.height,physicalDevice:'operator must independently attest'},
   memory:{baseline,final,growthBytes:growth,limit:MEMORY_LIMIT,status:growth===null?'unavailable':growth<=MEMORY_LIMIT?'proxy-pass':'proxy-fail',retainedHeap:'not directly measured'},
   note:'Native-device and exact-source provenance must be recorded by the operator. This report never certifies a physical device automatically.'};
  button.disabled=false;button.textContent='Export test report';
 }
 button.onclick=async()=>{
  if(report){const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='jozef-endurance-report.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
  if(active){void stop(performance.now());return;}
  if(ending)return;button.disabled=true;button.textContent='Measuring baseline…';
  const capture=new EnduranceCapture();baseline=await memory();if(document.hidden){button.disabled=false;button.textContent='Start 30-min test';return;}capture.start(performance.now());active=capture;button.disabled=false;button.textContent='Stop 30-min test';
 };
 return {frame(now:number){if(active?.frame(now))void stop(now);},simulation(ms:number){active?.simulation(ms);},resources(bytes:number,allocations:number,view:View,ownedPeak=bytes){active?.resources(bytes,allocations,view,ownedPeak);},interrupt(){active?.interrupt();},error(){active?.error();}};
}
