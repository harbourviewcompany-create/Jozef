// Opt-in forensic record, separate from the unchanged acceptance sampler.
// A requestAnimationFrame interval belongs to work following the PREVIOUS
// callback's timestamp, not to the callback that observes the ending timestamp.
export const FRAME_ATTRIBUTION_CAPACITY=512;
type Backend='none'|'classic'|'valley'|'canvas-first'|'frontier';
type Work={callbackStart:number;callbackMs:number|null;simulationMs:number;drawMs:number;rendererStart:number|undefined;rendererMs:number;backend:Backend;geometryRebuilds:number;transition:boolean};
type Sample={intervalMs:number;callbackMs:number|null;simulationMs:number;drawMs:number;rendererMs:number;backend:Backend;geometryRebuilds:number;transition:boolean;unattributedMs:number|null};
export class FrameAttribution{
 private readonly ring:(Sample|undefined)[]=new Array(FRAME_ATTRIBUTION_CAPACITY);
 private count=0;private previousTimestamp:number|undefined;private work:Work|undefined;private transitionPending=false;
 begin(timestamp:number,callbackStart:number){
  const w=this.work,t=this.previousTimestamp;
  if(t!==undefined&&w&&Number.isFinite(timestamp-t)&&timestamp>=t){
   const intervalMs=timestamp-t;
   this.ring[this.count++%FRAME_ATTRIBUTION_CAPACITY]={intervalMs,callbackMs:w.callbackMs,simulationMs:w.simulationMs,drawMs:w.drawMs,rendererMs:w.rendererMs,backend:w.backend,geometryRebuilds:w.geometryRebuilds,transition:w.transition,unattributedMs:w.callbackMs===null?null:Math.max(0,intervalMs-w.callbackMs)};
  }
  this.previousTimestamp=timestamp;
  this.work={callbackStart,callbackMs:null,simulationMs:0,drawMs:0,rendererStart:undefined,rendererMs:0,backend:'none',geometryRebuilds:0,transition:false};
 }
 simulation(ms:number){if(this.work)this.work.simulationMs=ms;}
 rendererBegin(now:number){if(this.work)this.work.rendererStart=now;}
 rendererEnd(now:number){if(this.work&&this.work.rendererStart!==undefined){this.work.rendererMs=now-this.work.rendererStart;this.work.rendererStart=undefined;}}
 draw(ms:number,backend:Backend){if(this.work){this.work.drawMs=ms;this.work.backend=backend;this.work.transition=this.transitionPending;this.transitionPending=false;}}
 geometry(rebuilds:number){if(this.work)this.work.geometryRebuilds+=rebuilds;}
 transition(){this.transitionPending=true;}
 finish(now:number){if(this.work)this.work.callbackMs=now-this.work.callbackStart;}
 interrupt(){this.previousTimestamp=undefined;this.work=undefined;this.transitionPending=false;}
 report(){
  const length=Math.min(this.count,FRAME_ATTRIBUTION_CAPACITY),samples:Sample[]=[];
  for(let i=this.count-length;i<this.count;i++){const s=this.ring[i%FRAME_ATTRIBUTION_CAPACITY];if(s)samples.push({...s});}
  return {count:this.count,windowCount:length,samples,note:'Intervals are attributed to preceding callback. Unattributed remainder includes scheduling, browser/GPU/layout/paint/presentation and measurement overlap; not an isolated compositor or GPU duration.'};
 }
}
