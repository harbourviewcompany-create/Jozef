const {test,expect}=require('@playwright/test');
const url='http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling';
async function fixtures(){
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {canonicalSurvival,survivalPosition}=await import('../.typed-build/packages/world-kernel/survival.js');
 const {site}=await import('../.typed-build/packages/world-kernel/founding.js');
 const {plot}=await import('../.typed-build/packages/world-kernel/settlement.js');
 const {Runtime}=await import('../.typed-build/packages/runtime/index.js');
 const start=createPhysicalWorld(17,2),at=(w,p)=>({...w,entities:{...w.entities,p1:{...w.entities.p1,position:p}}});
 const node=i=>canonicalSurvival(start.seed,'1,1,'+i);
 function act(w,actions,ticks=0){const r=new Runtime(w);r.start();for(const action of actions)r.dispatchPrepared({...action,id:'fixture'+r.revision,actor:'p1',revision:r.revision});while(ticks>0){const n=Math.min(ticks,5);r.advance(n*50);ticks-=n;}return r.snapshot();}
 return {start,at,node,act,site,plot,survivalPosition};
}
async function launch(page,w){
 await page.addInitScript(raw=>{const key='jozef-reborn-rolling-valley-v2';if(!localStorage.getItem(key))localStorage.setItem(key,raw);},JSON.stringify(w));
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
}
async function checkpoint(page){return page.evaluate(async()=>{const {openWorldDB,readCheckpoint}=await import('/packages/persistence/indexed.js');const db=await openWorldDB();try{return await readCheckpoint(db,'jozef-reborn-rolling-valley-v2');}finally{db.close();}});}
test('wild berries are collected through the local map and remain in inventory after reload',async({page})=>{
 const {start,at,node,survivalPosition}=await fixtures();const berry=node(0);
 await launch(page,at(start,survivalPosition(start,berry)));
 await page.locator('#hud-menu').click();await page.locator('#map-toggle').click();await page.getByRole('button',{name:/Track berries/}).click();
 await expect(page.locator('#bearing')).toHaveAttribute('data-target',berry.id);
 await expect(page.locator('#survival-action')).toHaveText('Pick berries +1');await page.locator('#survival-action').click();
 await expect.poll(async()=> (await checkpoint(page)).survival?.stock.p1.berriesPicked).toBe(1);
 await expect(page.locator('#bearing')).not.toHaveAttribute('data-target',berry.id);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Berries 1');
});
test('cottage kitchen cooks gathered food and feeds a domesticated goat using real barley',async({page})=>{
 const {start,at,node,act,site,plot,survivalPosition}=await fixtures();
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 for(const i of [0,1])w=act(at(w,survivalPosition(w,node(i))),[{type:'forage',node:node(i).id}]);
 w=act(at(w,plot(w.seed,'cottage')),[{type:'cook-food',recipe:'trail'}]);w=act(at(w,survivalPosition(w,node(2))),[{type:'tame-goat',node:node(2).id}]);
 // Produce barley by advancing the real canonical farm.
 w=act(w,[],160);
 // Pick a distinct pair of nearby cell resources for the second ration.
 const {canonicalSurvival}=await import('../.typed-build/packages/world-kernel/survival.js');
 for(const i of [0,1]){const n=canonicalSurvival(w.seed,'2,1,'+i);w=act(at(w,survivalPosition(w,n)),[{type:'forage',node:n.id}]);}
 await launch(page,at(w,plot(w.seed,'cottage')));
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Goats 1/3');
 await page.locator('#cook-trail').click();await expect.poll(async()=> (await checkpoint(page)).survival.stock.p1.meals).toBe(2);
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Rations 1');
 await page.locator('#feed-goat').click();await expect.poll(async()=> (await checkpoint(page)).survival.feeds).toBe(1);
 const saved=await checkpoint(page);expect(saved.settlement.grain).toBe(saved.settlement.harvests-saved.survival.feeds);
 await page.locator('#hud-menu').click();await expect(page.locator('#feed-goat')).toBeDisabled();await expect(page.locator('#survival-hint')).toContainText('Milk ready in');
});

test('portable food consumes one committed berry, nourishes the player and survives a real reload',async({page})=>{
 const {start,at,node,act,survivalPosition}=await fixtures();const berry=node(0);
 const w=act(at(start,survivalPosition(start,berry)),[{type:'forage',node:berry.id}]);
 await launch(page,at(w,start.entities.p1.position));
 await page.locator('#hud-menu').click();
 await expect(page.locator('#survival-stock')).toContainText('Berries 1');
 await expect(page.locator('#eat-berries')).toBeEnabled();await expect(page.locator('#eat-ration')).toBeDisabled();
 await page.locator('#eat-berries').click();
 await expect.poll(async()=> (await checkpoint(page)).survival?.nutrition?.p1.berriesEaten).toBe(1);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Berries 0');
 await expect(page.locator('#survival-nutrition')).toContainText('Nourished');
 await expect(page.locator('#eat-berries')).toBeDisabled();
 const saved=await checkpoint(page);expect(saved.survival.nutrition.p1.lastFood).toBe('berries');
 expect(saved.survival.nutrition.p2.fedUntil).toBeNull();
});
