const {test,expect}=require('@playwright/test');
const {tier,frameBudget}=require('./performance-gate.cjs');
test('JW400 real joystick drives fixed-point solo world; release and reload retain position',async({page},info)=>{
 test.setTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const ordinary=info.project.name==='webkit-mobile';
 await page.goto('http://127.0.0.1:8080/'+(ordinary?'':'?frontier=1&locomotion=1'));
 if(ordinary){await expect(page.locator('#inventory')).toContainText('Earth 0');await page.locator('#explore').click();}
 const canvas=page.locator('#world'),surface=page.locator('#frontier');
 await expect(surface).toBeVisible();
 if(!ordinary)await page.locator('#frontier-view').click();
 await expect(surface).toHaveAttribute('data-submitted-projection',/^first:/);
 await expect(page.locator('#jump')).toBeVisible();
 const b=await page.locator('#joystick').boundingBox();
 const x=b.x+b.width/2,y=b.y+b.height/2;
 await page.mouse.move(x-b.width*.30,y);
 await page.evaluate(()=>{
  const samples=window.__jw400={active:true,frames:[],prior:undefined,positions:[]};
  function sample(now){if(!samples.active)return;
   if(samples.prior!==undefined)samples.frames.push(now-samples.prior);
   samples.prior=now;
   const p=document.querySelector('#world').dataset.locomotionPosition;if(p)samples.positions.push(JSON.parse(p));
   requestAnimationFrame(sample);}
  requestAnimationFrame(sample);
 });
 await page.mouse.down();
 try{
  for(let i=0;i<6;i++){await page.waitForTimeout(1000);await page.mouse.move(x+(i%2?-1:1)*b.width*.30,y);}
 }finally{await page.mouse.up();}
 const samples=await page.evaluate(()=>{window.__jw400.active=false;return window.__jw400;});
 const sorted=[...samples.frames].sort((a,b)=>a-b),q=p=>sorted[Math.ceil(sorted.length*p)-1];
 await info.attach('JW400 held pointer evidence',{body:JSON.stringify({...samples,qualityPixels:await surface.getAttribute('data-quality-pixels'),p95:q(.95),p99:q(.99)}),contentType:'application/json'});
 expect(samples.frames.length).toBeGreaterThanOrEqual(120);
 frameBudget(q(.95)<=(tier==='production'?33.4:40),'p95 frame time '+q(.95)+' ms');
 frameBudget(q(.99)<=(tier==='production'?50:83.3),'p99 frame time '+q(.99)+' ms');
 expect(new Set(samples.positions.map(p=>p.x+','+p.z)).size).toBeGreaterThanOrEqual(8);
 expect(samples.positions.some(p=>p.x%1024!==512||p.z%1024!==512)).toBe(true);
 await expect.poll(async()=>Number(await canvas.getAttribute('data-committed-revision')??0)).toBeGreaterThanOrEqual(8);
 await page.waitForTimeout(1000);
 const stopped=await canvas.getAttribute('data-locomotion-position');
 expect(stopped).not.toBeNull();
 await page.waitForTimeout(400);
 await expect(canvas).toHaveAttribute('data-locomotion-position',stopped);
 await page.locator('#save').click();
 await expect(canvas).toHaveAttribute('data-save-state','saved');
 await page.reload();
 if(ordinary){await expect(page.locator('#inventory')).toContainText('Earth 0');await page.locator('#explore').click();}
 await expect(surface).toBeVisible();
 await expect(canvas).toHaveAttribute('data-locomotion-position',stopped);
 await page.waitForTimeout(400);
 await expect(canvas).toHaveAttribute('data-locomotion-position',stopped);
 expect(errors).toEqual([]);
});
test('JW400 IndexedDB journal replays drive input and autonomous ticks exactly',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const result=await page.evaluate(async()=>{
  const {openWorldDB,openSession}=await import('/packages/persistence/indexed.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const db=await openWorldDB(),key='jw400-journal-certification';
  const session=await openSession(db,key,()=>new Runtime(createPhysicalWorld(17)).save());
  const runtime=new Runtime(session.world);runtime.start();
  const command={type:'drive',id:'drive_1',actor:'p1',revision:runtime.revision,x:724,z:724,jump:false};
  const first=runtime.dispatchPrepared(command);
  runtime.advance(250);
  const release={type:'drive',id:'drive_2',actor:'p1',revision:runtime.revision,x:0,z:0,jump:false};
  const second=runtime.dispatchPrepared(release);
  runtime.advance(250);
  const raw=runtime.save();
  await session.commitBatch([{raw:first.raw,input:command},{raw:second.raw,input:release},{raw,input:null}]);
  const restored=await openSession(db,key,()=>{throw Error('Unexpected reset');});
  const same=new Runtime(restored.world).save()===raw;
  db.close();return {same,position:restored.world.locomotion.p1.position};
 });
 expect(result.same).toBe(true);
 expect(result.position).toHaveProperty('x');
});
