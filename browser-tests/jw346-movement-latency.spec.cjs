const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const COUNT=120;
for(const gpu of [false,true])test('JW346 trusted joystick to directed renderer submission ('+(gpu?'GPU':'Canvas')+')',async({page},info)=>{
 test.setTimeout(180000);
 await page.setViewportSize({width:390,height:844});
 const rows=[],errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 let report,observed;
 try{
  await page.goto('http://127.0.0.1:8080/?profile=1'+(gpu?'&frontier=1':'&frontier=0'));
  await expect(page.locator('#inventory')).toContainText('Earth 0');
  if(gpu){
   await expect(page.locator('#frontier')).toBeVisible();
   await page.locator('#frontier-view').click();
   await expect(page.locator('#frontier')).toHaveAttribute('data-submitted-projection',/^first:/);
  }else{
   await page.locator('#hud-menu').click();await page.locator('#hud-first').click();
  }
  await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
  await page.locator('#joystick').evaluate(pad=>{
   const world=document.querySelector('#world'),s=window.__jw346={rows:[],pending:null,overlaps:0,unmatched:[],presses:0};
   pad.addEventListener('pointerdown',event=>{
    if(s.pending)s.overlaps++;
    const b=pad.getBoundingClientRect();
    s.presses++;
    s.pending={at:performance.now(),trusted:event.isTrusted,x:event.clientX-b.left-b.width/2,y:event.clientY-b.top-b.height/2,before:Number(world.dataset.committedRevision??0)};
   },{capture:true});
   new MutationObserver(()=>{
    const rev=Number(world.dataset.movementSubmittedRevision);if(!Number.isSafeInteger(rev)||rev<1)return;
    const p=s.pending;
    if(!p||rev<=p.before){s.unmatched.push(rev);return;}
    s.rows.push({...p,revision:rev,ms:performance.now()-p.at});s.pending=null;
   }).observe(world,{attributes:true,attributeFilter:['data-movement-submitted-revision']});
  });
  const b=await page.locator('#joystick').boundingBox();
  // Alternating lateral input keeps the canonical actor in the starting area.
  // Use trusted browser-delivered events; do not dispatch synthetic events or
  // simulate native touch/scanout. Each genuine press receives its own sample.
  for(let i=0;i<COUNT;i++){
   const direction=i%2?1:-1;
   await page.mouse.move(b.x+b.width/2+direction*b.width*.31,b.y+b.height/2);
   await page.mouse.down();
   await page.mouse.up();
   await expect.poll(()=>page.evaluate(()=>window.__jw346.rows.length),{timeout:5000,intervals:[20,50,100,200]}).toBeGreaterThanOrEqual(i+1);
   await page.waitForTimeout(210);
  }
  observed=await page.evaluate(()=>window.__jw346);
  rows.push(...observed.rows);
  const timings=rows.map(r=>r.ms).sort((a,b)=>a-b),p95=timings[Math.ceil(timings.length*.95)-1];
  expect(observed.presses).toBe(COUNT);expect(observed.overlaps).toBe(0);
  expect(rows).toHaveLength(COUNT);
  expect(rows.every((r,i)=>r.trusted&&Number.isFinite(r.ms)&&r.ms>=0&&Math.sign(r.x)===(i%2?1:-1)&&Math.abs(r.y/r.x)<.12&&r.revision>r.before)).toBe(true);
  expect(new Set(rows.map(r=>r.revision)).size).toBe(COUNT);
  await expect.poll(async()=>JSON.parse(await page.locator('#profile').textContent()).movementSubmission.submitted,{timeout:10000}).toBeGreaterThanOrEqual(COUNT);
  report=JSON.parse(await page.locator('#profile').textContent());
  const m=report.movementSubmission;
  expect(m.accepted).toBe(m.submitted);expect(m.pending).toBe(0);
  expect(m.samples).toBeGreaterThanOrEqual(COUNT);
  const attribution=m.attribution;
  expect(attribution.samples).toBe(m.samples);
  expect(attribution.firstFrameDirected).toBeGreaterThanOrEqual(0);
  expect(attribution.firstFrameDirected).toBeLessThanOrEqual(m.samples);
  for(const t of [attribution.commitToFirstP95,attribution.firstToDirectedP95,attribution.commitToDirectedP95])expect(Number.isFinite(t)&&t>=0).toBe(true);
  require('./performance-gate.cjs').frameBudget(m.budget.status==='pass','movement latency budget '+JSON.stringify(m.budget));
  expect(p95).toBeLessThanOrEqual(100);
  expect(errors).toEqual([]);
 }finally{
  // Preserve unfiltered samples and accounting even on an early failure.
  try{observed=await page.evaluate(()=>window.__jw346);}catch{}
  try{report=JSON.parse(await page.locator('#profile').textContent({timeout:1000}));}catch{}
  const all=observed?.rows??rows,ordered=all.map(r=>r.ms).sort((a,b)=>a-b);
  const evidence={backend:gpu?'GPU':'Canvas',project:info.project.name,metric:'trusted pointerdown delivery to observed directed renderer submission; not physical scanout',count:all.length,p95:ordered[Math.ceil(ordered.length*.95)-1]??null,p99:ordered[Math.ceil(ordered.length*.99)-1]??null,observed,report,errors};
  const path=info.outputPath('jw346-movement-latency.json');
  await fs.writeFile(path,JSON.stringify(evidence,null,2));await info.attach('movement submission latency',{path,contentType:'application/json'});
 }
});
