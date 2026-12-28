const {test,expect}=require('@playwright/test'),fs=require('node:fs/promises');
const URL='http://127.0.0.1:8080/jw353-probe.html';
async function start(page){await page.route(URL,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#172e39"></body>'}));await page.goto(URL);}
test('JW353 compact settled batches retains ordered pixels, picks and bounded ownership',async({page},info)=>{
 test.setTimeout(150000);await start(page);
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{writeEdit}=await import('/packages/world-kernel/spatial.js');
  const w=createPhysicalWorld(17),p=w.entities.p1.position,edited={...w,chunks:writeEdit(w.chunks,{x:p.x-1,y:p.y,z:p.z},'stone')};
  const make=refine=>{const c=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(c,owner,{opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true,staticOcclusion:true,refineStaticOcclusion:true,compactStaticOcclusion:refine});if(!gpu)throw Error('no WebGL2');return {c,owner,gpu,gl:c.getContext('webgl2')};};
  const baseline=make(false),candidate=make(true),cases=[];
  const raf=()=>new Promise(requestAnimationFrame);
  function render(r,world,width,height,yaw,pitch,third,reduced){r.gpu.resize(width,height);r.gpu.setThirdPerson(third);r.gpu.render(world,'p1',yaw,pitch,p,undefined,undefined,reduced);}
  function read(r){const out=new Uint8Array(r.c.width*r.c.height*4);r.gl.readPixels(0,0,r.c.width,r.c.height,r.gl.RGBA,r.gl.UNSIGNED_BYTE,out);return out;}
  function sample(world,width,height,yaw,pitch,third,reduced){
   render(baseline,world,width,height,yaw,pitch,third,reduced);const a=read(baseline);
   render(candidate,world,width,height,yaw,pitch,third,reduced);const b=read(candidate);
   let differing=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])differing++;
   const x=baseline.gpu.report(),y=candidate.gpu.report();
   return {differing,baselineSubmitted:x.submitted,submitted:y.submitted,baselineDraws:x.drawCalls,draws:y.drawCalls,coarse:x.staticOcclusion,refined:y.staticOcclusion,compact:y.compactOcclusion,peak:candidate.owner.report().peakBytes};
  }
  try{
   // Every sample, including first/partially queried frames, changes the
   // canonical clock and checks actual full RGBA output. Turn/edit/resize
   // change the depth generation; no result may carry across them.
   for(const [name,world,width,height,yaw,pitch,third,reduced] of [['spawn',w,390,664,0,.1,true,false],['turn-first',w,390,664,1.9,-.25,false,false],['edit-landscape',edited,664,390,4.4,.28,true,true]]){
    const samples=[];for(let i=0;i<40;i++){samples.push(sample({...world,clock:i*17},width,height,yaw,pitch,third,reduced));await raf();}
    const picks=[.2,.5,.8].every(x=>JSON.stringify(baseline.gpu.pick(width*x,height*.6))===JSON.stringify(candidate.gpu.pick(width*x,height*.6)));
    cases.push({name,samples,picks});
   }
   const old=candidate.gl.drawElements;let interrupted=false;
   candidate.gl.drawElements=()=>{throw Error('injected adaptive draw failure');};
   try{render(candidate,edited,664,390,4.4,.28,true,true);}catch(error){interrupted=String(error).includes('injected adaptive draw failure');}finally{candidate.gl.drawElements=old;}
   const stale=candidate.gpu.pick(332,195)!==undefined,retired=candidate.gpu.report().staticOcclusion;
   const recovered=sample(edited,664,390,4.4,.28,true,true);
   baseline.gpu.dispose();candidate.gpu.dispose();
   return {cases,interrupted,stale,retired,recovered,released:[baseline.owner.report(),candidate.owner.report()]};
  }finally{baseline.gpu.dispose();candidate.gpu.dispose();}
 });
 const path=info.outputPath('jw353-compact-exact.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('jw353-compact-exact',{path,contentType:'application/json'});
 for(const c of result.cases){
  expect(c.samples[0].refined.omitted,c.name).toBe(0);expect(c.picks,c.name).toBe(true);
  for(const s of c.samples){expect(s.differing,c.name).toBe(0);expect(s.refined.pending).toBeLessThanOrEqual(4);expect(s.refined.segments).toBeLessThanOrEqual(128);expect(s.peak).toBeLessThanOrEqual(9292800);expect(s.compact.bytes).toBeLessThanOrEqual(192*1024);expect(s.compact.entries).toBeLessThanOrEqual(6);}
 }
 // Do not assume positive coarse queries contain hidden subranges. Require
 // an actual refined omission and a lower steady-state submission in at
 // least one scene; otherwise this engineering candidate has no evidence.
 expect(result.cases.some(c=>c.samples.slice(-5).every(s=>s.submitted===s.baselineSubmitted&&s.draws<s.baselineDraws&&s.compact.entries>0))).toBe(true);
 expect(result.interrupted).toBe(true);expect(result.stale).toBe(false);expect(result.retired.pending).toBe(0);expect(result.recovered.differing).toBe(0);expect(result.recovered.refined.omitted).toBe(0);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});

test('JW353 live attached adaptive versus compact GPU intervals retain complete paired measurements',async({page},info)=>{
 test.setTimeout(120000);await start(page);
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const w=createPhysicalWorld(17),p=w.entities.p1.position,host=document.createElement('div');host.style.cssText='position:fixed;inset:0;z-index:10';document.body.append(host);
  const modes=['coarse','adaptive'],make=mode=>{const c=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(c,owner,{opaqueMode:'extended-depth-sky',omitProvedColorClear:true,cacheDrawUniforms:true,staticOcclusion:true,refineStaticOcclusion:true,compactStaticOcclusion:mode==='adaptive'});if(!gpu)throw Error('no WebGL2');gpu.resize(390,664);c.style.cssText='width:390px;height:664px;display:block';return {c,owner,gpu};};
  const samples={coarse:[],adaptive:[]},arms=Object.fromEntries(modes.map(m=>[m,make(m)])),raf=()=>new Promise(requestAnimationFrame);
  try{
   for(const mode of [...modes,...modes.slice().reverse()]){
    const a=arms[mode];host.replaceChildren(a.c);let previous=await raf();const records=[];
    // Every interval after attachment is retained, including coarse discovery
    // and refinement. No blocking read/finish is inserted in timing path.
    for(let i=0;i<48;i++){
     a.gpu.render({...w,clock:i*3},'p1',0,.1,p);const report=a.gpu.report(),now=await raf();
     records.push({ms:now-previous,submitted:report.submitted,draws:report.drawCalls,occlusion:report.staticOcclusion,compact:report.compactOcclusion});previous=now;
    }
    samples[mode].push(...records);
   }
   const summary=rows=>{const a=rows.map(r=>r.ms).sort((x,y)=>x-y),q=p=>a[Math.ceil(a.length*p)-1];return {count:rows.length,p50:q(.5),p95:q(.95),p99:q(.99),rows};};
   return {coarse:summary(samples.coarse),adaptive:summary(samples.adaptive),limitations:['Attached renderer-only interval proxy; not physical scanout or GPU duration.','All transition and query-discovery intervals retained. Independent integrated unchanged performance test remains mandatory.']};
  }finally{for(const mode of modes)arms[mode].gpu.dispose();host.remove();}
 });
 const path=info.outputPath('jw353-compact-timing.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('jw353-compact-timing',{path,contentType:'application/json'});
 for(const mode of ['coarse','adaptive']){expect(result[mode].count).toBe(96);expect(result[mode].rows.every(r=>Number.isFinite(r.ms)&&r.ms>=0&&r.occlusion.pending<=4&&r.occlusion.segments<=128)).toBe(true);}
});
