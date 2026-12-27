const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');

test('JW322 independent Canvas command surfaces preserve pixels, regional picks, and bounded rain storage',async({page})=>{
 test.setTimeout(60000);await page.goto('http://127.0.0.1:8080/');
 const r=await page.evaluate(async()=>{
  const {createWorldRenderer}=await import('/game/render.js'),{createRenderPlans}=await import('/game/render-plans.js');
  const {RenderingResources}=await import('/game/render-resources.js'),{weather}=await import('/game/weather.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{site}=await import('/packages/world-kernel/founding.js'),{gait}=await import('/game/motion.js');
  const canvas=document.createElement('canvas');canvas.width=390;canvas.height=664;const ctx=canvas.getContext('2d');
  let seed=1;while(weather(seed,0).rain<=.2)seed++;const w=createPhysicalWorld(seed),p=w.entities.p1.position,t=site(seed);
  const local=gait().sample(p,0,true),other=gait().sample(w.entities.p2.position,0,true);
  const base={w,actor:'p1',localPose:local,otherPose:other,peerPosition:undefined,reduced:false,hud:{target:t,stage:'site',lit:false,progress:0,feast:false,market:undefined,field:undefined,dx:t.x-p.x,dz:t.z-p.z},walking:false,eyes:undefined,view:'classic',yaw:0,pitch:.1};
  const owner=new RenderingResources(),cached=createWorldRenderer(owner),reference=createWorldRenderer(new RenderingResources(),{cachePlans:false});
  const compare=frame=>{
   const pick=cached.render(ctx,frame),actual=ctx.getImageData(0,0,canvas.width,canvas.height).data,report=cached.resourceUsage();
   const expectedPick=reference.render(ctx,frame),expected=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   return {same:actual.every((v,i)=>v===expected[i]),picks:JSON.stringify(pick)===JSON.stringify(expectedPick),layers:report.plans.layers,bytes:report.plans.bytes,terrain:report.terrain.rebuilds,background:report.background.rebuilds};
  };
  const a=compare(base),b=compare(base),clock=compare({...base,w:{...w,clock:1}}),
   movement=compare({...base,w:{...w,clock:1},localPose:{...local,swing:.25}}),
   target=compare({...base,w:{...w,clock:1},localPose:{...local,swing:.25},hud:{...base.hud,target:{...t,x:t.x+1}}}),
   reduced=compare({...base,w:{...w,clock:1},reduced:true});
  canvas.width=844;canvas.height=390;const resized=compare({...base,view:'valley'}),repeat=compare({...base,view:'valley'});
  const held=new RenderingResources(0),fallback=createRenderPlans(held),fresh=createRenderPlans(new RenderingResources(),false);
  const drawRain=plan=>{ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.scale(canvas.width/800,canvas.height/544);plan.paintRain(ctx,seed,1,false);ctx.restore();return ctx.getImageData(0,0,canvas.width,canvas.height).data;};
  const partial=drawRain(fallback),direct=drawRain(fresh),fallbackSame=partial.every((v,i)=>v===direct[i]);
  fallback.dispose();fresh.dispose();cached.dispose();reference.dispose();cached.dispose();let rejected=false;try{cached.render(ctx,base);}catch{rejected=true;}
  return {a,b,clock,movement,target,reduced,resized,repeat,fallbackSame,released:owner.report(),rejected};
 });
 for(const item of [r.a,r.b,r.clock,r.movement,r.target,r.reduced,r.resized,r.repeat]){expect(item.same).toBe(true);expect(item.picks).toBe(true);expect(item.bytes).toBe(72*4*8);}
 expect(r.b.layers).toEqual(r.a.layers);
 expect(r.clock.layers.lighting.rebuilds).toBe(r.b.layers.lighting.rebuilds+1);expect(r.clock.layers.weather.rebuilds).toBe(r.b.layers.weather.rebuilds+1);
 expect(r.clock.layers.characters).toEqual(r.b.layers.characters);expect(r.clock.layers.interaction).toEqual(r.b.layers.interaction);
 expect(r.movement.layers.characters.rebuilds).toBe(r.clock.layers.characters.rebuilds+1);expect(r.movement.layers.lighting).toEqual(r.clock.layers.lighting);
 expect(r.target.layers.interaction.rebuilds).toBe(r.movement.layers.interaction.rebuilds+1);expect(r.target.layers.characters).toEqual(r.movement.layers.characters);
 expect(r.reduced.layers.weather.rebuilds).toBe(r.target.layers.weather.rebuilds+1);
 expect(r.repeat.layers).toEqual(r.resized.layers);expect(r.fallbackSame).toBe(true);expect(r.released.bytes).toBe(0);expect(r.released.allocations).toBe(0);expect(r.rejected).toBe(true);
});

test('JW322 GPU sky pool preserves exact pixels and measures draw versus pooled copy',async({page},info)=>{
 test.setTimeout(120000);await page.goto('http://127.0.0.1:8080/');
 const r=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const owner=new RenderingResources(),refOwner=new RenderingResources(),a=document.createElement('canvas'),b=document.createElement('canvas');
  const cached=createFrontierGPU(a,owner,{cacheSky:true}),direct=createFrontierGPU(b,refOwner,{cacheSky:false});
  const world=createPhysicalWorld(17),target=world.entities.p1.position,gl=a.getContext('webgl2'),ref=b.getContext('webgl2');
  const draw=(gpu,w=world,yaw=0,pitch=.1)=>gpu.render(w,'p1',yaw,pitch,target);
  const bytes=(canvas,g)=>{const d=new Uint8Array(canvas.width*canvas.height*4);g.readPixels(0,0,canvas.width,canvas.height,g.RGBA,g.UNSIGNED_BYTE,d);return d;};
  const compare=(width,height,yaw,third,w)=>{
   cached.resize(width,height);direct.resize(width,height);cached.setThirdPerson(third);direct.setThirdPerson(third);
   draw(cached,w,yaw);draw(direct,w,yaw);const x=bytes(a,gl),y=bytes(b,ref);
   let differing=0,maxDelta=0;for(let i=0;i<x.length;i++){if(x[i]!==y[i])differing++;maxDelta=Math.max(maxDelta,Math.abs(x[i]-y[i]));}
   return {differing,maxDelta,report:cached.report(),reference:direct.report(),picks:JSON.stringify(cached.pick(width/2,height/2))===JSON.stringify(direct.pick(width/2,height/2))};
  };
  const cases=[compare(390,664,0,true,world),compare(390,664,.5,false,{...world,clock:175}),compare(844,390,2,true,world),compare(390,664,0,true,world)];
  const plan0=cached.report();draw(cached,{...world,clock:1});const planLight=cached.report();draw(cached,{...world,clock:1},.15);const planView=cached.report();
  const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve)),samples={cached:[],direct:[]},completion={cached:[],direct:[]};
  for(const kind of ['cached','direct','direct','cached']){
   const c=kind==='cached'?a:b,g=kind==='cached'?gl:ref,gpu=kind==='cached'?cached:direct;c.style.cssText='position:absolute;inset:0;width:390px;height:664px';document.body.append(c);
   let prior;for(let i=0;i<25;i++){const now=await raf();if(prior!==undefined)samples[kind].push(now-prior);prior=now;draw(gpu);}c.remove();g.finish();
  }
  for(let i=0;i<24;i++)for(const kind of i%2?['direct','cached']:['cached','direct']){const g=kind==='cached'?gl:ref,gpu=kind==='cached'?cached:direct;g.finish();const t=performance.now();draw(gpu);g.finish();completion[kind].push(performance.now()-t);}
  const summary=x=>{const sorted=x.slice().sort((a,b)=>a-b);return {samples:x.length,p95:sorted[Math.ceil(x.length*.95)-1],p99:sorted[Math.ceil(x.length*.99)-1],raw:x};};
  const peak=owner.report();cached.dispose();direct.dispose();
  return {cases,plans:{initial:plan0,light:planLight,view:planView},eligible:cases.every(c=>c.differing===0)&&summary(samples.cached).p95<summary(samples.direct).p95,intervals:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,summary(v)])),completion:Object.fromEntries(Object.entries(completion).map(([k,v])=>[k,summary(v)])),peak,released:owner.report(),refReleased:refOwner.report()};
 });
 const path=info.outputPath('gpu-sky-pool.json');await fs.writeFile(path,JSON.stringify(r,null,2));await info.attach('gpu-sky-pool',{path,contentType:'application/json'});
 // This is a diagnostic candidate, not the active renderer or acceptance gate.
 // Exact equality is required for eligibility; a failed experiment is retained.
 for(const c of r.cases){expect(c.picks).toBe(true);expect(c.report.skyBytes).toBeGreaterThan(0);expect(Number.isSafeInteger(c.differing)).toBe(true);}
 expect(r.eligible).toBe(r.cases.every(c=>c.differing===0)&&r.intervals.cached.p95<r.intervals.direct.p95);
 expect(r.plans.light.lightingUpdates).toBe(r.plans.initial.lightingUpdates+1);expect(r.plans.light.viewRebuilds).toBe(r.plans.initial.viewRebuilds);
 expect(r.plans.view.viewRebuilds).toBe(r.plans.light.viewRebuilds+1);expect(r.plans.view.lightingUpdates).toBe(r.plans.light.lightingUpdates);
 expect(r.cases[1].report.skyRebuilds).toBe(r.cases[0].report.skyRebuilds);expect(r.cases[2].report.skyRebuilds).toBe(r.cases[1].report.skyRebuilds+1);
 expect(r.released.bytes).toBe(0);expect(r.refReleased.bytes).toBe(0);expect(r.peak.peakBytes).toBeLessThanOrEqual(r.peak.limit);
});

test('JW322 first-person depth plans independently invalidate target and peer without rebuilding raster',async({page})=>{
 test.setTimeout(60000);await page.goto('http://127.0.0.1:8080/');
 const r=await page.evaluate(async()=>{
  const {explorer}=await import('/game/explore.js'),{RenderingResources}=await import('/game/render-resources.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{gait}=await import('/game/motion.js');
  const owner=new RenderingResources(),eyes=explorer(owner),reference=explorer(new RenderingResources(),{cachePlans:false});
  const c=document.createElement('canvas');c.width=390;c.height=664;const ctx=c.getContext('2d'),w=createPhysicalWorld(17),p=w.entities.p1.position,q=w.entities.p2.position,local=gait().sample(p,0,true),other=gait().sample(q,0,true);
  const compare=(target,peer,clock=0)=>{
   const draw=e=>{ctx.clearRect(0,0,c.width,c.height);e.render(ctx,{...w,clock},'p1',Math.PI,.1,target,peer,0,other,false,local);return ctx.getImageData(0,0,c.width,c.height).data;};
   const a=draw(eyes),b=draw(reference);return {same:a.every((v,i)=>v===b[i]),usage:eyes.resourceUsage(),pick:JSON.stringify(eyes.pick(195,332))===JSON.stringify(reference.pick(195,332))};
  };
  const a=compare(q,q),b=compare(q,q,1),target=compare({...q,z:q.z+1},q,1),peer=compare({...q,z:q.z+1},{...q,x:q.x+.25},1);
  c.width=844;c.height=390;const resized=compare(q,q,1);eyes.dispose();reference.dispose();return {a,b,target,peer,resized,released:owner.report()};
 });
 for(const c of [r.a,r.b,r.target,r.peer,r.resized]){expect(c.same).toBe(true);expect(c.pick).toBe(true);}
 expect(r.b.usage.sprites.rebuilds).toEqual(r.a.usage.sprites.rebuilds);
 expect(r.b.usage.regionScans).toBe(r.a.usage.regionScans);
 expect(r.resized.usage.rayPool.allocations).toBe(1);
 expect(r.target.usage.sprites.rebuilds.interaction).toBe(r.b.usage.sprites.rebuilds.interaction+1);
 expect(r.target.usage.sprites.rebuilds.characters).toBe(r.b.usage.sprites.rebuilds.characters);
 expect(r.peer.usage.sprites.rebuilds.characters).toBe(r.target.usage.sprites.rebuilds.characters+1);
 expect(r.peer.usage.sprites.rebuilds.interaction).toBe(r.target.usage.sprites.rebuilds.interaction);
 expect(r.peer.usage.rebuilds).toBe(r.a.usage.rebuilds);expect(r.resized.usage.rebuilds).toBeGreaterThan(r.peer.usage.rebuilds);expect(r.released.bytes).toBe(0);
});
