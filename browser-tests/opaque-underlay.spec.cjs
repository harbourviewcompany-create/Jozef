const {test,expect}=require('@playwright/test'),fs=require('node:fs/promises');

test('JW330 Canvas opaque suffix preserves exact pixels, picks and lifecycle under edits and rotation',async({page},info)=>{
 test.setTimeout(90000);
 const url='http://127.0.0.1:8080/jw330.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body>'}));await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {createWorldRenderer}=await import('/game/render.js'),{explorer}=await import('/game/explore.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{site}=await import('/packages/world-kernel/founding.js'),{gait}=await import('/game/motion.js'),{Runtime}=await import('/packages/runtime/index.js'),{weather}=await import('/game/weather.js');
  const make=clip=>{
   const owner=new RenderingResources(),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false}),eyes=explorer(owner),renderer=createWorldRenderer(owner,{clipUnderlay:clip});
   return {owner,canvas,ctx,eyes,renderer};
  };
  const rt=new Runtime(createPhysicalWorld(17));rt.start();const w=rt.presentationSnapshot(),before=JSON.stringify(w);
  let seed=1;while(weather(seed,0).rain<.35)seed++;
  const wet=createPhysicalWorld(seed),cases=[];
  const compare=(label,world,width,height,yaw,pitch,view='classic',walking=true,reduced=false)=>{
   const ref=make(false),alt=make(true);
   const p=world.entities.p1.position,q=world.entities.p2.position,t=site(world.seed),local=gait().sample(p,0,true),other=gait().sample(q,0,true);
   const frame={w:world,actor:'p1',localPose:local,otherPose:other,peerPosition:undefined,reduced,hud:{target:t,stage:'site',lit:false,progress:0,feast:false,dx:t.x-p.x,dz:t.z-p.z},walking,view,yaw,pitch};
   const draw=r=>{r.canvas.width=width;r.canvas.height=height;const picks=r.renderer.render(r.ctx,{...frame,eyes:r.eyes});return {bytes:r.ctx.getImageData(0,0,width,height).data,picks:[picks,r.eyes.pick(width*.5,height*.5)]};};
   const a=draw(ref),b=draw(alt);let differing=0;for(let i=0;i<a.bytes.length;i++)if(a.bytes[i]!==b.bytes[i])differing++;
   const usage=alt.renderer.resourceUsage(),eyes=alt.eyes.resourceUsage();
   const initial=alt.owner.report();alt.renderer.render(alt.ctx,{...frame,eyes:alt.eyes});const repeat=alt.eyes.resourceUsage();
   const ownership=[ref.owner.report(),alt.owner.report()];
   for(const r of [ref,alt]){r.renderer.dispose();r.eyes.dispose();r.renderer.dispose();r.eyes.dispose();}
   cases.push({label,differing,picks:JSON.stringify(a.picks)===JSON.stringify(b.picks),omitted:usage.omittedUnderlayPixels,rows:eyes.underlayRows,rebuilds:[eyes.rebuilds,repeat.rebuilds],initial,ownership,released:[ref.owner.report(),alt.owner.report()]});
  };
  compare('portrait down',w,390,664,0,.55);
  compare('portrait level',w,390,664,1.9,0);
  compare('portrait up',w,390,664,Math.PI,-.45);
  compare('landscape angled',w,844,390,4.4,.28);
  compare('wet',wet,390,664,0,.25);
  compare('reduced',wet,844,390,2,.4,'classic',true,true);
  rt.dispatch({id:'jw330-edit',actor:'p1',revision:rt.revision,type:'mine',position:{...w.entities.p1.position,y:w.entities.p1.position.y-1}});
  compare('canonical edit',rt.presentationSnapshot(),390,664,0,.55);
  compare('classic',w,390,664,0,0,'classic',false);
  compare('valley',w,844,390,0,0,'valley',false);
  return {cases,unchanged:JSON.stringify(w)===before};
 });
 const path=info.outputPath('opaque-underlay-exact.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('opaque-underlay-exact',{path,contentType:'application/json'});
 expect(result.unchanged).toBe(true);expect(result.cases.some(c=>c.omitted>0)).toBe(true);
 for(const c of result.cases){expect(c.differing,JSON.stringify(c)).toBe(0);expect(c.picks).toBe(true);expect(c.rebuilds[1]).toBe(c.rebuilds[0]);expect(c.ownership[1].bytes).toBeLessThanOrEqual(c.ownership[0].bytes);for(const r of c.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}}
 expect(result.cases.filter(c=>['classic','valley'].includes(c.label)).every(c=>c.omitted===0)).toBe(true);
});

test('JW330 attached GPU opaque prefix ABBA presentation diagnostic',async({page},info)=>{
 test.setTimeout(90000);
 const url='http://127.0.0.1:8080/jw330-gpu.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body>'}));await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const world=createPhysicalWorld(17),p=world.entities.p1.position,raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  const modes=['reference','extended-depth-sky'];
  const make=mode=>{const canvas=document.createElement('canvas'),owner=new RenderingResources(),gpu=createFrontierGPU(canvas,owner,{opaqueMode:mode});if(!gpu)throw Error('WebGL2 unavailable');canvas.style.cssText='position:absolute;inset:0;width:390px;height:664px';gpu.resize(390,664);gpu.setThirdPerson(true);return {canvas,owner,gpu,gl:canvas.getContext('webgl2')};};
  const subjects=Object.fromEntries(modes.map(mode=>[mode,make(mode)])),samples=Object.fromEntries(modes.map(mode=>[mode,[]])),submit=Object.fromEntries(modes.map(mode=>[mode,[]]));
  const draw=(r,i)=>r.gpu.render({...world,clock:i},'p1',0,.1,p);
  for(const mode of [...modes,...modes.slice().reverse()]){
   const r=subjects[mode];document.body.append(r.canvas);draw(r,0);r.gl.finish();
   let previous;for(let i=0;i<25;i++){const now=await raf();if(previous!==undefined)samples[mode].push(now-previous);previous=now;const start=performance.now();draw(r,i+1);submit[mode].push(performance.now()-start);}
   await raf();r.gl.finish();r.canvas.remove();
  }
  const summarize=raw=>{const sorted=raw.slice().sort((a,b)=>a-b);return {raw,p95:sorted[Math.ceil(sorted.length*.95)-1],p99:sorted[Math.ceil(sorted.length*.99)-1]};};
  const measurements=Object.fromEntries(modes.map(mode=>[mode,{interval:summarize(samples[mode]),submission:summarize(submit[mode]),report:subjects[mode].gpu.report()}]));
  for(const r of Object.values(subjects))r.gpu.dispose();
  return {measurements,released:Object.values(subjects).map(r=>r.owner.report())};
 });
 const path=info.outputPath('opaque-prefix-presentation.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('opaque-prefix-presentation',{path,contentType:'application/json'});
 for(const r of Object.values(result.measurements)){expect(r.interval.raw.length).toBe(48);expect(r.interval.raw.every(v=>Number.isFinite(v)&&v>=0)).toBe(true);}
 expect(result.measurements['extended-depth-sky'].report.extendedPrefixIndices).toBeGreaterThan(0);
 for(const r of result.released){expect(r.bytes).toBe(0);expect(r.allocations).toBe(0);}
});
