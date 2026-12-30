const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
for(const backend of ['frontier','canvas-first']){
 test('JW324 exact integrated '+backend+' interval attribution',async({page},info)=>{
  test.setTimeout(60000);
  await page.goto('http://127.0.0.1:8080/?profile=1&traceFrames=1'+(backend==='frontier'?'&frontier=1':'&frontier=0'));
  if(backend==='frontier')await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
  else await page.locator('#explore').click();
  await expect.poll(()=>page.evaluate(()=>window.jozefFrameTrace().count),{timeout:40000}).toBeGreaterThanOrEqual(120);
  const report=await page.evaluate(()=>{
   const trace=window.jozefFrameTrace(),profile=JSON.parse(document.querySelector('#profile').textContent);
   const summarize=a=>{const v=a.map(s=>s.intervalMs).sort((a,b)=>a-b);return {samples:v.length,p95:v[Math.ceil(v.length*.95)-1]??null,p99:v[Math.ceil(v.length*.99)-1]??null};};
   const slow=trace.samples.filter(s=>s.intervalMs>33.4);
   return {trace,profile,summary:summarize(trace.samples),cold:summarize(trace.samples.filter(s=>s.geometryRebuilds>0)),idle:summarize(trace.samples.filter(s=>s.backend==='none')),draws:summarize(trace.samples.filter(s=>s.backend!=='none')),slow,environment:{userAgent:navigator.userAgent,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight]}};
  });
  const path=info.outputPath('frame-attribution.json');await fs.writeFile(path,JSON.stringify(report,null,2));await info.attach('frame-attribution',{path,contentType:'application/json'});
  expect(report.trace.windowCount).toBeGreaterThanOrEqual(120);expect(report.trace.windowCount).toBeLessThanOrEqual(512);
  expect(report.trace.samples.some(s=>s.backend===backend&&s.geometryRebuilds>0)).toBe(true);
  expect(report.trace.samples.every(s=>s.intervalMs>=0&&s.callbackMs!==null&&s.callbackMs>=0)).toBe(true);
  expect(report.profile.failures).toBe(0);
  await page.keyboard.press('ArrowLeft');await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','1');
 });
}
