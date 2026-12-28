const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const arms=[
 ['proved-depth-only',{opaqueMode:'extended-depth-sky',omitProvedColorClear:true}],
 ['draw-uniform-cache',{opaqueMode:'extended-depth-sky',cacheDrawUniforms:true}],
 ['combined',{opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true}]
];
for(const [name,options] of arms)test('JW339 exact proved GPU composition '+name,async({page},info)=>{
 test.setTimeout(90000);
 const url='http://127.0.0.1:8080/jw325.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body>'}));await page.goto(url);
 const result=await page.evaluate(async({options})=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const w=createPhysicalWorld(17),before=JSON.stringify(w),p=w.entities.p1.position;
  const make=opt=>{const canvas=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner,opt);if(!gpu)throw Error('WebGL2 unavailable');canvas.style.cssText='display:block;width:390px;height:664px';return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};};
  const ref=make({shaderMode:'reference',opaqueMode:'extended-depth-sky'}),alt=make(options);
  const pixels=(r,width,height)=>{const a=new Uint8Array(width*height*4);r.gl.readPixels(0,0,width,height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,a);return a;};
  const cases=[];let world=w;
  for(const [width,height,yaw,pitch,third,tick] of [[390,664,0,.1,true,0],[390,664,1.9,-.25,false,175],[664,390,4.4,.28,true,1200],[664,390,2.7,-.15,false,2400],[390,664,5.2,.2,true,721]]){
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
 expect(result.cases.every(c=>c.differing===0)).toBe(true);
 expect(result.candidate.submitted).toBe(result.reference.submitted);
 expect(result.candidate.bytes).toBe(result.reference.bytes);
 if(options.omitProvedColorClear)expect(result.candidate.provedColorClearOmissions).toBeGreaterThan(0);
 if(options.cacheDrawUniforms)expect(result.candidate.drawUniformWrites).toBeLessThan(result.reference.drawUniformWrites);
});
