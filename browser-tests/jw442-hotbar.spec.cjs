const {test,expect}=require('@playwright/test');
const url='http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling';
const key='jozef-reborn-rolling-valley-v2';
async function saved(page){return page.evaluate(key=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get(key);g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(g.result?JSON.parse(g.result):null);t.oncomplete=()=>db.close();};
}),key);}
test('JW442-B direct inventory hotbar selects terrain tools, spends one harvested block and retains canonical inventory after reload',async({page},info)=>{
 test.setTimeout(60000);
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 const mine=page.locator('#hotbar-mine'),earth=page.locator('#hotbar-earth'),stone=page.locator('#hotbar-stone'),aim=page.locator('#aim-action'),canvas=page.locator('#world');
 await expect(mine).toHaveAttribute('aria-pressed','true');await expect(earth).toBeDisabled();await expect(stone).toBeDisabled();
 await expect(page.locator('#mode')).toBeHidden();
 const before=await saved(page),box=await canvas.boundingBox();
 async function select(){
  for(const y of [.57,.62,.52,.67,.47,.42,.72])for(const x of [.42,.58,.33,.66,.5,.25,.75]){
   const p={x:box.x+box.width*x,y:box.y+box.height*y};
   if(!await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id==='world',p))continue;
   await page.mouse.click(p.x,p.y);if(await aim.isEnabled())return;
  }
  throw Error('No reachable rendered ground face');
 }
 await select();const material=(await aim.textContent()).includes('earth')?'dirt':'stone';
 await expect(aim).toHaveText(/^Mine (earth|stone)$/);await aim.click();
 const chosen=material==='dirt'?earth:stone,other=material==='dirt'?stone:earth;
 await expect(chosen).toHaveText(material==='dirt'?'Earth 1':'Stone 1');await expect(chosen).toBeEnabled();await expect(other).toBeDisabled();
 await expect.poll(async()=> (await saved(page))?.players.p1[material]).toBe(1);
 await chosen.click();await expect(chosen).toHaveAttribute('aria-pressed','true');await expect(mine).toHaveAttribute('aria-pressed','false');await expect(aim).toBeDisabled();
 expect((await saved(page)).revision).toBe(before.revision+1);
 await select();await expect(aim).toHaveText(material==='dirt'?'Place earth':'Place stone');
 await aim.click();await expect(chosen).toBeDisabled();await expect(chosen).toHaveText(material==='dirt'?'Earth 0':'Stone 0');await expect(chosen).toHaveAttribute('aria-pressed','true');
 await expect.poll(async()=> (await saved(page))?.players.p1[material]).toBe(0);
 await mine.click();await expect(mine).toHaveAttribute('aria-pressed','true');
 await info.attach('Rolling Valley direct hotbar',{body:await page.screenshot(),contentType:'image/png'});
 await page.reload();await expect(mine).toHaveAttribute('aria-pressed','true');await expect(chosen).toBeDisabled();
});
test('JW442-B hotbar touch bounds and legacy isolation across phone sizes',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 for(const size of [{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
  await page.setViewportSize(size);await expect(page.locator('#hotbar')).toBeVisible();
  const pad=await page.locator('#joystick').boundingBox();
  for(const selector of ['#hotbar-mine','#hotbar-earth','#hotbar-stone','#hotbar-wood']){
   const b=await page.locator(selector).boundingBox();expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);
   expect(b.x).toBeGreaterThanOrEqual(0);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(size.width+1);expect(b.y+b.height).toBeLessThanOrEqual(size.height+1);
   expect(b.x>=pad.x+pad.width||b.y+b.height<=pad.y||b.y>=pad.y+pad.height).toBe(true);
  }
 }
 await page.goto('http://127.0.0.1:8080/?play=valley');
 await expect(page.locator('#hotbar')).toBeHidden();await expect(page.locator('#hotbar-wood')).toBeHidden();await expect(page.locator('#mode')).toBeVisible();
});
