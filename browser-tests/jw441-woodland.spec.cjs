const {test,expect}=require('@playwright/test');
const key='jozef-reborn-rolling-valley-v2',url='http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling';
async function saved(page){return page.evaluate(key=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get(key);g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(g.result?JSON.parse(g.result):null);t.oncomplete=()=>db.close();};
}),key);}
test('JW441 rolling forest: actual chop control, durable personal wood and reload',async({page},info)=>{
 test.setTimeout(60000);
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {treeCellRandom,treeSlots,canonicalTree,nearestHarvestTree}=await import('../.typed-build/packages/world-kernel/woodland.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 // Initialize a valid near-tree world fixture; the harvesting interaction
 // and all persistence after launch use the actual UI and journal.
 const w=createPhysicalWorld(17,2),tree=treeSlots(treeCellRandom(w.seed,1,1),1,1).find(t=>canonicalTree(w.seed,t.id));
 const x=Math.floor(tree.x),z=Math.floor(tree.z),y=generatedElevation(w.seed,x,z,2)+1;
 const fixture={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}};
 expect(nearestHarvestTree(fixture,'p1')).toBe(tree.id);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw:JSON.stringify(fixture)});
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 const chop=page.locator('#gather-wood'),inventory=page.locator('#inventory');await expect(chop).toBeEnabled();
 await expect(inventory).toContainText('Wood 0');
 await info.attach('JW441 before harvest',{body:await page.screenshot(),contentType:'image/png'});
 await (await chop.isVisible()?chop:page.locator('#hotbar-wood')).click();
 await expect(inventory).toContainText('Wood 1');
 await expect.poll(async()=>{const w=await saved(page);return w?.woodland?.harvested[tree.id];},{timeout:10000}).toBe('p1');
 await info.attach('JW441 after harvest',{body:await page.screenshot(),contentType:'image/png'});
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await expect(inventory).toContainText('Wood 1');
 expect((await saved(page)).woodland.wood).toEqual({p1:1,p2:0});
});

test('JW441-B regrowth restores harvestable tree after saved deadline without losing wood',async({page},info)=>{
 test.setTimeout(60000);
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {treeCellRandom,treeSlots,canonicalTree,nearestHarvestTree,REGROW_TICKS}=await import('../.typed-build/packages/world-kernel/woodland.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 const {Runtime}=await import('../.typed-build/packages/runtime/index.js');
 const w=createPhysicalWorld(17,2),tree=treeSlots(treeCellRandom(w.seed,1,1),1,1).find(t=>canonicalTree(w.seed,t.id));
 const x=Math.floor(tree.x),z=Math.floor(tree.z),y=generatedElevation(w.seed,x,z,2)+1;
 const fixture={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}};
 expect(nearestHarvestTree(fixture,'p1')).toBe(tree.id);
 const runtime=new Runtime(fixture);runtime.start();
 runtime.dispatch({id:'forest-fixture',type:'harvest-renewable',actor:'p1',tree:tree.id,revision:0});
 // Seed a valid checkpoint eight seconds before expiry, not a fabricated
 // timer or browser mutation. Actual browser simulation must reach deadline.
 for(let i=0;i<REGROW_TICKS-160;i++)runtime.advance(50);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw:runtime.save()});
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 const chop=page.locator('#gather-wood'),inventory=page.locator('#inventory');
 await expect(inventory).toContainText('Wood 1');
 await info.attach('JW441-B dormant forest',{body:await page.screenshot(),contentType:'image/png'});
 await expect.poll(async()=>{
  await require('./utility.cjs').utility(page,'save');
  const state=await saved(page);
  return state?.woodland?.harvested[tree.id]===undefined&&state?.woodland?.nextRegrowth===null&&state?.clock>=REGROW_TICKS;
 },{timeout:30000,intervals:[2000]}).toBe(true);
 await expect(chop).toBeEnabled();
 await info.attach('JW441-B regenerated forest',{body:await page.screenshot(),contentType:'image/png'});
 await (await chop.isVisible()?chop:page.locator('#hotbar-wood')).click();await expect(inventory).toContainText('Wood 2');
 await expect.poll(async()=>{const state=await saved(page);return state?.woodland?.harvested[tree.id];},{timeout:10000}).toBe('p1');
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await expect(inventory).toContainText('Wood 2');
});
