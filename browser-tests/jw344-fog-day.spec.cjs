const {test,expect}=require('@playwright/test'),fs=require('node:fs/promises');
test('JW344 integrated fog-day shader specialization remains exact through clock, terrain, camera and fault recovery',async({page},info)=>{
 test.setTimeout(120000);await page.goto('http://127.0.0.1:8080/');
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{writeEdit}=await import('/packages/world-kernel/spatial.js');
  const w=createPhysicalWorld(17),p=w.entities.p1.position,edited={...w,chunks:writeEdit(w.chunks,{x:p.x-1,y:p.y,z:p.z},'stone')};
  const make=opt=>{const c=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(c,owner,{opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true,staticOcclusion:true,...opt});if(!gpu)throw Error('no WebGL2');return {c,owner,gpu,gl:c.getContext('webgl2')};};
  const ref=make({shaderMode:'reference'}),alt=make({shaderMode:'fog-day'}),cases=[],queryTypes={};
  const native=alt.gl.getQueryParameter.bind(alt.gl);alt.gl.getQueryParameter=(q,p)=>{const value=native(q,p);if(p===alt.gl.QUERY_RESULT){const key=typeof value+':'+String(value);queryTypes[key]=(queryTypes[key]||0)+1;}return value;};
  const read=r=>{const b=new Uint8Array(r.c.width*r.c.height*4);r.gl.readPixels(0,0,r.c.width,r.c.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,b);return b;};
  const raf=()=>new Promise(requestAnimationFrame);
  function render(r,world,width,height,yaw,pitch,third,reduced){r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(world,'p1',yaw,pitch,p,undefined,undefined,reduced);}
  function verify(world,width,height,yaw,pitch,third,reduced){
   render(ref,world,width,height,yaw,pitch,third,reduced);render(alt,world,width,height,yaw,pitch,third,reduced);
   const a=read(ref),b=read(alt);let differing=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])differing++;
   const rr=ref.gpu.report(),ar=alt.gpu.report();
   return {differing,mode:ar.shaderMode,referenceSubmitted:rr.submitted,submitted:ar.submitted,occlusion:ar.staticOcclusion,bytes:alt.owner.report().bytes,peak:alt.owner.report().peakBytes};
  }
  try{
   for(const [name,world,width,height,yaw,pitch,third,reduced] of [['spawn',w,390,664,0,.1,true,false],['turned',w,390,664,1.9,-.25,false,false],['edited-landscape',edited,664,390,4.4,.28,true,true]]){
    const samples=[];
    // Every sampled frame is compared. Clock changes force genuine lighting
    // and rain rendering while static geometry/depth may be reused.
    for(let i=0;i<23;i++){
     samples.push(verify({...world,clock:i*109},width,height,yaw,pitch,third,reduced));await raf();
    }
    const picks=[.25,.5,.75].every(x=>JSON.stringify(ref.gpu.pick(width*x,height*.6))===JSON.stringify(alt.gpu.pick(width*x,height*.6)));
    cases.push({name,samples,picks});
   }
   // Moving views, alternating perspective and viewport, across the day cycle.
   const motion=[];
   for(let i=0;i<32;i++){
    const [width,height]=i%2?[390,664]:[664,390];
    motion.push(verify({...w,clock:i*79},width,height,i*.19,Math.sin(i*.3)*.48,!!(i%2),false));await raf();
   }
   const a=alt.gl.drawElements;let interrupted=false;alt.gl.drawElements=()=>{throw Error('injected static submission fault');};
   try{render(alt,edited,664,390,4.4,.28,true,true);}catch(e){interrupted=String(e).includes('injected static submission fault');}
   finally{alt.gl.drawElements=a;}
   const stale=alt.gpu.pick(332,195)!==undefined,afterError=alt.gpu.report().staticOcclusion;
   const recovered=verify(edited,664,390,4.4,.28,true,true);
   ref.gpu.dispose();alt.gpu.dispose();
   return {cases,motion,queryTypes,interrupted,stale,afterError,recovered,released:[ref.owner.report(),alt.owner.report()]};
  }finally{ref.gpu.dispose();alt.gpu.dispose();}
 });
 const path=info.outputPath('integrated-fog-day.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('integrated-fog-day',{path,contentType:'application/json'});
 for(const c of result.cases){
  expect(c.samples[0].occlusion.omitted,c.name).toBe(0);expect(c.picks,c.name).toBe(true);
  for(const s of c.samples){expect(s.differing,c.name).toBe(0);expect(s.occlusion.pending).toBeLessThanOrEqual(4);expect(s.occlusion.segments).toBeLessThanOrEqual(128);expect(s.peak).toBeLessThanOrEqual(9292800);expect(s.mode).toBe('fog-day');}
 }
 expect(result.motion).toHaveLength(32);
 for(const s of result.motion){expect(s.differing).toBe(0);expect(s.mode).toBe('fog-day');expect(s.peak).toBeLessThanOrEqual(9292800);}
 expect(result.cases[0].samples.some(s=>s.occlusion.omitted>0)).toBe(true);
 expect(result.interrupted).toBe(true);expect(result.stale).toBe(false);expect(result.afterError.pending).toBe(0);
 expect(result.recovered.differing).toBe(0);expect(result.recovered.occlusion.omitted).toBe(0);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});

// Isolate the shader contribution under the same production geometry, with
// complete unfiltered RAF intervals and symmetric arm ordering. The independent
// integrated gameplay gate still decides whether the candidate can ship.
test('JW344 paired attached GPU presentation and completion intervals',async({page},info)=>{
 test.setTimeout(120000);const url='http://127.0.0.1:8080/jw344.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body>'}));await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const w=createPhysicalWorld(17),p=w.entities.p1.position,before=JSON.stringify(w);
  const make=shaderMode=>{const c=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(c,owner,{shaderMode,opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true,staticOcclusion:true});if(!gpu)throw Error('WebGL2 unavailable');c.style.cssText='display:block;width:390px;height:664px';gpu.resize(390,664);gpu.setThirdPerson(true);return {c,owner,gpu,gl:c.getContext('webgl2')};};
  const ref=make('reference'),alt=make('fog-day'),raw={reference:{interval:[],complete:[]},candidate:{interval:[],complete:[]}};
  const draw=(r,t)=>r.gpu.render({...w,clock:t},'p1',0,.1,p);
  const raf=()=>new Promise(requestAnimationFrame);
  const stats=v=>{const a=[...v].sort((x,y)=>x-y),q=p=>a[Math.ceil(a.length*p)-1];return {samples:a.length,p50:q(.5),p95:q(.95),p99:q(.99),raw:v};};
  try{
   for(const r of [ref,alt]){draw(r,0);r.gl.finish();}
   for(let i=0;i<20;i++)for(const [key,r] of i%2?[['candidate',alt],['reference',ref]]:[['reference',ref],['candidate',alt]]){
    r.gl.finish();const t=performance.now();draw(r,i*31);r.gl.finish();raw[key].complete.push(performance.now()-t);
   }
   for(const [key,r] of [['reference',ref],['candidate',alt],['candidate',alt],['reference',ref]]){
    document.body.replaceChildren(r.c);let last;
    for(let i=0;i<33;i++){const now=await raf();if(last!==undefined)raw[key].interval.push(now-last);last=now;draw(r,i*31);}
    r.gl.finish();
   }
   const reports=[ref.gpu.report(),alt.gpu.report()],peaks=[ref.owner.report().peakBytes,alt.owner.report().peakBytes];
   const timing=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,{interval:stats(v.interval),complete:stats(v.complete)}]));
   ref.gpu.dispose();alt.gpu.dispose();
   return {timing,reports,peaks,unchanged:before===JSON.stringify(w),released:[ref.owner.report(),alt.owner.report()],limitations:['Attached standalone canvas proxy, no real HUD, no direct compositor or GPU timer query. Full gameplay thresholds unchanged.']};
  }finally{ref.gpu.dispose();alt.gpu.dispose();}
 });
 const path=info.outputPath('paired-fog-day.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('paired-fog-day',{path,contentType:'application/json'});
 expect(result.unchanged).toBe(true);
 for(const v of Object.values(result.timing)){expect(v.interval.samples).toBe(64);expect(v.complete.samples).toBe(20);expect([...v.interval.raw,...v.complete.raw].every(x=>Number.isFinite(x)&&x>=0)).toBe(true);}
 for(const p of result.peaks)expect(p).toBeLessThanOrEqual(9292800);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});
