const {test,expect}=require('@playwright/test');
const fs=require('node:fs/promises');

// Counterfactuals of the real, running game: same world, simulation, renderer,
// viewport, frame cadence and backing size. Only presentation properties change.
// Diagnostic results never substitute for the unchanged gameplay acceptance gates.
for(const backend of ['gpu','canvas']){
 test('JW322 integrated '+backend+' presentation pressure isolation',async({page},info)=>{
  test.setTimeout(120000);await page.goto('http://127.0.0.1:8080/?profile=1'+(backend==='gpu'?'&frontier=1':'&frontier=0'));
  const visible=page.locator(backend==='gpu'?'#frontier':'#world');
  await expect(visible).toBeVisible();
  if(backend==='gpu')await expect(visible).toHaveAttribute('data-rendered-revision','0');
  else{await page.locator('#explore').click();await page.waitForFunction(()=>JSON.parse(document.querySelector('#profile').textContent).walking.count>0);}
  const report=await page.evaluate(async backend=>{
   const main=document.querySelector('main'),canvas=document.querySelector(backend==='gpu'?'#frontier':'#world'),world=document.querySelector('#world');
   const chrome=[...main.children].filter(e=>e!==canvas&&e.tagName!=='CANVAS');
   const original=chrome.map(e=>e.style.visibility),transform=canvas.style.transform,visibility=canvas.style.visibility;
   const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
   const intervals={normal:[],promoted:[],hudHidden:[],canvasHidden:[]};
   const dimensions=()=>[canvas.width,canvas.height,world.width,world.height,canvas.getBoundingClientRect().width,canvas.getBoundingClientRect().height];
   const initial=dimensions(),observed={};
   try{
    for(const kind of ['normal','promoted','hudHidden','canvasHidden','canvasHidden','hudHidden','promoted','normal']){
     canvas.style.transform=kind==='promoted'?'translateZ(0)':transform;
     canvas.style.visibility=kind==='canvasHidden'?'hidden':visibility;
     chrome.forEach((e,i)=>e.style.visibility=kind==='hudHidden'?'hidden':original[i]);
     await raf();await raf();let previous;
     for(let i=0;i<25;i++){const now=await raf();if(previous!==undefined)intervals[kind].push(now-previous);previous=now;}
     observed[kind]=dimensions();
    }
   }finally{canvas.style.transform=transform;canvas.style.visibility=visibility;chrome.forEach((e,i)=>e.style.visibility=original[i]);}
   const summary=a=>{const raw=a.slice(),sorted=a.slice().sort((a,b)=>a-b),q=x=>sorted[Math.ceil(sorted.length*x)-1];return {samples:a.length,p50:q(.5),p95:q(.95),p99:q(.99),peak:sorted.at(-1),raw};};
   return {backend,initial,observed,intervals:Object.fromEntries(Object.entries(intervals).map(([k,a])=>[k,summary(a)])),report:JSON.parse(document.querySelector('#profile').textContent),userAgent:navigator.userAgent,dpr:devicePixelRatio,visibility:document.visibilityState,limitations:['CSS suppression and promotion are diagnostic only; no samples omitted from acceptance tests','hidden canvas/HUD isolates presentation pressure, not compositor duration or fragment timing','integrated running gameplay with live simulation and HUD; sequential alternating arms','not physical iPhone']};
  },backend);
  const path=info.outputPath('integrated-presentation.json');await fs.writeFile(path,JSON.stringify(report,null,2));await info.attach('integrated-presentation',{path,contentType:'application/json'});
  for(const [kind,value] of Object.entries(report.intervals)){expect(value.samples).toBe(48);expect(report.observed[kind]).toEqual(report.initial);}
  expect(report.report.failures).toBe(0);await expect(visible).toBeVisible();
  await page.keyboard.press('ArrowLeft');await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','1');
 });
}
