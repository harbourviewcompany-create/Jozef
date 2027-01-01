const {test,expect}=require('@playwright/test');
const key='jozef-reborn-rolling-valley-v2',url='http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling';
async function saved(page){return page.evaluate(key=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get(key);g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(g.result?JSON.parse(g.result):null);t.oncomplete=()=>db.close();};
}),key);}
for(const field of [false,true])test('JW442 actual '+(field?'field':'journal')+' hatchet recipe equips the character, charges wood and stone, doubles chop and reloads', async({page},info)=>{
 test.setTimeout(60000);
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {canonicalTree,treeSlots,treeCellRandom,nearestHarvestTree,REGROW_TICKS}=await import('../.typed-build/packages/world-kernel/woodland.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 const {Runtime}=await import('../.typed-build/packages/runtime/index.js');
 const w=createPhysicalWorld(17,2),tree=treeSlots(treeCellRandom(w.seed,1,1),1,1).find(t=>canonicalTree(w.seed,t.id));
 const x=Math.floor(tree.x),z=Math.floor(tree.z),y=generatedElevation(w.seed,x,z,2)+1;
 const fixture={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}};
 expect(nearestHarvestTree(fixture,'p1')).toBe(tree.id);
 // Legitimate resource acquisition and settled regrowth establish the
 // fixture; the crafting and subsequent harvest must use the actual UI.
 const r=new Runtime(fixture);r.start();
 r.dispatch({type:'harvest-renewable',id:'fixture-wood',actor:'p1',tree:tree.id,revision:0});
 r.dispatch({type:'mine',id:'fixture-stone',actor:'p1',position:{x,y:y-4,z},revision:1});
 for(let i=0;i<REGROW_TICKS;i++)r.advance(50);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw:r.save()});
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 const stock=page.locator('#inventory'),recipe=page.locator('#journal-hatchet'),chop=page.locator('#gather-wood');
 await expect(stock).toContainText('Stone 1 · Wood 1');
 const craft=field?page.locator('#field-hatchet'):recipe;
 if(!field)await page.locator('#hud-menu').click();
 await expect(craft).toBeEnabled();
 await info.attach('JW442 hatchet recipe',{body:await page.screenshot(),contentType:'image/png'});
 await craft.click();await expect(stock).toContainText('Stone 0 · Wood 0');
 await expect(chop).toContainText('+2 wood');await expect(chop).toBeEnabled();
 await expect.poll(async()=>{const world=await saved(page);return world?.woodland?.hatchets?.p1;}).toBe(0);
 await info.attach('JW442 equipped Adventure character',{body:await page.screenshot(),contentType:'image/png'});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>{window.thirdChop=false;const f=document.querySelector('#frontier');new MutationObserver(records=>{if(f.dataset.chopPhase||records.some(r=>r.oldValue))window.thirdChop=true;}).observe(f,{attributes:true,attributeFilter:['data-chop-phase'],attributeOldValue:true});});
 const quick=page.locator('#hotbar-wood');await expect(quick).toHaveText('Chop +2');await expect(quick).toBeEnabled();await quick.click();await expect(stock).toContainText('Wood 2');
 await expect.poll(()=>page.evaluate(()=>window.thirdChop)).toBe(true);
 await expect(page.locator('#frontier')).not.toHaveAttribute('data-chop-phase',/./);
 await expect.poll(async()=>{const world=await saved(page);return world?.woodland?.hatchets?.p1;}).toBe(1);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');await expect(stock).toContainText('Wood 2');
 await page.locator('#hud-menu').click();await expect(recipe).toContainText('Stone hatchet equipped');await expect(recipe).toBeDisabled();
});

test('JW442-A first-person chopping presents a confirmed hatchet swing and retires the temporary tool',async({page})=>{
 test.setTimeout(60000);
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {canonicalTree,treeSlots,treeCellRandom,REGROW_TICKS}=await import('../.typed-build/packages/world-kernel/woodland.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 const {Runtime}=await import('../.typed-build/packages/runtime/index.js');
 const w=createPhysicalWorld(17,2),tree=treeSlots(treeCellRandom(w.seed,1,1),1,1).find(t=>canonicalTree(w.seed,t.id));
 const x=Math.floor(tree.x),z=Math.floor(tree.z),y=generatedElevation(w.seed,x,z,2)+1;
 const r=new Runtime({...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}});r.start();
 r.dispatch({type:'harvest-renewable',id:'fixture-wood',actor:'p1',tree:tree.id,revision:0});
 r.dispatch({type:'mine',id:'fixture-stone',actor:'p1',position:{x,y:y-4,z},revision:1});
 r.dispatch({type:'craft-hatchet',id:'fixture-hatchet',actor:'p1',revision:2});
 for(let i=0;i<REGROW_TICKS;i++)r.advance(50);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw:r.save()});
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#frontier-view').click();await page.locator('#frontier-view').click();
 const hand=page.locator('#held-tool');await expect(hand).toBeVisible();
 await page.evaluate(()=>{window.chopShown=false;const h=document.querySelector('#held-tool');
  new MutationObserver(records=>{if(h.dataset.chopTool==='hatchet'||records.some(r=>r.oldValue==='hatchet'))window.chopShown=true;}).observe(h,{attributes:true,attributeFilter:['data-chop-tool'],attributeOldValue:true});
 });
 const chop=page.locator('#gather-wood');await expect(chop).toBeEnabled();await expect(chop).toContainText('+2 wood');
 await (await chop.isVisible()?chop:page.locator('#hotbar-wood')).click();await expect(hand).toHaveAttribute('data-action-serial','1');
 await expect.poll(()=>page.evaluate(()=>window.chopShown)).toBe(true);
 await expect(page.locator('#inventory')).toContainText('Wood 2');
 await expect(hand).not.toHaveAttribute('data-chop-tool',/./);
 await expect.poll(async()=>{const world=await saved(page);return world?.woodland?.hatchets?.p1;}).toBe(1);
});
