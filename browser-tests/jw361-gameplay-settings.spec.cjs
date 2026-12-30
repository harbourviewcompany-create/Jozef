const {test,expect}=require('@playwright/test');
test('JW361 persistent independent look inversion and switchable detailed 3D',async({page},info)=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 const menu=page.locator('#hud-menu'),x=page.locator('#hud-invert-x'),y=page.locator('#hud-invert-y'),graphics=page.locator('#hud-graphics');
 await menu.click();
 await expect(x).toHaveAttribute('aria-pressed','false');await expect(y).toHaveAttribute('aria-pressed','false');
 await x.click();await expect(x).toHaveAttribute('aria-pressed','true');await expect(y).toHaveAttribute('aria-pressed','false');
 await page.reload();await expect(page.locator('#inventory')).toContainText('Earth 0');await menu.click();
 await expect(x).toHaveAttribute('aria-pressed','true');await y.click();await x.click();
 await expect(x).toHaveAttribute('aria-pressed','false');await expect(y).toHaveAttribute('aria-pressed','true');
 await graphics.click();await expect(graphics).toHaveAttribute('aria-pressed','true');
 await page.locator('#hud-first').click();
 await expect(page.locator('#frontier')).toBeVisible();await expect(page.locator('#frontier')).toHaveAttribute('data-rendered-revision','0');
 await page.screenshot({path:info.outputPath('detailed-forest.png')});
 await menu.click();await graphics.click();await expect(graphics).toHaveAttribute('aria-pressed','false');
 await page.locator('#hud-close').click();
 await expect(page.locator('#frontier')).toBeHidden();await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
});
test('JW361 durable movement does not repeatedly mutate the saved HUD',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');await expect(page.locator('#inventory')).toContainText('Earth 0');
 await page.locator('#explore').click();
 const canvas=page.locator('#world');
 await page.keyboard.press('ArrowLeft');await expect(canvas).toHaveAttribute('data-committed-revision','1');
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(canvas).toHaveAttribute('data-save-state','saved');
 await page.evaluate(()=>{window.__saveNotices=0;new MutationObserver(records=>window.__saveNotices+=records.length).observe(document.querySelector('#status'),{childList:true,attributes:true});});
 for(let i=0;i<4;i++){await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await expect(canvas).toHaveAttribute('data-committed-revision',String(i+2));}
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(canvas).toHaveAttribute('data-save-state','saved');
 expect(await page.evaluate(()=>window.__saveNotices)).toBe(0);
 await page.reload();await expect(page.locator('#inventory')).toContainText('Earth 0');
 const revision=await page.evaluate(async()=>{const {openWorldDB,readCheckpoint}=await import('/packages/persistence/indexed.js');const db=await openWorldDB();try{return (await readCheckpoint(db,'jozef-reborn-world-v2')).revision;}finally{db.close();}});
 expect(revision).toBe(5);
});

test('JW361 fresh batch and independently replayed interrupted stage reach identical durable state',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');await expect(page.locator('#inventory')).toContainText('Earth 0');
 const result=await page.evaluate(async()=>{
  const {openWorldDB,openSession}=await import('/packages/persistence/indexed.js');
  const {Runtime}=await import('/packages/runtime/index.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const db=await openWorldDB();
  try{
   const initial=new Runtime(createPhysicalWorld(17)).save();
   const key='jw361-proof-fresh',other='jw361-proof-recover';
   const fresh=await openSession(db,key,()=>initial),interrupted=await openSession(db,other,()=>initial);
   const runtime=new Runtime(fresh.world);runtime.start();
   const batch=[];
   for(let i=0;i<4;i++){
    const input={type:'move',id:'jw361-'+i,actor:'p1',revision:runtime.revision,dx:i%2?1:-1,dz:0};
    batch.push({input,raw:runtime.dispatchPrepared(input).raw});
   }
   const committed=[];let staged=false,cut=false;
   await fresh.commitBatch(batch,()=>{staged=true;},raw=>committed.push(raw));
   try{await interrupted.commitBatch(batch,()=>{throw Error('simulated interruption after durable staging');});}catch(e){cut=String(e).includes('simulated interruption');}
   const reopened=await openSession(db,other,()=>{throw Error('Unexpected reset');});
   return {staged,cut,ordered:committed.every((raw,i)=>raw===batch[i].raw),count:committed.length,recovered:reopened.recovered,equal:new Runtime(reopened.world).save()===runtime.save(),revision:reopened.world.revision};
  }finally{db.close();}
 });
 expect(result).toEqual({staged:true,cut:true,ordered:true,count:4,recovered:true,equal:true,revision:4});
});


test('JW361 persisted detailed graphics preference falls back on WebGL creation failure',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('jozef-detailed-graphics-v1','true');
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){
   if(type==='webgl2')throw Error('Synthetic unavailable GPU');
   return get.call(this,type,...args);
  };
 });
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.locator('#explore').click();
 await expect(page.locator('#frontier')).toBeHidden();
 await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
 await expect.poll(()=>page.evaluate(()=>localStorage.getItem('jozef-detailed-graphics-v1'))).toBe('false');
});

test('JW361 settings coexist with Founding Valley inventory and chapter journal',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 const pack=page.locator('#inventory'),menu=page.locator('#hud-menu'),title=page.locator('#hud-panel-title'),x=page.locator('#hud-invert-x');
 await expect(pack).toHaveText('Earth 0 · Stone 0');
 await menu.click();
 await expect(title).toHaveText('Valley journal');
 await expect(page.locator('#journal-progress')).toContainText('0/5');
 await x.click();await expect(x).toHaveAttribute('aria-pressed','true');
 await page.locator('#hud-close').click();
 await pack.click();
 await expect(title).toHaveText('Inventory');
 await expect(page.locator('#hud-mine')).toBeFocused();
 await expect(page.locator('#hud-earth')).toBeDisabled();
 await page.locator('#hud-mine').click();
 await expect(pack).toBeFocused();
 await menu.click();
 await expect(title).toHaveText('Valley journal');
 await expect(x).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#journal-progress')).toContainText('0/5');
 await page.locator('#hud-close').click();
 await expect(menu).toBeFocused();
});
