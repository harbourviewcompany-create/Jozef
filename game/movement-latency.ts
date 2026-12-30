import type {Position} from '../packages/world-kernel/contracts.js';

// Diagnostic only: admitted solo move -> durable receipt -> first successfully
// submitted transform in the commanded direction. No claim of screen scanout.
// Only aggregate timings leave this bounded session-local tracker.
type Pending={revision:number;started:number;dx:number;dz:number;origin?:Position;commit?:{at:number;x:number;z:number};firstFrameAt?:number};
const CAPACITY=64,WINDOW=512,LIMIT=100,MIN_PROGRESS=.000001;
const finite=(n:number)=>Number.isFinite(n);
export class MovementLatency{
 private readonly pending=new Map<string,Pending>();
 private readonly values=new Float64Array(WINDOW);
 private readonly durable=new Float64Array(WINDOW);
 // Paired samples, not a subtraction of two unrelated percentile values.
 private readonly commitToFirst=new Float64Array(WINDOW);
 private readonly firstToDirected=new Float64Array(WINDOW);
 private readonly commitToDirected=new Float64Array(WINDOW);
 private readonly firstDirected=new Uint8Array(WINDOW);
 private count=0;private accepted=0;private rejected=0;private forwarded=0;
 private coalesced=0;private interrupted=0;private overflow=0;private invalid=0;
 private peak=0;
 private previous:Position|undefined;
 accept(id:string,revision:number,started:number,dx:number,dz:number,origin?:Position){
  this.accepted++;
  if(!id||!Number.isSafeInteger(revision)||revision<1||!finite(started)||started<0||
     !(origin?finite(origin.x)&&finite(origin.z)&&finite(dx)&&finite(dz)&&Math.hypot(dx,dz)>0&&Math.hypot(dx,dz)<=1:Number.isInteger(dx)&&Number.isInteger(dz)&&Math.abs(dx)+Math.abs(dz)===1)||this.pending.has(id)){
   this.invalid++;return;
  }
  if(this.pending.size>=CAPACITY){this.overflow++;return;}
  this.pending.set(id,{revision,started,dx,dz,...(origin?{origin:{...origin}}:{})});
 }
 reject(){this.rejected++;}
 forward(){this.forwarded++;}
 commit(id:string,revision:number,now:number,position:Position){
  const p=this.pending.get(id);if(!p)return;
  if(p.revision!==revision||p.commit||!finite(now)||now<p.started||!finite(position.x)||!finite(position.z)){
   this.pending.delete(id);this.invalid++;return;
  }
  p.commit={at:now,x:position.x,z:position.z};
 }
 // Only call after successful renderer submission, never a simulation tick.
 // A first interpolated frame at progress zero is not visible movement.
 frame(revision:number,now:number,visual:Position):number|undefined{
  const previous=this.previous;
  this.previous=finite(visual.x)&&finite(visual.z)?visual:undefined;
  let submitted:number|undefined;
  for(const [id,p] of this.pending){
   if(revision<p.revision)continue;
   if(revision>p.revision){this.pending.delete(id);this.coalesced++;continue;}
   if(!p.commit||!finite(now)||now<p.commit.at||!finite(visual.x)||!finite(visual.z)){
    this.pending.delete(id);this.invalid++;continue;
   }
   const first=p.firstFrameAt===undefined;
   p.firstFrameAt??=now;
   if(now<p.firstFrameAt){this.pending.delete(id);this.invalid++;continue;}
   const progress=p.dx*(visual.x-(p.origin?.x??p.commit.x-p.dx))+p.dz*(visual.z-(p.origin?.z??p.commit.z-p.dz));
   const change=previous?p.dx*(visual.x-previous.x)+p.dz*(visual.z-previous.z):0;
   if(progress<=MIN_PROGRESS||change<=MIN_PROGRESS)continue;
   const ms=now-p.started,slot=this.count%WINDOW;
   this.values[slot]=ms;this.durable[slot]=p.commit.at-p.started;
   this.commitToFirst[slot]=p.firstFrameAt-p.commit.at;
   this.firstToDirected[slot]=now-p.firstFrameAt;
   this.commitToDirected[slot]=now-p.commit.at;
   this.firstDirected[slot]=first?1:0;
   this.count++;this.peak=Math.max(this.peak,ms);this.pending.delete(id);submitted=p.revision;
  }
  return submitted;
 }
 interrupt(){this.interrupted+=this.pending.size;this.pending.clear();this.previous=undefined;}
 report(){
  const samples=Math.min(this.count,WINDOW),percentile=(v:Float64Array,p:number)=>v.slice(0,samples).sort()[Math.ceil(samples*p)-1]??0;
  const p95=percentile(this.values,.95),p99=percentile(this.values,.99);
  const incomplete=this.pending.size+this.coalesced+this.interrupted+this.overflow+this.invalid;
  return {accepted:this.accepted,rejected:this.rejected,forwarded:this.forwarded,submitted:this.count,pending:this.pending.size,
   coalesced:this.coalesced,interrupted:this.interrupted,overflow:this.overflow,invalid:this.invalid,
   samples,p95,p99,peak:this.peak,durableP95:percentile(this.durable,.95),
   attribution:{samples,firstFrameDirected:this.firstDirected.slice(0,samples).reduce((sum,v)=>sum+v,0),
    commitToFirstP95:percentile(this.commitToFirst,.95),firstToDirectedP95:percentile(this.firstToDirected,.95),
    commitToDirectedP95:percentile(this.commitToDirected,.95)},
   budget:{limit:LIMIT,observed:p95,samples,status:incomplete?'incomplete':samples<120?'insufficient-samples':p95<=LIMIT?'pass':'fail'}};
 }
}
