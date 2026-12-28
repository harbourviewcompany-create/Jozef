const {test,expect}=require('@playwright/test'),fs=require('node:fs/promises');
const {browserSchedulerSnapshot,schedulerDelta}=require('../tools/browser-scheduler-snapshot.cjs');
const URL='http://127.0.0.1:8080/';
const arms=['reference','clip'];

// Test only the stage scrolling interpretation, not visibility, opacity,
// render size, simulation cadence or frame accounting.
async function setArm(page,arm){
 const actual=await page.evaluate(arm=>{
  const main=document.querySelector('main');
  main.style.overflow=arm==='restore'?'':arm==='reference'?'hidden':'clip';
  const style=getComputedStyle(main);
  return [style.overflowX,style.overflowY,main.scrollLeft,main.scrollTop];
 },arm);
 expect(actual.slice(0,2)).toEqual(arm==='reference'?['hidden','hidden']:['clip','clip']);
 expect(actual.slice(2)).toEqual([0,0]);
}
async function start(page,backend,profile){
 await page.goto(URL+'?'+(backend==='gpu'?'frontier=1&':'')+(profile?'profile=1':''));
 await expect(page.locator('main')).toHaveCSS('overflow-x','clip');
 if(backend==='gpu')await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
 else{await page.locator('#explore').click();await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');}
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
async function geometry(page,backend){
 return page.evaluate(backend=>{
  const main=document.querySelector('main'),world=document.querySelector('#world'),surface=document.querySelector(backend==='gpu'?'#frontier':'#world');
  const rect=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height];};
  const visual=[...main.querySelectorAll(':scope > header,:scope > section,:scope > #status,:scope > nav,:scope > #hud-menu,:scope > #frontier-view')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none');
  const controls=[...main.querySelectorAll('button')].filter(e=>!e.hidden&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&!e.closest('[hidden]'));
  const hit=e=>{const r=e.getBoundingClientRect(),v=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return v?.closest('button')?.id||v?.closest('button')?.textContent||v?.id||v?.tagName||null;};
  const r=world.getBoundingClientRect(),center=[.45,.6,.75,.89].map(y=>document.elementFromPoint(r.left+r.width*.5,r.top+r.height*y)?.id);
  return {stage:rect(main),world:rect(world),presentation:rect(surface),backing:[surface.width,surface.height,world.width,world.height],visual:visual.map(e=>[e.id||e.tagName,rect(e)]),controls:controls.map(e=>[e.id||e.textContent,rect(e),hit(e)]),center};
 },backend);
}
async function compareScreenshots(page,a,b){
 return page.evaluate(async([a,b])=>{
  const image=async data=>{const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);return {width:img.width,height:img.height,rgba:ctx.getImageData(0,0,c.width,c.height).data};};
  const x=await image(a),y=await image(b);if(x.width!==y.width||x.height!==y.height)return {dimensionsEqual:false,differing:-1,maxDelta:255,centerColors:0};
  let differing=0,maxDelta=0;for(let i=0;i<x.rgba.length;i++){const delta=Math.abs(x.rgba[i]-y.rgba[i]);if(delta)differing++;maxDelta=Math.max(maxDelta,delta);}
  const colors=new Set();for(let r=Math.round(x.height*.3);r<Math.round(x.height*.7);r+=Math.max(1,Math.floor(x.height/32)))for(let c=Math.round(x.width*.3);c<Math.round(x.width*.7);c+=Math.max(1,Math.floor(x.width/32))){const i=(r*x.width+c)*4;colors.add((x.rgba[i]>>4)*256+(x.rgba[i+1]>>4)*16+(x.rgba[i+2]>>4));}
  return {dimensionsEqual:true,differing,maxDelta,centerColors:colors.size,width:x.width,height:x.height};
 },[a.toString('base64'),b.toString('base64')]);
}
for(const backend of ['gpu','canvas']){
 test('JW345 '+backend+' non-scrolling stage preserves actual composed pixels',async({page},info)=>{
  test.setTimeout(90000);
  const results=[];
  for(const size of [{width:390,height:664},{width:844,height:390}]){
   await page.setViewportSize(size);await start(page,backend,false);
   // Real game pause stops canonical clock; preserve the submitted frame in
   // the compositor. Compare with menu both visible and hidden for static
   // exact output only. The timing experiment never hides any panel.
   await page.locator('#hud-menu').click();await expect(page.locator('#hud-panel')).toBeVisible();
   for(const menuVisible of [true,false]){
    await page.locator('#hud-panel').evaluate((e,v)=>e.style.visibility=v?'':'hidden',menuVisible);
    await setArm(page,'reference');const baseline=await geometry(page,backend);
    const take=async()=>{await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));return await page.screenshot({animations:'disabled'});};
    const a=await take();
    await fs.writeFile(info.outputPath(backend+'-'+size.width+'-'+menuVisible+'-reference.png'),a);
    for(const arm of arms.slice(1)){
     await setArm(page,arm);const next=await geometry(page,backend),b=await take(),pixels=await compareScreenshots(page,a,b);
     const geometryEqual=JSON.stringify(next)===JSON.stringify(baseline);
     const eligible=pixels.dimensionsEqual&&pixels.differing===0&&pixels.centerColors>3&&geometryEqual;
     if(!eligible)await fs.writeFile(info.outputPath(backend+'-'+size.width+'-'+menuVisible+'-'+arm+'.png'),b);
     results.push({size,menuVisible,arm,pixels,geometryEqual,eligible});
    }
    await setArm(page,'reference');
    const repeated=await compareScreenshots(page,a,await take());
    results.push({size,menuVisible,arm:'reference-repeat',pixels:repeated,geometryEqual:JSON.stringify(await geometry(page,backend))===JSON.stringify(baseline),eligible:repeated.dimensionsEqual&&repeated.differing===0&&repeated.centerColors>3});
   }
   await setArm(page,'restore');
   await page.locator('#hud-panel').evaluate(e=>e.style.visibility='');
   const scroll=await page.evaluate(()=>{
    const main=document.querySelector('main'),menu=document.querySelector('#hud-panel');
    main.scrollTop=80;main.scrollLeft=80;
    const result={top:main.scrollTop,left:main.scrollLeft,menuOverflow:getComputedStyle(menu).overflowY,focus:document.activeElement?.id};
    return result;
   });
   expect([scroll.top,scroll.left]).toEqual([0,0]);
   expect(scroll.menuOverflow).toBe('auto');
   await page.locator('#hud-close').click();
  }
  const path=info.outputPath('stage-clip-exact.json');await fs.writeFile(path,JSON.stringify(results,null,2));await info.attach('stage-clip-exact',{path,contentType:'application/json'});
  // Every candidate and reference-repeat comparison must be exact.
  for(const r of results){expect(r.eligible,JSON.stringify(r)).toBe(true);expect(r.geometryEqual,JSON.stringify(r)).toBe(true);}
 });

 test('JW345 '+backend+' full gameplay stage clipping ABBA intervals',async({page},info)=>{
  test.setTimeout(120000);await page.setViewportSize({width:390,height:664});await start(page,backend,true);
  const geometry0=await geometry(page,backend),samples=Object.fromEntries(arms.map(a=>[a,[]])),geometryChecks=[],scheduler=[];
  // Keep real game rendering, HUD, profile, canonical simulation and all RAF
  // samples. Symmetric arm ordering controls for progressive warmup.
  for(const arm of [...arms,...arms.slice().reverse()]){
   await setArm(page,arm);
   const before=browserSchedulerSnapshot();
   const raw=await page.evaluate(async()=>{const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));await raf();await raf();let previous;const out=[];for(let i=0;i<65;i++){const t=await raf();if(previous!==undefined)out.push(t-previous);previous=t;}return out;});
   const after=browserSchedulerSnapshot();
   scheduler.push({arm,before,after,delta:schedulerDelta(before,after)});
   samples[arm].push(...raw);const g=await geometry(page,backend);
   geometryChecks.push({arm,stage:JSON.stringify(g.stage)===JSON.stringify(geometry0.stage),backing:JSON.stringify(g.backing)===JSON.stringify(geometry0.backing),center:JSON.stringify(g.center)===JSON.stringify(geometry0.center)});
  }
  await setArm(page,'restore');const summary=raw=>{const sorted=raw.slice().sort((a,b)=>a-b),q=p=>sorted[Math.ceil(sorted.length*p)-1];return {samples:raw.length,p50:q(.5),p95:q(.95),p99:q(.99),raw};};
  const report={backend,intervals:Object.fromEntries(arms.map(a=>[a,summary(samples[a])])),geometryChecks,scheduler,profile:await page.locator('#profile').evaluate(e=>JSON.parse(e.textContent)),limitations:['Software WebKit attached frame interval proxy, not native compositor timing.','Diagnostic paired experiment only; unchanged independent integrated gates remain authoritative.','Scheduler snapshots at block boundaries; surviving threads only, no process environment or command-line inspection, and no in-frame sampling.']};
  const path=info.outputPath('stage-clip-timing.json');await fs.writeFile(path,JSON.stringify(report,null,2));await info.attach('stage-clip-timing',{path,contentType:'application/json'});
  for(const v of Object.values(report.intervals)){expect(v.samples).toBe(128);expect(v.raw.every(x=>Number.isFinite(x)&&x>=0)).toBe(true);}
  expect(report.profile.failures).toBe(0);
  for(const g of geometryChecks){expect(g.stage).toBe(true);expect(g.backing).toBe(true);expect(g.center).toBe(true);}
  await page.keyboard.press('ArrowLeft');await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','1');
 });
}
