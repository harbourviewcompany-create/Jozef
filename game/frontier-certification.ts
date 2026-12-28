// Read-only, opt-in synthetic-scene measurement. Shared by Playwright and the
// standalone device page; never imported into the gameplay loop or save host.
import {createFrontierGPU,type FrontierOpaqueMode} from './frontier-gpu.js';
import {RenderingResources} from './render-resources.js';
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';

type TimerExtension={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number};
type Phase='full'|'discard'|'sky';
type Mode='reference'|'bounded-depth-sky';
type Renderer=ReturnType<typeof createFrontierGPU>;
type Arm={canvas:HTMLCanvasElement;owner:RenderingResources;gpu:NonNullable<Renderer>;gl:WebGL2RenderingContext;ext:TimerExtension|null};
type TimerEvidence={values:number[];unavailable:number;disjoint:number;invalid:number};
const width=390,height=664;
const modes:readonly Mode[]=['reference','bounded-depth-sky'];
const phases:readonly Phase[]=['full','discard','sky'];
function summarize(values:number[]){
 const a=values.slice().sort((x,y)=>x-y),q=(p:number)=>a[Math.ceil(a.length*p)-1]??null;
 return {samples:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:a.at(-1)??null,raw:values};
}
function live(signal?:AbortSignal){if(signal?.aborted||document.hidden)throw Error('Diagnostic interrupted; do not certify partial evidence.');}
function raf(signal?:AbortSignal):Promise<number>{
 live(signal);return new Promise((resolve,reject)=>{
  const stop=()=>{cancelAnimationFrame(id);signal?.removeEventListener('abort',stop);reject(Error('Diagnostic interrupted'));};
  const id=requestAnimationFrame(t=>{signal?.removeEventListener('abort',stop);try{live(signal);resolve(t);}catch(e){reject(e);}});
  signal?.addEventListener('abort',stop,{once:true});
 });
}
function make(mode:FrontierOpaqueMode):Arm{
 const canvas=document.createElement('canvas'),owner=new RenderingResources();
 canvas.style.cssText='display:block;width:390px;height:664px;';
 const gpu=createFrontierGPU(canvas,owner,{opaqueMode:mode});
 if(!gpu)throw Error('WebGL2 unavailable');
 try{
  gpu.resize(width,height);const gl=canvas.getContext('webgl2');if(!gl)throw Error('WebGL2 unavailable');
  return {canvas,owner,gpu,gl,ext:gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension|null};
 }catch(e){gpu.dispose();throw e;}
}
function diff(a:Uint8Array,b:Uint8Array){let differing=0,maxDelta=0;for(let i=0;i<a.length;i++){const v=Math.abs(a[i]!-b[i]!);if(v)differing++;maxDelta=Math.max(maxDelta,v);}return {differing,maxDelta};}
function pixels(arm:Arm){const a=new Uint8Array(width*height*4);arm.gl.readPixels(0,0,width,height,arm.gl.RGBA,arm.gl.UNSIGNED_BYTE,a);return a;}

// Query durations are on the GPU timeline where the extension is implemented.
// The sky query encloses the three-vertex sky draw only. Full/discard query
// difference captures combined raster/depth/fragment/color, not fragment-only.
// Do not substitute wall-time or invent a value for missing/disjoint queries.
async function gpuSample(arm:Arm,kind:Phase,draw:()=>void,out:TimerEvidence,signal?:AbortSignal){
 const {gl,ext}=arm;if(!ext){out.unavailable++;return;}
 const query=gl.createQuery();if(!query){out.unavailable++;return;}
 const native=gl.drawArrays;let open=false,started=0;
 const begin=()=>{gl.beginQuery(ext.TIME_ELAPSED_EXT,query);open=true;started++;};
 const end=()=>{if(open){gl.endQuery(ext.TIME_ELAPSED_EXT);open=false;}};
 const disjointBefore=Boolean(gl.getParameter(ext.GPU_DISJOINT_EXT));
 try{
  if(kind==='sky'){
   // The dry fixed scene has one and only one three-vertex sky draw; reject
   // ambiguous runs rather than accidentally measuring a different pass.
   gl.drawArrays=function(mode:number,first:number,count:number){
    if(mode===gl.TRIANGLES&&first===0&&count===3){if(started)throw Error('Ambiguous sky draw');begin();try{native.call(gl,mode,first,count);}finally{end();}}
    else native.call(gl,mode,first,count);
   };
  }else begin();
  if(kind==='discard')gl.enable(gl.RASTERIZER_DISCARD);
  try{draw();}finally{if(kind==='discard')gl.disable(gl.RASTERIZER_DISCARD);gl.drawArrays=native;end();}
  if(started!==1){out.invalid++;return;}
  for(let i=0;i<12&&!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);i++)await raf(signal);
  if(disjointBefore||gl.getParameter(ext.GPU_DISJOINT_EXT)){out.disjoint++;return;}
  if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){out.unavailable++;return;}
  const ns=Number(gl.getQueryParameter(query,gl.QUERY_RESULT));if(Number.isFinite(ns)&&ns>=0)out.values.push(ns/1e6);else out.invalid++;
 }finally{gl.drawArrays=native;end();gl.deleteQuery(query);}
}

export async function runFrontierCertification(host:HTMLElement,signal?:AbortSignal,reverse=false){
 const order=reverse?modes.slice().reverse():modes;
 const w=createPhysicalWorld(17),before=JSON.stringify(w),p=w.entities.p1.position;
 const arms:Partial<Record<Mode,Arm>>={};
 const timing=Object.fromEntries(modes.map(k=>[k,{attached:[] as number[],detached:[] as number[],submit:[] as number[],complete:[] as number[],cold:0}])) as Record<Mode,{attached:number[];detached:number[];submit:number[];complete:number[];cold:number}>;
 const newTimer=():TimerEvidence=>({values:[],unavailable:0,disjoint:0,invalid:0});
 const armTimers=():Record<Phase,TimerEvidence>=>({full:newTimer(),discard:newTimer(),sky:newTimer()});
 const gpu:Record<Mode,Record<Phase,TimerEvidence>>={reference:armTimers(),'bounded-depth-sky':armTimers()};
 const idle:number[]=[];
 try{
  for(const key of order){live(signal);arms[key]=make(key);}
  const get=(k:Mode)=>arms[k]!;
  const draw=(k:Mode)=>get(k).gpu.render(w,'p1',0,.1,p);
  for(const k of order){const t=performance.now();draw(k);get(k).gl.finish();timing[k].cold=performance.now()-t;}
  draw('reference');const a=pixels(get('reference'));draw('bounded-depth-sky');const b=pixels(get('bounded-depth-sky'));
  const exact=diff(a,b);
  const picks=[.2,.5,.8].every(x=>JSON.stringify(get('reference').gpu.pick(width*x,height*.5))===JSON.stringify(get('bounded-depth-sky').gpu.pick(width*x,height*.5)));
  // Release picking scratch through one more normal draw before timings.
  for(const k of modes){draw(k);get(k).gl.finish();}
  // Balanced, separate completion measurements; no finish in the RAF arms.
  for(let n=0;n<16;n++)for(const k of n%2?[...order].reverse():order){
   live(signal);const gl=get(k).gl;gl.finish();const t=performance.now();draw(k);timing[k].submit.push(performance.now()-t);gl.finish();timing[k].complete.push(performance.now()-t);
  }
  for(const kind of ['attached','detached'] as const){
   for(const k of [...order,...order.slice().reverse()]){
    const arm=get(k);host.replaceChildren();if(kind==='attached')host.append(arm.canvas);
    // Record transition separately through cold/overall workload; the
    // following 24 measured intervals per arm are not selected or trimmed.
    draw(k);await raf(signal);let previous=await raf(signal);
    for(let i=0;i<24;i++){draw(k);const now=await raf(signal);timing[k][kind].push(now-previous);previous=now;}
    arm.gl.finish();arm.canvas.remove();
   }
  }
  host.replaceChildren();let previous=await raf(signal);
  for(let i=0;i<48;i++){const now=await raf(signal);idle.push(now-previous);previous=now;}
  for(let n=0;n<12;n++)for(const k of n%2?[...order].reverse():order)for(const kind of phases){
   live(signal);await gpuSample(get(k),kind,()=>draw(k),gpu[k][kind],signal);
  }
  // Capture the actual CSS geometry, not just the drawing-buffer dimensions.
  host.append(get('reference').canvas);
  const rect=get('reference').canvas.getBoundingClientRect(),css={width:rect.width,height:rect.height,hostWidth:host.getBoundingClientRect().width};
  get('reference').canvas.remove();
  let build:unknown=null;
  try{const response=await fetch('/gpu-certification-build.json',{cache:'no-store',signal:signal??null});if(response.ok)build=await response.json();}catch{live(signal);}
  live(signal);
  const resources=Object.fromEntries(modes.map(k=>[k,get(k).owner.report()]));
  const geometry=Object.fromEntries(modes.map(k=>[k,get(k).gpu.report()]));
  const environment={build,css,userAgent:navigator.userAgent,dpr:devicePixelRatio,screen:{width:screen.width,height:screen.height},viewport:{width:innerWidth,height:innerHeight},drawingBuffer:{width,height},contexts:Object.fromEntries(modes.map(k=>{const a=get(k);return [k,{renderer:a.gl.getParameter(a.gl.RENDERER),version:a.gl.getParameter(a.gl.VERSION),timer:!!a.ext,depthBits:a.gl.getParameter(a.gl.DEPTH_BITS)}];}))};
  for(const k of modes){get(k).gpu.dispose();get(k).canvas.remove();}
  return {environment,reverse,exact,picks,unchanged:JSON.stringify(w)===before,timing:Object.fromEntries(modes.map(k=>[k,{cold:timing[k].cold,attached:summarize(timing[k].attached),detached:summarize(timing[k].detached),submit:summarize(timing[k].submit),complete:summarize(timing[k].complete)}])),idle:summarize(idle),gpu:Object.fromEntries(modes.map(k=>[k,Object.fromEntries(phases.map(p=>[p,{samples:summarize(gpu[k][p].values),unavailable:gpu[k][p].unavailable,disjoint:gpu[k][p].disjoint,invalid:gpu[k][p].invalid}]))])),resources,geometry,released:Object.fromEntries(modes.map(k=>[k,get(k).owner.report()])),
   limitations:['Synthetic dry world; not authoritative gameplay frame acceptance or native-device attestation.','Sky query measures its complete GPU draw, not a standalone fragment shader counter. Full/discard includes raster/depth/fragment/color.','Attached/detached frame intervals are presentation-pressure proxies; no direct compositor duration is exposed by this page.','No GPU duration inferred for unsupported, disjoint, unavailable or invalid queries.']};
 }finally{for(const a of Object.values(arms)){a.gpu.dispose();a.canvas.remove();}host.replaceChildren();}
}
