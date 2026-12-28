const {test,expect}=require('@playwright/test');

test('JW310 GPU gameplay shares durable movement and restores perspectives',async({page},info)=>{
 await page.setViewportSize({width:960,height:960});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/?frontier=1');
 await expect(page.locator('#frontier')).toBeVisible();
 await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','1');
 await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','1');
 await page.screenshot({path:info.outputPath('living-frontier-gameplay.png')});
 await page.locator('#frontier-view').click();await expect(page.locator('#frontier-view')).toHaveText('Third person');
 await page.keyboard.press('ArrowLeft');await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','2');
 await page.locator('#view').click();await expect(page.locator('#frontier')).toBeHidden();
 await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
 await page.locator('#explore').click();await expect(page.locator('#frontier')).toBeVisible();
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','2');
 expect(errors).toEqual([]);
});

test('JW310 GPU authority invalidates canonical edits and releases all owned resources',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 const report=await page.evaluate(async()=>{
  const {RenderingResources}=await import('/game/render-resources.js');
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const owner=new RenderingResources(),canvas=document.createElement('canvas'),gpu=createFrontierGPU(canvas,owner);
  if(!gpu)throw Error('WebGL2 unavailable');
  const rt=new Runtime(createPhysicalWorld(17));rt.start();const first=rt.presentationSnapshot(),p=first.entities.p1.position;
  gpu.resize(390,664);gpu.render(first,'p1',0,.1,p);const before=gpu.report();
  rt.dispatch({id:'gpu-mine',actor:'p1',revision:rt.revision,type:'mine',position:{...p,y:p.y-1}});
  gpu.render(rt.presentationSnapshot(),'p1',0,.1,p);const after=gpu.report();
  const held=owner.reserve(owner.limit-owner.report().bytes,'fault injection');
  rt.dispatch({id:'gpu-mine-second',actor:'p1',revision:rt.revision,type:'mine',position:{x:p.x-1,y:p.y-1,z:p.z}});
  let blocked=false;try{gpu.render(rt.presentationSnapshot(),'p1',0,.1,p);}catch{blocked=true;}
  const stalePick=gpu.pick(195,330)!==undefined;held.release();
  gpu.render(rt.presentationSnapshot(),'p1',0,.1,p);
  const usage=owner.report();gpu.dispose();gpu.dispose();
  return {before,after,blocked,stalePick,usage,released:owner.report(),disposed:gpu.report()};
 });
 expect(report.after.rebuilds).toBe(report.before.rebuilds+1);
 expect(report.blocked).toBe(true);expect(report.stalePick).toBe(false);
 expect(report.usage.peakBytes).toBeLessThanOrEqual(report.usage.limit);
 expect(report.released.bytes).toBe(0);expect(report.released.allocations).toBe(0);expect(report.disposed.disposed).toBe(true);
});

test('JW310 GPU context loss falls back safely and permits graphics recovery',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=1');
 await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
 await page.locator('#frontier-view').click();
 for(let cycle=0;cycle<2;cycle++){
 await page.evaluate(()=>{
  const canvas=document.querySelector('#frontier'),gl=canvas.getContext('webgl2'),loss=gl.getExtension('WEBGL_lose_context');
  if(!loss)throw Error('Context loss injection unavailable');
  loss.loseContext();setTimeout(()=>loss.restoreContext(),150);
 });
 await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
 await expect(page.locator('#status')).toContainText('preserves your world');
 await page.waitForTimeout(400);await page.locator('#explore').click();
 await expect(page.locator('#frontier')).toBeVisible();
 await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
 await expect(page.locator('#frontier-view')).toHaveText('Third person');
 }
});

test('JW310 playable GPU mode retains unchanged frame and simulation gates',async({page},info)=>{
 test.setTimeout(60000);
 await page.goto('http://127.0.0.1:8080/?frontier=1&profile=1');
 await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
 const read=async()=>JSON.parse(await page.locator('#profile').textContent());
 await expect.poll(async()=>(await read()).budgets.frameP95.samples,{timeout:40000}).toBeGreaterThanOrEqual(120);
 const report=await read();const path=info.outputPath('frontier-performance.json');
 await require('node:fs/promises').writeFile(path,JSON.stringify(report,null,2));
 await info.attach('frontier-performance',{path,contentType:'application/json'});
 for(const key of ['frameP95','frameP99','simulationP95'])expect(report.budgets[key].status,JSON.stringify(report.budgets[key])).toBe('pass');
 expect(report.renderResources.status).toBe('pass');expect(report.failures).toBe(0);
});

test('JW310 GPU first-person picking commits the independently specified spawn voxel',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?frontier=1');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 const saved=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('jozef-reborn',1);req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('worlds','readonly'),get=tx.objectStore('worlds').get('jozef-reborn-world-v2');
   get.onsuccess=()=>resolve(JSON.parse(get.result));get.onerror=()=>reject(get.error);tx.oncomplete=()=>db.close();};
 }));
 const before=await saved(),p=before.entities.p1.position;
 await page.locator('#frontier-view').click();
 const box=await page.locator('#world').boundingBox();
 await page.locator('#world').click({position:{x:box.width*.5,y:box.height*485/544}});
 await expect(page.locator('#inventory')).toContainText('Earth 1');
 const after=await saved(),added=Object.keys(after.receipts).filter(id=>!Object.hasOwn(before.receipts,id));
 expect(added).toHaveLength(1);
 expect(JSON.parse(after.receipts[added[0]])).toEqual(['p1','mine',p.x-1,p.y,p.z,null,before.revision]);
});

test('JW310 exact GPU frustum culling and idle figure reuse preserve rendered pixels and picks',async({page})=>{
 test.setTimeout(60000);
 await page.goto('http://127.0.0.1:8080/');
 const output=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {RenderingResources}=await import('/game/render-resources.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const runtime=new Runtime(createPhysicalWorld(17));runtime.start();
  const owner=new RenderingResources(),referenceOwner=new RenderingResources();
  const canvas=document.createElement('canvas'),referenceCanvas=document.createElement('canvas');
  const gpu=createFrontierGPU(canvas,owner),reference=createFrontierGPU(referenceCanvas,referenceOwner,{cull:false});
  if(!gpu||!reference)throw Error('WebGL2 unavailable');
  const pixels=c=>{
   const gl=c.getContext('webgl2'),data=new Uint8Array(c.width*c.height*4);
   gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,data);return data;
  };
  const check=(third,yaw,pitch,width,height)=>{
   const w=runtime.presentationSnapshot(),p=w.entities.p1.position;
   gpu.resize(width,height);reference.resize(width,height);
   gpu.setThirdPerson(third);reference.setThirdPerson(third);
   gpu.render(w,'p1',yaw,pitch,p);reference.render(w,'p1',yaw,pitch,p);
   const actual=pixels(canvas),expected=pixels(referenceCanvas),before=gpu.report();
   const same=actual.every((v,i)=>v===expected[i]);
   const picks=[[width/2,height/2],[width*.35,height*.7],[width*.8,height*.9]].every(([x,y])=>JSON.stringify(gpu.pick(x,y))===JSON.stringify(reference.pick(x,y)));
   gpu.render(w,'p1',yaw,pitch,p);const after=gpu.report();
   return {same,picks,stable:after.figureUploads===before.figureUploads,submitted:after.submitted,available:after.available};
  };
  const cases=[check(true,0,.1,390,664),check(false,.6,.1,390,664),check(true,2.1,-.3,844,390)];
  const p=runtime.presentationSnapshot().entities.p1.position;
  runtime.dispatch({id:'gpu-cull-mine',actor:'p1',revision:runtime.revision,type:'mine',position:{...p,y:p.y-1}});
  cases.push(check(true,0,.1,390,664));
  const w=runtime.presentationSnapshot(),before=gpu.report();
  gpu.render(w,'p1',0,.1,p,{visual:p,swing:.5,moving:true,action:'walk',facing:1});
  const animated=gpu.report();
  gpu.dispose();reference.dispose();
  return {cases,animated: animated.figureUploads>before.figureUploads,released:owner.report().bytes+referenceOwner.report().bytes===0};
 });
 for(const c of output.cases){expect(c.same,JSON.stringify(c)).toBe(true);expect(c.picks).toBe(true);expect(c.stable).toBe(true);expect(c.submitted).toBeLessThanOrEqual(c.available);}
 expect(output.cases.some(c=>c.submitted<c.available*.85)).toBe(true);
 expect(output.animated).toBe(true);expect(output.released).toBe(true);
});

test('JW320 independent near and wide geometry, pooled uploads and interrupted replacement',async({page})=>{
 test.setTimeout(60000);
 await page.goto('http://127.0.0.1:8080/');
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');const {RenderingResources}=await import('/game/render-resources.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');const {writeEdit}=await import('/packages/world-kernel/spatial.js');const {voxel}=await import('/packages/world-kernel/index.js');
  const owner=new RenderingResources(),other=new RenderingResources(),canvas=document.createElement('canvas'),referenceCanvas=document.createElement('canvas');
  const gpu=createFrontierGPU(canvas,owner),reference=createFrontierGPU(referenceCanvas,other,{cull:false});if(!gpu||!reference)throw Error('WebGL2 unavailable');
  const w=createPhysicalWorld(17),p=w.entities.p1.position;
  const edit=(world,q)=>({...world,chunks:writeEdit(world.chunks,q,voxel(world,q)===null?'dirt':null)});
  const render=world=>gpu.render(world,'p1',0,.1,p);
  gpu.resize(390,664);reference.resize(390,664);render(w);const base=gpu.report();
  // Synthetic far edit measures partition independence; gameplay command
  // admission/reach and durable acknowledgement are exercised separately.
  const far=edit(w,{x:80,y:p.y,z:80});render(far);const wide=gpu.report();
  const near=edit(far,{x:0,y:p.y-1,z:0});render(near);const local=gpu.report();
  const gl=canvas.getContext('webgl2'),saved=gl.bufferSubData;
  let failed=false;gl.bufferSubData=()=>{throw Error('injected static upload interruption');};
  const next=edit(near,{x:-1,y:p.y-1,z:0});
  try{render(next);}catch(error){failed=String(error).includes('injected');}finally{gl.bufferSubData=saved;}
  const stalePick=gpu.pick(195,332)!==undefined;render(next);const recovered=gpu.report();
  reference.render(next,'p1',0,.1,p);
  const pixels=c=>{const g=c.getContext('webgl2'),data=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,data);return data;};
  const a=pixels(canvas),b=pixels(referenceCanvas),equal=a.every((v,i)=>v===b[i]);
  const picks=[[195,332],[120,464],[312,597]].every(([x,y])=>JSON.stringify(gpu.pick(x,y))===JSON.stringify(reference.pick(x,y)));
  const usage=owner.report();gpu.dispose();reference.dispose();
  return {base,wide,local,failed,stalePick,recovered,equal,picks,usage,released:owner.report(),referenceReleased:other.report()};
 });
 expect(result.wide.terrainRebuilds).toBe(result.base.terrainRebuilds);
 expect(result.wide.decorRebuilds).toBe(result.base.decorRebuilds+1);
 expect(result.wide.regions.rebuilds).toBe(result.base.regions.rebuilds);
 expect(result.local.terrainRebuilds).toBe(result.wide.terrainRebuilds+1);
 expect(result.local.regions.rebuilds).toBeGreaterThan(result.wide.regions.rebuilds);
 expect(result.local.regions.rebuilds-result.wide.regions.rebuilds).toBeLessThan(16);
 expect(result.local.staticReuses).toBeGreaterThan(result.base.staticReuses);
 expect(result.local.figureUploads).toBe(result.base.figureUploads);
 expect(result.failed).toBe(true);expect(result.stalePick).toBe(false);expect(result.equal).toBe(true);expect(result.picks).toBe(true);
 expect(result.usage.peakBytes).toBeLessThanOrEqual(result.usage.limit);
 expect(result.released.bytes).toBe(0);expect(result.released.allocations).toBe(0);expect(result.referenceReleased.bytes).toBe(0);
});

test('JW321 inactive input canvas releases backing while logical GPU viewport and exact picking survive orientation',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:8080/?frontier=1&profile=1');
 const world=page.locator('#world'),frontier=page.locator('#frontier');await expect(frontier).toHaveAttribute('data-rendered-revision','0');
 const portrait=await page.evaluate(()=>{const w=document.querySelector('#world'),f=document.querySelector('#frontier'),b=w.getBoundingClientRect();return {w:w.width,h:w.height,fw:f.width,fh:f.height,cssW:b.width,cssH:b.height};});
 expect(portrait.w*portrait.h).toBeLessThanOrEqual(1);expect(portrait.fw).toBeGreaterThan(1);expect(portrait.cssW).toBeGreaterThan(1);
 await page.setViewportSize({width:844,height:390});await expect.poll(()=>frontier.evaluate(e=>e.width>e.height)).toBe(true);
 expect(await world.evaluate(e=>e.width*e.height)).toBeLessThanOrEqual(1);
 await page.setViewportSize({width:390,height:844});await expect.poll(()=>frontier.evaluate(e=>e.width<e.height)).toBe(true);
 await page.locator('#frontier-view').click();await expect(frontier).toHaveAttribute('data-rendered-revision','0');
 const box=await world.boundingBox();await world.click({position:{x:box.width*.5,y:box.height*485/544}});await expect(page.locator('#inventory')).toContainText('Earth 1');
 await page.locator('#view').click();await expect(frontier).toBeHidden();await expect.poll(()=>world.evaluate(e=>e.width*e.height)).toBeGreaterThan(1);
 await expect(world).toHaveAttribute('data-committed-revision','1');await page.reload();await expect(frontier).toHaveAttribute('data-rendered-revision','1');
});

test('JW321 background suspension disposes visible and hidden render resources and restores authoritative perspective',async({page})=>{
 test.setTimeout(60000);await page.goto('http://127.0.0.1:8080/?frontier=1&profile=1');
 const world=page.locator('#world'),frontier=page.locator('#frontier');await expect(frontier).toHaveAttribute('data-rendered-revision','0');
 await page.keyboard.press('ArrowLeft');await expect(world).toHaveAttribute('data-committed-revision','1');await expect(frontier).toHaveAttribute('data-rendered-revision','1');
 await page.locator('#frontier-view').click();await expect(page.locator('#frontier-view')).toHaveText('Third person');await expect(frontier).toHaveAttribute('data-rendered-revision','1');
 const hidden=flag=>page.evaluate(value=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>value});document.dispatchEvent(new Event('visibilitychange'));},flag);
 for(let i=0;i<3;i++){
  await hidden(true);await expect.poll(()=>frontier.evaluate(c=>c.width*c.height)).toBe(0);await expect(frontier).toBeHidden();
  await expect(world).toHaveAttribute('data-presentation-state','suspended');await expect(world).toHaveAttribute('data-suspended-render-bytes','0');
  expect(await world.evaluate(c=>c.width*c.height)).toBeLessThanOrEqual(1);await expect(frontier).not.toHaveAttribute('data-rendered-revision',/./);
  await page.keyboard.press('ArrowLeft');await expect(world).toHaveAttribute('data-committed-revision','1');
  await hidden(false);await expect(frontier).toBeVisible();await expect(frontier).toHaveAttribute('data-rendered-revision','1');await expect(page.locator('#frontier-view')).toHaveText('Third person');
  await expect(world).toHaveAttribute('data-presentation-state','active');
 }
 await page.keyboard.press('ArrowLeft');await expect(world).toHaveAttribute('data-committed-revision','2');await page.reload();await expect(frontier).toHaveAttribute('data-rendered-revision','2');
});

test('JW322 GPU loss during submission recovers before or after the queued loss event',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=1');const canvas=page.locator('#frontier');
 await expect(canvas).toHaveAttribute('data-rendered-revision','0');
 await page.evaluate(()=>{
  const gl=document.querySelector('#frontier').getContext('webgl2'),extension=gl.getExtension('WEBGL_lose_context'),draw=gl.drawElements;
  if(!extension)throw Error('Context loss injection unavailable');let pending=true;
  gl.drawElements=function(...args){if(pending){pending=false;extension.loseContext();setTimeout(()=>extension.restoreContext(),150);}return draw.apply(this,args);};
 });
 await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');await expect(page.locator('#status')).toContainText('preserves your world');
 await page.waitForTimeout(500);await page.locator('#explore').click();await expect(canvas).toHaveAttribute('data-rendered-revision','0');
 await page.keyboard.press('ArrowLeft');await expect(canvas).toHaveAttribute('data-rendered-revision','1');
});

test('JW323 GPU picking admits a lazy reusable generation and drops it on interruption',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 const r=await page.evaluate(async()=>{
  const {RenderingResources}=await import('/game/render-resources.js'),{createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{camera,RAY_SAMPLE_BYTES}=await import('/packages/presentation/camera.js');
  const owner=new RenderingResources(),c=document.createElement('canvas'),gpu=createFrontierGPU(c,owner);
  const w=createPhysicalWorld(17),p=w.entities.p1.position;gpu.resize(390,664);gpu.setThirdPerson(false);
  const render=()=>gpu.render(w,'p1',0,.1,p),pick=()=>gpu.pick(195,545),ref=camera(w,p,0,.1,390,664).cast(195,545);
  render();const initial=gpu.report().rayPool,held=owner.reserve(owner.limit-owner.report().bytes);
  const exhausted=pick()===undefined;held.release();const first=pick(),allocated=gpu.report().rayPool;
  render();const next=pick(),reused=gpu.report().rayPool;
  gpu.resize(664,390);const resized=gpu.report().rayPool,stale=pick()===undefined;
  render();const afterResize=gpu.pick(332,320),expected=camera(w,p,0,.1,664,390).cast(332,320);
  gpu.setThirdPerson(true);const perspectiveStale=pick()===undefined;
  render();const ext=c.getContext('webgl2').getExtension('WEBGL_lose_context');ext.loseContext();
  const lossStale=pick()===undefined;
  gpu.dispose();gpu.dispose();return {RAY_SAMPLE_BYTES,initial,exhausted,allocated,reused,resized,stale,perspectiveStale,lossStale,first,next,ref,afterResize,expected,released:owner.report(),disposal:gpu.report().rayPool};
 });
 expect(r.initial.bytes).toBe(0);expect(r.exhausted).toBe(true);expect(r.ref).toBeTruthy();
 expect(r.first).toEqual(r.ref);expect(r.next).toEqual(r.ref);expect(r.allocated.bytes).toBe(r.RAY_SAMPLE_BYTES);
 expect(r.reused.allocations).toBe(1);expect(r.reused.reuses).toBe(1);
 expect(r.resized.bytes).toBe(0);expect(r.stale).toBe(true);expect(r.perspectiveStale).toBe(true);expect(r.lossStale).toBe(true);
 expect(r.afterResize).toEqual(r.expected);expect(r.disposal.disposed).toBe(true);expect(r.released.bytes).toBe(0);expect(r.released.allocations).toBe(0);
});
