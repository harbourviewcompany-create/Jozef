const {test,expect}=require('@playwright/test');
const {tier,frameBudget}=require('./performance-gate.cjs');
test('JW384 ordinary touch preview enters hardware first-person and commits steering without losing view',async({page},info)=>{
 test.skip(info.project.name!=='webkit-mobile','touch-default contract');
 test.setTimeout(60000);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 const device=await page.evaluate(()=>({ua:navigator.userAgent,touchPoints:navigator.maxTouchPoints,coarse:matchMedia('(pointer: coarse)').matches}));
 await info.attach('JW384 device capability evidence',{body:JSON.stringify(device),contentType:'application/json'});
 expect(device.ua).toMatch(/\biPhone\b/i);
 await page.locator('#explore').click();
 const surface=page.locator('#frontier'),world=page.locator('#world');
 await expect(surface).toBeVisible();
 await expect(surface).toHaveAttribute('data-submitted-projection',/^first:/);
 await expect(world).toHaveAttribute('data-renderer','webgl2');
 await expect(page.locator('#held-tool')).toBeVisible();
 const b=await page.locator('#joystick').boundingBox();
 await page.mouse.move(b.x+b.width/2-b.width*.31,b.y+b.height/2);
 await page.evaluate(()=>{
  const state=window.__jw384Frames={active:true,frames:[],prior:undefined};
  function sample(now){if(!state.active)return;if(state.prior!==undefined)state.frames.push(now-state.prior);state.prior=now;requestAnimationFrame(sample);}
  requestAnimationFrame(sample);
 });
 await page.mouse.down();
 try{
  // Keep the same real pointer held, alternating direction near the spawn
  // over multiple committed intervals. Preserve all inter-frame observations.
  for(let i=0;i<6;i++){
   await page.waitForTimeout(1000);
   await page.mouse.move(b.x+b.width/2+(i%2?-1:1)*b.width*.31,b.y+b.height/2);
  }
 }finally{await page.mouse.up();}
 const frames=await page.evaluate(()=>{window.__jw384Frames.active=false;return window.__jw384Frames.frames;});
 const sorted=[...frames].sort((a,b)=>a-b),percentile=p=>sorted[Math.ceil(sorted.length*p)-1];
 const evidence={qualityPixels:await surface.getAttribute('data-quality-pixels'),frames,p95:percentile(.95),p99:percentile(.99),metric:'continuous held-pointer animation frame intervals, not native scanout'};
 await info.attach('JW384 held movement frame evidence',{body:JSON.stringify(evidence),contentType:'application/json'});
 expect(frames.length).toBeGreaterThanOrEqual(120);
 frameBudget(evidence.p95<=(tier==='production'?33.4:40),'p95 frame time '+evidence.p95+' ms');
 frameBudget(evidence.p99<=(tier==='production'?50:83.3),'p99 frame time '+evidence.p99+' ms');
 await expect.poll(async()=>Number(await world.getAttribute('data-committed-revision')??0)).toBeGreaterThanOrEqual(8);
 await expect.poll(async()=>Number(await surface.getAttribute('data-rendered-revision'))).toBeGreaterThanOrEqual(3);
 await expect(world).toHaveAttribute('data-renderer','webgl2');
 await expect(surface).toHaveAttribute('data-submitted-projection',/^first:/);
 const quality=await surface.evaluate(canvas=>({pixels:Number(canvas.dataset.qualityPixels),size:Math.max(canvas.width,canvas.height)}));
 expect([1080,900,720,640,560]).toContain(quality.pixels);expect(quality.size).toBeLessThanOrEqual(quality.pixels);
 expect(await page.locator('#joystick').evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
 expect(errors).toEqual([]);
});
