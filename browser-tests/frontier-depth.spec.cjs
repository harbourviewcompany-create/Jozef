const {test,expect}=require('@playwright/test'),fs=require('node:fs/promises');
for(const mode of ['bounded-depth-sky','extended-depth-sky'])test('JW330 '+mode+' preserves exact opaque output and fallback',async({page},info)=>{
 test.setTimeout(90000);
 const url='http://127.0.0.1:8080/jw326.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body>'}));await page.goto(url);
 const result=await page.evaluate(async(mode)=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{Runtime}=await import('/packages/runtime/index.js'),{weather}=await import('/game/weather.js'),{createWorld}=await import('/packages/world-kernel/index.js');
  const make=mode=>{const canvas=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner,{opaqueMode:mode});if(!gpu)throw Error('WebGL2 unavailable');canvas.style.cssText='display:block;width:390px;height:664px';return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};};
  const ref=make('reference'),alt=make(mode),runtime=new Runtime(createPhysicalWorld(17));runtime.start();const w=runtime.presentationSnapshot(),p=w.entities.p1.position,before=JSON.stringify(w);
  const cases=[];
  const compare=(label,world,width,height,yaw,pitch,third,pose,reduced=false)=>{
   const draw=r=>{r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(world,'p1',yaw,pitch,p,pose,undefined,reduced);const a=new Uint8Array(width*height*4);r.gl.readPixels(0,0,width,height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,a);return a;};
   const old=alt.gpu.report(),a=draw(ref),b=draw(alt),next=alt.gpu.report();
   let differing=0,maxDelta=0;for(let i=0;i<a.length;i++){if(a[i]!==b[i])differing++;maxDelta=Math.max(maxDelta,Math.abs(a[i]-b[i]));}
   const picks=[.2,.5,.8].every(x=>JSON.stringify(ref.gpu.pick(width*x,height*.5))===JSON.stringify(alt.gpu.pick(width*x,height*.5)));
   const owned=[ref.owner.report(),alt.owner.report()];
   cases.push({label,width,height,differing,maxDelta,picks,depthSky:next.boundedSkyFrames-old.boundedSkyFrames,fallback:next.boundedSkyFallbacks-old.boundedSkyFallbacks,draws:[ref.gpu.report().drawCalls,next.drawCalls],submitted:[ref.gpu.report().submitted,next.submitted],available:[ref.gpu.report().available,next.available],prefix:next.extendedPrefixIndices-old.extendedPrefixIndices,cut:[ref.gpu.report().decorCut,next.decorCut],hidden:[ref.gpu.report().selfHidden,next.selfHidden],owned:owned.map(x=>x.bytes),gpuBytes:[ref.gpu.report().bytes,next.bytes]});
  };
  compare('portrait third',w,390,664,0,.1,true);
  // Current PR6 added cutout rendering for an obstructed camera anchor.
  // Compare the same discard uniform and self visibility in both opaque orders.
  const obstructedPosition={x:0,y:1,z:0};
  const obstructed={...createWorld(17),clock:w.clock,entities:{...w.entities,p1:{...w.entities.p1,position:obstructedPosition}},edits:{'0,2,0':'stone'}};
  compare('camera cutout',obstructed,390,664,-.35,0,true);
  compare('camera cutout recovery',w,390,664,0,.1,true);

  compare('first angled',{...w,clock:175},390,664,1.9,-.25,false);
  compare('landscape',{...w,clock:1200},664,390,4.4,.28,true);
  compare('eye elevated',{...w,clock:2400},664,390,2.7,-.15,false,{visual:{...p,y:p.y+7},swing:.5,moving:true,action:'walk',facing:1});
  compare('out-of-bound eye fallback',w,390,664,0,.1,false,{visual:{...p,x:p.x+225},swing:0,moving:false,action:'idle',facing:1});
  runtime.dispatch({id:'jw326-edit',actor:'p1',revision:runtime.revision,type:'mine',position:{...p,y:p.y-1}});
  compare('canonical edit',runtime.presentationSnapshot(),390,664,0,.1,true);
  let seed=1;while(weather(seed,0).rain<.35)seed++;
  const wet=createPhysicalWorld(seed);
  compare('wet seed',wet,390,664,0,.1,true);
  compare('reduced rain',wet,664,390,.5,.2,true,undefined,true);
  // Excess visible entities retain immediate original draw order; the spatial
  // prefix does not enqueue any figure that might be evicted.
  const entities={...w.entities};
  for(let i=0;i<18;i++){const id='probe-'+i;entities[id]={...w.entities.p2,id,kind:'citizen',position:{...p,x:p.x+1+(i%5),z:p.z+1+Math.floor(i/5)}};}
  compare('figure capacity fallback',{...w,entities},390,664,0,.1,true);
  // Failed depth-last sky draw must restore GL state, invalidate picking and
  // reproduce reference on retry.
  alt.gpu.resize(390,664);alt.gpu.setThirdPerson(true);
  const saved=alt.gl.drawArrays;let failed=false;
  alt.gl.drawArrays=function(mode,first,count){if(mode===this.TRIANGLES&&first===0&&count===3)throw Error('injected sky failure');return saved.call(this,mode,first,count);};
  try{alt.gpu.render(w,'p1',0,.1,p);}catch(e){failed=String(e).includes('injected sky failure');}finally{alt.gl.drawArrays=saved;}
  const stale=alt.gpu.pick(195,332)!==undefined,depthRange=Array.from(alt.gl.getParameter(alt.gl.DEPTH_RANGE));
  compare('after interruption',w,390,664,0,.1,true);
  const resources=[ref.owner.report(),alt.owner.report()],reports=[ref.gpu.report(),alt.gpu.report()];ref.gpu.dispose();alt.gpu.dispose();
  return {cases,failed,stale,depthRange,resources,reports,released:[ref.owner.report(),alt.owner.report()],unchanged:JSON.stringify(w)===before};
 },mode);
 const path=info.outputPath('bounded-depth-exact.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('bounded-depth-exact',{path,contentType:'application/json'});
 for(const c of result.cases){expect(c.differing,JSON.stringify(c)).toBe(0);expect(c.picks).toBe(true);expect(c.cut[1]).toBe(c.cut[0]);expect(c.hidden[1]).toBe(c.hidden[0]);expect(c.draws[1]).toBeGreaterThanOrEqual(c.draws[0]);expect(c.draws[1]).toBeLessThanOrEqual(c.draws[0]+(mode==='extended-depth-sky'?1:0));expect(c.submitted[1]).toBe(c.submitted[0]);expect(c.available[1]).toBe(c.available[0]);expect(c.gpuBytes[1]).toBe(c.gpuBytes[0]);expect(c.owned[1]).toBe(c.owned[0]);}
 expect(result.cases.find(c=>c.label==='camera cutout').cut[0]).toBeGreaterThan(0);
 expect(result.cases.find(c=>c.label==='camera cutout recovery').cut[0]).toBe(result.cases.find(c=>c.label==='portrait third').cut[0]);
 if(mode==='extended-depth-sky')expect(result.cases.some(c=>c.prefix>0)).toBe(true);
 expect(result.cases.filter(c=>c.depthSky===1).length).toBeGreaterThanOrEqual(6);
 expect(result.cases.find(c=>c.label==='out-of-bound eye fallback').fallback).toBe(1);
 expect(result.cases.find(c=>c.label==='figure capacity fallback').depthSky).toBe(1);
 expect(result.failed).toBe(true);expect(result.stale).toBe(false);expect(result.depthRange).toEqual([0,1]);expect(result.unchanged).toBe(true);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});

test('JW326 portable GPU phase and presentation probe preserves evidence',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto('http://127.0.0.1:8080/gpu-certification.html');
 await expect(page.getByRole('heading',{name:'Frontier GPU certification'})).toBeVisible();
 const result=await page.evaluate(async()=>{
  const {runFrontierCertification}=await import('/game/frontier-certification.js');
  return runFrontierCertification(document.getElementById('display'),undefined,true);
 });
 const path=info.outputPath('gpu-certification.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('gpu-certification',{path,contentType:'application/json'});
 expect(result.exact.differing).toBe(0);expect(result.picks).toBe(true);expect(result.unchanged).toBe(true);
 expect(result.geometry['bounded-depth-sky'].boundedSkyFrames).toBeGreaterThan(0);
 for(const k of ['reference','bounded-depth-sky']){
  expect(result.timing[k].attached.samples).toBe(48);expect(result.timing[k].detached.samples).toBe(48);expect(result.timing[k].complete.samples).toBe(16);
  expect(result.released[k].bytes).toBe(0);expect(result.released[k].allocations).toBe(0);
  for(const p of ['full','discard','sky']){const q=result.gpu[k][p];expect(q.samples.samples+q.unavailable+q.disjoint+q.invalid).toBe(12);}
 }
});
