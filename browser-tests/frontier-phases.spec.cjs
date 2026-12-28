const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');

// Diagnostic experiment, not a frame gate: do not instrument or alter the
// production performance test. Exercise the exact production renderer with a
// fixed canonical snapshot, no other game loop, and controlled counterfactuals.
test('JW320 actual frontier GPU phase and presentation diagnostic',async({page},info)=>{
 test.setTimeout(120000);
 const url='http://127.0.0.1:8080/jw320-probe.html';
 await page.route(url,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#172e39"></body>'}));
 await page.goto(url);
 const report=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {RenderingResources}=await import('/game/render-resources.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const w=createPhysicalWorld(17),before=JSON.stringify(w),p=w.entities.p1.position;
  const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:390px;height:664px';
  const owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner);
  if(!gpu)throw Error('WebGL2 unavailable');
  gpu.resize(390,664);const gl=canvas.getContext('webgl2');
  const draw=()=>gpu.render(w,'p1',0,.1,p);
  const summary=values=>{const a=[...values].sort((a,b)=>a-b),q=n=>a[Math.ceil(a.length*n)-1]??null;return {samples:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:a.at(-1)??null};};
  const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const phases={full:{submit:[],complete:[],gpu:[]},discard:{submit:[],complete:[],gpu:[]}};
  const cold=performance.now();draw();gl.finish();const coldMs=performance.now()-cold;
  let timerInvalid=0,timerUnavailable=0;
  // Rasterizer discard retains vertex processing and clear, but disables the
  // raster/depth/fragment/color path. Its cost difference is not fragment-only.
  for(let i=0;i<24;i++)for(const kind of i%2?['discard','full']:['full','discard']){
   gl.finish();let query;
   if(timer){query=gl.createQuery();if(query)gl.beginQuery(timer.TIME_ELAPSED_EXT,query);}
   if(kind==='discard')gl.enable(gl.RASTERIZER_DISCARD);
   const t=performance.now();draw();phases[kind].submit.push(performance.now()-t);
   if(kind==='discard')gl.disable(gl.RASTERIZER_DISCARD);
   if(query)gl.endQuery(timer.TIME_ELAPSED_EXT);
   gl.finish();phases[kind].complete.push(performance.now()-t);
   if(query){
    // WebGL query availability is asynchronous; never spin or retain more than
    // one query, and report invalid or unavailable measurements explicitly.
    for(let n=0;n<4&&!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);n++)await raf();
    if(gl.getParameter(timer.GPU_DISJOINT_EXT))timerInvalid++;
    else if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
     const ns=gl.getQueryParameter(query,gl.QUERY_RESULT);if(Number.isFinite(ns)&&ns>=0)phases[kind].gpu.push(ns/1e6);else timerInvalid++;
    }else timerUnavailable++;
    gl.deleteQuery(query);
   }
  }
  // No forced finish in presentation experiments. A detached canvas retains
  // exactly the same GPU renderer and size but avoids page presentation; the
  // no-draw case characterizes browser/runner RAF scheduling independently.
  // Alternate order to reduce monotonic environmental bias.
  const presentations=Object.fromEntries(['attached','promoted','detached','idle','static'].map(k=>[k,{interval:[],submit:[]}]));
  for(const kind of ['attached','promoted','detached','idle','static','static','idle','detached','promoted','attached']){
   canvas.style.transform=kind==='promoted'?'translateZ(0)':'';
   if(['attached','promoted','static'].includes(kind))document.body.append(canvas);else canvas.remove();
   if(kind==='static'){draw();gl.finish();}
   let previous;
   for(let i=0;i<25;i++){
    const now=await raf();if(previous!==undefined)presentations[kind].interval.push(now-previous);previous=now;
    if(kind!=='idle'&&kind!=='static'){const t=performance.now();draw();presentations[kind].submit.push(performance.now()-t);}
   }
   gl.finish();
  }
  const resources=owner.report(),geometry=gpu.report();
  const env={userAgent:navigator.userAgent,dpr:devicePixelRatio,version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gl.RENDERER),timerQuery:!!timer};
  gpu.dispose();canvas.remove();
  const sums=m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([a,b])=>[a,summary(b)]))]));
  return {env,coldMs,phases:sums(phases),presentations:sums(presentations),timerInvalid,timerUnavailable,resources,geometry,released:owner.report(),unchanged:JSON.stringify(w)===before,limitations:['gl.finish includes CPU submission and driver synchronization, not isolated GPU execution','optional disjoint GPU queries may be unavailable or invalid; no inferred GPU measurement','full-minus-discard estimates combined raster/depth/fragment/color work, not isolated fragment shader time','attached-versus-detached RAF is a presentation-pressure proxy, not compositor duration; promoted tests a CSS transform and static tests no further draws','isolated canonical scene; not the gameplay acceptance frame gate or hardware iPhone evidence']};
 });
 const path=info.outputPath('frontier-phases.json');await fs.writeFile(path,JSON.stringify(report,null,2));await info.attach('frontier-phases',{path,contentType:'application/json'});
 expect(report.unchanged).toBe(true);expect(report.released.bytes).toBe(0);expect(report.released.allocations).toBe(0);
 for(const k of ['full','discard']){expect(report.phases[k].submit.samples).toBe(24);expect(report.phases[k].complete.samples).toBe(24);}
 for(const k of ['attached','promoted','detached','idle','static'])expect(report.presentations[k].interval.samples).toBe(48);
 expect(report.resources.peakBytes).toBeLessThanOrEqual(report.resources.limit);
});
