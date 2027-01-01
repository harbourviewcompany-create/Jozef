const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const arms=[
 ['no-clear',{opaqueMode:'no-clear'}],['fog',{shaderMode:'fog',opaqueMode:'reference'}],['vertex-day',{shaderMode:'vertex-day'}],['fog-day',{shaderMode:'fog-day'}],
 ['mobile-voxel-fog-day',{shaderMode:'fog-day',opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true}],
 ['stencil-sky',{opaqueMode:'stencil-sky'}],['depth-prepass',{opaqueMode:'depth-prepass'}],['flat-material',{shaderMode:'flat-material',opaqueMode:'extended-depth-sky'}]
];
for(const [name,options] of arms)test('JW325 opaque fragment counterfactual '+name,async({page},info)=>{
 test.setTimeout(90000);
 const url='http://127.0.0.1:8080/jw325.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body>'}));await page.goto(url);
 const result=await page.evaluate(async({options})=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const w=createPhysicalWorld(17),before=JSON.stringify(w),p=w.entities.p1.position;
  const make=opt=>{const canvas=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner,opt);if(!gpu)throw Error('WebGL2 unavailable');canvas.style.cssText='display:block;width:390px;height:664px';return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};};
  const ref=make({shaderMode:'reference',opaqueMode:options.opaqueMode==='extended-depth-sky'?'extended-depth-sky':'reference'}),alt=make(options);
  const pixels=(r,width,height)=>{const a=new Uint8Array(width*height*4);r.gl.readPixels(0,0,width,height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,a);return a;};
  const cases=[];let world=w;
  const views=[[390,664,0,.1,true,0],[390,664,1.9,-.25,false,175],[664,390,4.4,.28,true,1200],[664,390,2.7,-.15,false,2400],[390,664,5.2,.2,true,721]];
  if(options.shaderMode==='fog-day'&&options.opaqueMode==='extended-depth-sky')views.push([329,560,.8,-.15,false,175],[282,480,2.4,.2,false,721],[480,282,.6,.3,true,1200]);
  for(const [width,height,yaw,pitch,third,tick] of views){
   world={...w,clock:tick};const draw=r=>{r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(world,'p1',yaw,pitch,p);};
   draw(ref);const a=pixels(ref,width,height);draw(alt);const b=pixels(alt,width,height);
   let differing=0,maxDelta=0;for(let i=0;i<a.length;i++){if(a[i]!==b[i])differing++;maxDelta=Math.max(maxDelta,Math.abs(a[i]-b[i]));}
   const picks=[.25,.5,.75].every(x=>JSON.stringify(ref.gpu.pick(width*x,height*.5))===JSON.stringify(alt.gpu.pick(width*x,height*.5)));
   cases.push({width,height,yaw,pitch,third,tick,differing,maxDelta,picks});
  }
  for(const r of [ref,alt]){r.gpu.resize(390,664);r.gpu.setThirdPerson(true);r.gpu.render(w,'p1',0,.1,p);r.gl.finish();}
  const values={reference:{interval:[],complete:[]},candidate:{interval:[],complete:[]}};
  const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const draw=r=>r.gpu.render(w,'p1',0,.1,p);
  for(let i=0;i<16;i++)for(const [key,r] of i%2?[['candidate',alt],['reference',ref]]:[['reference',ref],['candidate',alt]]){r.gl.finish();const t=performance.now();draw(r);r.gl.finish();values[key].complete.push(performance.now()-t);}
  for(const [key,r] of [['reference',ref],['candidate',alt],['candidate',alt],['reference',ref]]){
   document.body.replaceChildren(r.canvas);let last;
   for(let i=0;i<17;i++){const now=await raf();if(last!==undefined)values[key].interval.push(now-last);last=now;draw(r);}r.gl.finish();
  }
  const summary=a=>{const v=a.slice().sort((a,b)=>a-b),q=p=>v[Math.ceil(v.length*p)-1];return {samples:v.length,p50:q(.5),p95:q(.95),p99:q(.99),raw:a};};
  const report={cases,reference:ref.gpu.report(),candidate:alt.gpu.report(),timing:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{interval:summary(v.interval),complete:summary(v.complete)}])),unchanged:before===JSON.stringify(w)};
  for(const r of [ref,alt]){r.gpu.dispose();r.canvas.remove();}
  return {...report,released:[ref.owner.report(),alt.owner.report()],limitations:['Attached RAF is a presentation proxy; gl.finish includes submission plus driver synchronization, not isolated fragment GPU execution.','Diagnostic arms do not replace the sustained gameplay performance gate.']};
 },{options});
 const path=info.outputPath('opaque-'+name+'.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('opaque-'+name,{path,contentType:'application/json'});
 expect(result.unchanged).toBe(true);expect(result.cases.every(c=>c.picks)).toBe(true);for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
 expect(result.timing.candidate.interval.samples).toBe(32);
 if(name==='flat-material'){expect(result.candidate.shaderMode).toBe('flat-material');expect(result.candidate.submitted).toBe(result.reference.submitted);expect(result.candidate.bytes).toBe(result.reference.bytes);}
 if(name==='mobile-voxel-fog-day'){expect(result.candidate.shaderMode).toBe('fog-day');expect(result.cases.every(c=>c.differing===0)).toBe(true);}
 if(name==='no-clear'){expect(result.candidate.opaqueMode).toBe('no-clear');expect(result.cases.every(c=>c.differing===0)).toBe(true);}
});

test('JW325 independent environmental plans, exact recovered pixels and bounded rain pool',async({page})=>{
 test.setTimeout(60000);await page.goto('http://127.0.0.1:8080/');
 const r=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{weather}=await import('/game/weather.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  let seed=1;while(weather(seed,0).rain<.35)seed++;
  const runtime=new Runtime(createPhysicalWorld(seed));runtime.start();const w=runtime.presentationSnapshot(),before=JSON.stringify(w),p=w.entities.p1.position;
  const owner=new RenderingResources(),other=new RenderingResources(),c=document.createElement('canvas'),rc=document.createElement('canvas'),gpu=createFrontierGPU(c,owner),ref=createFrontierGPU(rc,other,{shaderMode:'reference',opaqueMode:'reference',cull:false});
  gpu.resize(390,664);ref.resize(390,664);const gl=c.getContext('webgl2'),rg=rc.getContext('webgl2');
  const draw=(world=w,yaw=0,reduced=false)=>{gpu.render(world,'p1',yaw,.1,p,undefined,undefined,reduced);return gpu.report();};
  const pixels=(g,canvas)=>{const a=new Uint8Array(canvas.width*canvas.height*4);g.readPixels(0,0,canvas.width,canvas.height,g.RGBA,g.UNSIGNED_BYTE,a);return a;};
  const base=draw(),same=draw(),camera=draw(w,.5),clock=draw({...w,clock:1},.5),reduced=draw({...w,clock:1},.5,true);
  gpu.resize(664,390);ref.resize(664,390);const oriented=draw({...w,clock:1},.5,true);
  runtime.dispatch({id:'jw325-weather-mine',actor:'p1',revision:runtime.revision,type:'mine',position:{...p,y:p.y-1}});
  const edited={...runtime.presentationSnapshot(),clock:1},terrain=draw(edited,.5,true);
  // Interrupt an actual weather upload after the terrain has committed; retry
  // must invalidate stale picks, release damaged storage and exactly repaint.
  const saved=gl.bufferSubData;let failed=false;
  gl.bufferSubData=()=>{throw Error('weather interruption');};
  try{draw({...edited,clock:2},.5,false);}catch(error){failed=String(error).includes('weather interruption');}finally{gl.bufferSubData=saved;}
  const stale=gpu.pick(332,195)!==undefined,interrupted=gpu.report(),finalWorld={...edited,clock:2};
  const recovered=draw(finalWorld,.5,false);ref.render(finalWorld,'p1',.5,.1,p);
  const a=pixels(gl,c),b=pixels(rg,rc),exact=a.every((v,i)=>v===b[i]),picks=[.25,.5,.75].every(x=>JSON.stringify(gpu.pick(664*x,195))===JSON.stringify(ref.pick(664*x,195)));
  // An unchanged reduced-motion or dry surface never uploads again.
  const stable=draw(finalWorld,.5,false),usage=owner.report();
  gpu.dispose();gpu.dispose();ref.dispose();return {base,same,camera,clock,reduced,oriented,terrain,failed,stale,interrupted,recovered,stable,exact,picks,usage,released:owner.report(),other:other.report(),sameWorld:before===JSON.stringify(w)};
 });
 expect(r.base.rainCount).toBeGreaterThan(0);expect(r.base.weatherBytes).toBe(2304);
 for(const k of ['backgroundUpdates','lightingUpdates','weatherUpdates','weatherUploads']){expect(r.same[k]).toBe(r.base[k]);expect(r.camera[k]).toBe(r.same[k]);}
 expect(r.clock.lightingUpdates).toBe(r.camera.lightingUpdates+1);expect(r.clock.weatherUpdates).toBe(r.camera.weatherUpdates+1);
 expect(r.reduced.lightingUpdates).toBe(r.clock.lightingUpdates);expect(r.reduced.weatherUpdates).toBe(r.clock.weatherUpdates+1);expect(r.reduced.rainCount).toBe(0);
 expect(r.oriented.backgroundUpdates).toBe(r.reduced.backgroundUpdates+1);expect(r.oriented.weatherUpdates).toBe(r.reduced.weatherUpdates);
 expect(r.terrain.terrainRebuilds).toBeGreaterThan(r.oriented.terrainRebuilds);expect(r.terrain.weatherUpdates).toBe(r.oriented.weatherUpdates);
 expect(r.failed).toBe(true);expect(r.stale).toBe(false);expect(r.interrupted.weatherBytes).toBe(0);expect(r.recovered.weatherBytes).toBe(2304);
 expect(r.exact).toBe(true);expect(r.picks).toBe(true);expect(r.sameWorld).toBe(true);expect(r.stable.weatherUploads).toBe(r.recovered.weatherUploads);
 expect(r.usage.peakBytes).toBeLessThanOrEqual(r.usage.limit);expect(r.released.bytes).toBe(0);expect(r.released.allocations).toBe(0);expect(r.other.bytes).toBe(0);
});
