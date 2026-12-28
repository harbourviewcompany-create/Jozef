const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');
const read=async()=>{try{const f=await fs.readFile('/proc/stat','utf8');return f.match(/^cpu\s+(.+)$/m)[1].trim().split(/\s+/).map(Number);}catch{return null;}};
test('JW338 scheduler control with blank, static attached and live gameplay intervals',async({page},info)=>{
 test.setTimeout(120000);
 const records=[];
 for(const kind of ['blank','live','static','static','live','blank']){
  if(kind==='blank'){
   await page.goto('about:blank');await page.setContent('<style>html,body{background:#203e46;margin:0;width:100%;height:100%;overflow:hidden}</style>');
  }else if(kind==='live'){
   await page.goto('http://127.0.0.1:8080/?profile=1&traceFrames=1');await page.locator('#explore').click();
   await expect(page.locator('#world')).toHaveAttribute('aria-busy','false');
  }else{
   await page.goto('http://127.0.0.1:8080/?profile=1&traceFrames=1');await page.locator('#explore').click();
   await expect(page.locator('#world')).toHaveAttribute('aria-busy','false');
   await page.locator('#hud-menu').click(); // existing pause: world and canvas remain attached
  }
  const before=await read();
  const evidence=await page.evaluate(async()=>{
   const samples=[];let last;
   for(let i=0;i<121;i++){const now=await new Promise(requestAnimationFrame);if(last!==undefined)samples.push(now-last);last=now;}
   const sorted=[...samples].sort((a,b)=>a-b),q=p=>sorted[Math.ceil(sorted.length*p)-1];
   return {samples,p95:q(.95),p99:q(.99),max:sorted.at(-1),dpr:devicePixelRatio,dimensions:[innerWidth,innerHeight],trace:window.jozefFrameTrace?.(),visibility:document.visibilityState};
  });
  const after=await read();
  const delta=before&&after?after.map((x,i)=>x-before[i]):null;
  records.push({kind,before,after,stealFraction:delta&&delta.slice(0,8).reduce((a,b)=>a+b,0)>0?delta[7]/delta.slice(0,8).reduce((a,b)=>a+b,0):null,...evidence});
  expect(evidence.samples).toHaveLength(120);expect(evidence.visibility).toBe('visible');
 }
 const path=info.outputPath('scheduler-control.json');await fs.writeFile(path,JSON.stringify({records,limitations:['Blank and paused are diagnostic controls only, not gameplay certification.','Aggregate host counter is not per-process timing; no inference about physical iPhone.']},null,2));await info.attach('scheduler-control',{path,contentType:'application/json'});
});
