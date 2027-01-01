const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
test('JW525 zero-cut opaque shader preserves pixels, picks, live cut transitions and resource disposal',async({page},info)=>{
 test.setTimeout(90000);
 const url='http://127.0.0.1:8080/jw525-depth.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body>'}));await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const raw=createPhysicalWorld(17),p={x:0,y:1,z:0},{chunks,version,generator,...flat}=raw;
  const world={...flat,version:1,entities:{...raw.entities,p1:{...raw.entities.p1,position:p}},edits:{}};
  const obstructed={...world,edits:{'0,2,0':'stone'}},before=JSON.stringify([world,obstructed]);
  const options={shaderMode:'fog-day',opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true,staticOcclusion:true,refineStaticOcclusion:true,compactStaticOcclusion:true,streamRegionalPacking:true};
  const make=earlyOpaqueDepth=>{const canvas=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner,{...options,earlyOpaqueDepth});if(!gpu)throw Error('WebGL2 unavailable');canvas.style.cssText='display:block;width:390px;height:664px';return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};};
  const ref=make(false),alt=make(true);
  const cases=[];
  const views=[
   [world,282,480,.15,.1,false,0],
   [world,282,480,1.9,-.25,true,175],
   [obstructed,282,480,-.35,0,true,175],
   [obstructed,282,480,-.35,0,false,175],
   [obstructed,282,480,-.35,0,true,175],
   [world,282,480,-.35,0,true,175],
   [world,480,282,4.4,.28,false,1200],
   [world,390,664,5.2,.2,true,721],
  ];
  for(const [source,width,height,yaw,pitch,third,tick] of views){
   const w={...source,clock:tick},draw=r=>{r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(w,'p1',yaw,pitch,p);};
   const pixels=r=>{const bytes=new Uint8Array(width*height*4);r.gl.readPixels(0,0,width,height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,bytes);return bytes;};
   draw(ref);const a=pixels(ref);draw(alt);const b=pixels(alt);
   let differing=0,maxDelta=0;for(let i=0;i<a.length;i++){if(a[i]!==b[i])differing++;maxDelta=Math.max(maxDelta,Math.abs(a[i]-b[i]));}
   const picks=[.25,.5,.75].every(x=>JSON.stringify(ref.gpu.pick(width*x,height*.5))===JSON.stringify(alt.gpu.pick(width*x,height*.5)));
   const aReport=alt.gpu.report(),rReport=ref.gpu.report();
   cases.push({third,tick,width,height,differing,maxDelta,picks,cut:aReport.decorCut,referenceCut:rReport.decorCut,frames:aReport.earlyOpaqueFrames,cutFrames:aReport.cutOpaqueFrames,switches:aReport.earlyOpaqueSwitches,bytesEqual:aReport.bytes===rReport.bytes});
  }
  const values={reference:{interval:[],complete:[]},candidate:{interval:[],complete:[]}};
  const draw=(r,i)=>r.gpu.render(world,'p1',Math.sin(i*.13)*.25,.1,p,{visual:{...p,x:p.x+Math.sin(i*.17)*.65},heading:0,facing:1,swing:0,moving:true,action:'walk'});
  for(const r of [ref,alt]){r.gpu.resize(282,480);r.gpu.setThirdPerson(false);draw(r,0);r.gl.finish();}
  const pairs=[['reference',ref],['candidate',alt]];
  for(let i=0;i<24;i++)for(const [key,r] of i%2?[...pairs].reverse():pairs){r.gl.finish();const t=performance.now();draw(r,i);r.gl.finish();values[key].complete.push(performance.now()-t);}
  for(const [key,r] of [pairs[0],pairs[1],pairs[1],pairs[0]]){
   document.body.replaceChildren(r.canvas);let last;
   for(let i=0;i<25;i++){const now=await new Promise(resolve=>requestAnimationFrame(resolve));if(last!==undefined)values[key].interval.push(now-last);last=now;draw(r,i);}r.gl.finish();
  }
  const summary=a=>{const v=a.slice().sort((a,b)=>a-b),q=p=>v[Math.ceil(v.length*p)-1];return {samples:v.length,p50:q(.5),p95:q(.95),p99:q(.99),raw:a};};
  const report={cases,reference:ref.gpu.report(),candidate:alt.gpu.report(),timing:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{interval:summary(v.interval),complete:summary(v.complete)}])),unchanged:before===JSON.stringify([world,obstructed])};
  for(const r of [ref,alt]){r.gpu.dispose();r.canvas.remove();}
  return {...report,released:[ref.owner.report(),alt.owner.report()],limitations:['Software WebGL presentation proxy; gl.finish includes submission and driver synchronization. Not native iPhone or sustained held-input certification.']};
 });
 const path=info.outputPath('early-opaque-depth.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('early opaque depth paired evidence',{path,contentType:'application/json'});
 expect(result.unchanged).toBe(true);expect(result.candidate.earlyOpaqueDepth).toBe(true);
 expect(result.cases.every(c=>c.differing===0&&c.picks&&c.cut===c.referenceCut&&c.bytesEqual)).toBe(true);
 expect(result.cases.some(c=>c.cut>0&&c.cutFrames>0)).toBe(true);
 expect(result.cases.some(c=>c.cut===0&&c.frames>0)).toBe(true);
 expect(result.candidate.earlyOpaqueSwitches).toBeGreaterThanOrEqual(3);
 expect(result.timing.reference.interval.samples).toBe(48);expect(result.timing.candidate.interval.samples).toBe(48);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});
