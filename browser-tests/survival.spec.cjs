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

test('ripe barley can be harvested in the world and used to feed a goat without opening the journal',async({page})=>{
 const {start,at,node,act,site,plot,survivalPosition}=await fixtures();
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 for(const i of [0,1])w=act(at(w,survivalPosition(w,node(i))),[{type:'forage',node:node(i).id}]);
 w=act(at(w,plot(w.seed,'cottage')),[{type:'cook-food',recipe:'trail'}]);
 w=act(at(w,survivalPosition(w,node(2))),[{type:'tame-goat',node:node(2).id}],120);
 // The authored path between field and cottage is within reach of both.
 const home=plot(w.seed,'cottage');await launch(page,at(w,{...home,x:home.x-1}));
 const action=page.locator('#survival-action');
 // A complete auto-grow cycle is eight seconds; if launch took long enough
 // for the first ripe window to finish, wait for the next real one.
 await expect(action).toContainText('Harvest ripe barley',{timeout:12000});
 await expect(action).toBeEnabled();await action.click();
 const manual=()=>checkpoint(page).then(s=>Object.values(s.receipts).some(v=>JSON.parse(v)[1]==='harvest-barley'));
 await expect.poll(manual).toBe(true);
 await expect(action).toHaveText('Feed goat · 1 barley');await expect(action).toBeEnabled();await action.click();
 await expect.poll(async()=>(await checkpoint(page)).survival.feeds).toBe(1);
 const saved=await checkpoint(page);expect(saved.settlement.harvests).toBe(saved.settlement.grain+saved.survival.feeds);
 expect(saved.survival.herd[node(2).id].ready).toBeGreaterThan(saved.clock);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await expect.poll(manual).toBe(true);expect((await checkpoint(page)).survival.feeds).toBe(1);
});

test('raise a goat kid in the cottage journal and reload the canonical nursery reservation',async({page})=>{
 const {start,at,act,site,plot,survivalPosition}=await fixtures();
 const {canonicalSurvival}=await import('../.typed-build/packages/world-kernel/survival.js');
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 for(const cell of [1,2]){
  for(const i of [0,1]){const n=canonicalSurvival(w.seed,`${cell},1,${i}`);w=act(at(w,survivalPosition(w,n)),[{type:'forage',node:n.id}]);}
  w=act(at(w,plot(w.seed,'cottage')),[{type:'cook-food',recipe:'trail'}]);
  const goat=canonicalSurvival(w.seed,`${cell},1,2`);w=act(at(w,survivalPosition(w,goat)),[{type:'tame-goat',node:goat.id}]);
 }
 w=act(at(w,plot(w.seed,'cottage')),[],320);await launch(page,w);
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Goats 2/3');
 await expect(page.locator('#breed-goats')).toBeEnabled();await page.locator('#breed-goats').click();
 await expect.poll(async()=>(await checkpoint(page)).survival?.breeding?.stage).toBe('expecting');
 const saved=await checkpoint(page);expect(saved.settlement.harvests).toBe(saved.settlement.grain+saved.survival.feeds+2);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#breed-goats')).toBeDisabled();
 await expect(page.locator('#survival-herd')).toContainText('Nursery · kid arrives');
 await expect(page.locator('#feed-goat')).toBeDisabled();
 expect((await checkpoint(page)).survival.breeding.parentA).toBe(saved.survival.breeding.parentA);
});

test('mushrooms are tracked and harvested from the world and preserved on reload',async({page})=>{
 const {start,at,node,survivalPosition}=await fixtures(),m=node(3);
 await launch(page,at(start,survivalPosition(start,m)));
 await page.locator('#hud-menu').click();await page.locator('#map-toggle').click();await page.getByRole('button',{name:/Track mushrooms/}).click();
 await expect(page.locator('#bearing')).toHaveAttribute('data-target',m.id);
 await expect(page.locator('#survival-action')).toHaveText('Pick mushrooms +1');await page.locator('#survival-action').click();
 await expect.poll(async()=>(await checkpoint(page)).survival?.pantry?.p1.mushroomsPicked).toBe(1);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Mushrooms 1');
});
test('cook mushroom stew at the cottage with harvested barley and retain the ration after reload',async({page})=>{
 const {start,at,node,act,site,plot,survivalPosition}=await fixtures();
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}],160);
 w=act(at(w,survivalPosition(w,node(3))),[{type:'forage',node:node(3).id}]);
 await launch(page,at(w,plot(w.seed,'cottage')));await page.locator('#hud-menu').click();
 await expect(page.locator('#cook-stew')).toBeEnabled();await page.locator('#cook-stew').click();
 await expect.poll(async()=>(await checkpoint(page)).survival?.pantry?.p1.stews).toBe(1);
 const saved=await checkpoint(page);expect(saved.settlement.harvests).toBe(saved.settlement.grain+1);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Mushrooms 0');await expect(page.locator('#survival-stock')).toContainText('Rations 1');
 await expect(page.locator('#cook-stew')).toBeDisabled();await expect(page.locator('#eat-ration')).toBeEnabled();
});

test('plant a root garden through the field action and harvest a ripe crop across reload',async({page})=>{
 test.setTimeout(75000);
 const {start,at,node,act,site,survivalPosition}=await fixtures();
 const {rootGardenPosition,gardenTicks}=await import('../.typed-build/packages/world-kernel/survival.js');
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 w=act(at(w,survivalPosition(w,node(1))),[{type:'forage',node:node(1).id}]);
 await launch(page,at(w,rootGardenPosition(w,'p1')));
 await expect(page.locator('#survival-action')).toHaveText('Plant garden · 1 root');
 await page.locator('#survival-action').click();
 await expect.poll(async()=>typeof (await checkpoint(page)).survival?.gardens?.p1.plantedAt).toBe('number');
 const planted=await checkpoint(page);expect(planted.survival.gardens.p1.plantedAt).toEqual(expect.any(Number));
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Roots 0');
 await expect(page.locator('#survival-garden')).toContainText('Garden growing');await expect(page.locator('#root-garden')).toBeDisabled();
 // Resume active simulation; no acceleration, wall-clock bonus or fixture overwrite.
 await page.locator('#hud-close').click();
 await expect(page.locator('#survival-action')).toHaveText('Harvest garden · +3 roots',{timeout:(gardenTicks/20+15)*1000});
 await page.locator('#survival-action').click();
 await expect.poll(async()=>(await checkpoint(page)).survival.gardens.p1.harvests).toBe(1);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Roots 3');
 expect((await checkpoint(page)).survival.gardens.p1.plantedAt).toBeNull();
});

test('track and tame a wild chicken in the field, then reload its personal ownership',async({page})=>{
 const {start,at,node,act,site,survivalPosition}=await fixtures(),bird=node(4);
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 w=act(at(w,survivalPosition(w,node(1))),[{type:'forage',node:node(1).id}]);
 await launch(page,at(w,survivalPosition(w,bird)));
 await page.locator('#hud-menu').click();await page.locator('#map-toggle').click();await page.getByRole('button',{name:/Track chicken/}).click();
 await expect(page.locator('#bearing')).toHaveAttribute('data-target',bird.id);
 await expect(page.locator('#survival-action')).toHaveText('Tame chicken · 1 root');await page.locator('#survival-action').click();
 await expect.poll(async()=>(await checkpoint(page)).survival?.poultry?.p1?.id).toBe(bird.id);
 await expect(page.locator('#bearing')).not.toHaveAttribute('data-target',bird.id);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#survival-stock')).toContainText('Chicken 1/1');await expect(page.locator('#survival-stock')).toContainText('Roots 0');
 expect((await checkpoint(page)).survival.poultry.p2).toBeNull();
});
test('feed a chicken real barley, grow an egg during active play and cook a ration after reload',async({page})=>{
 test.setTimeout(60000);
 const {start,at,node,act,site,plot,survivalPosition}=await fixtures(),bird=node(4);
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}],160);
 for(const i of [0,1])w=act(at(w,survivalPosition(w,node(i))),[{type:'forage',node:node(i).id}]);
 w=act(at(w,survivalPosition(w,bird)),[{type:'tame-chicken',node:bird.id}]);
 await launch(page,at(w,plot(w.seed,'cottage')));await page.locator('#hud-menu').click();
 await expect(page.locator('#feed-chicken')).toBeEnabled();await page.locator('#feed-chicken').click();
 await expect.poll(async()=>(await checkpoint(page)).survival.poultry.p1.feeds).toBe(1);
 const saved=await checkpoint(page);expect(saved.settlement.harvests).toBe(saved.settlement.grain+1);expect(saved.survival.poultry.p1.ready).toBeGreaterThan(saved.clock);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();await expect(page.locator('#cook-egg')).toBeDisabled();await expect(page.locator('#survival-poultry')).toContainText('Egg ready in');
 await page.locator('#hud-close').click();
 // Simulation uses real active time; opening the journal pauses progression.
 await expect(page.locator('#survival-action')).toHaveText('Feed chicken · 1 barley',{timeout:25000});
 await page.locator('#hud-menu').click();await expect(page.locator('#cook-egg')).toBeEnabled();await page.locator('#cook-egg').click();
 await expect.poll(async()=>(await checkpoint(page)).survival.poultry.p1.eggMeals).toBe(1);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');await page.locator('#hud-menu').click();
 await expect(page.locator('#survival-stock')).toContainText('Eggs 0');await expect(page.locator('#survival-stock')).toContainText('Rations 1');
});

test('feed a grazing goat in the pasture outside the kitchen and preserve production on reload',async({page})=>{
 const {start,at,node,act,site,plot,survivalPosition}=await fixtures();
 const {pastureRoute}=await import('../.typed-build/packages/world-kernel/pasture.js');
 const {atKitchen,atDomesticAnimal}=await import('../.typed-build/packages/world-kernel/survival.js');
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 for(const i of [0,1])w=act(at(w,survivalPosition(w,node(i))),[{type:'forage',node:node(i).id}]);
 w=act(at(w,plot(w.seed,'cottage')),[{type:'cook-food',recipe:'trail'}]);w=act(at(w,survivalPosition(w,node(2))),[{type:'tame-goat',node:node(2).id}],160);
 const route=pastureRoute(w,-1);expect(route.end.z).toBeGreaterThan(route.start.z);
 w=at(w,route.end);expect(atKitchen(w,'p1')).toBe(false);expect(atDomesticAnimal(w,'p1',node(2).id)).toBe(true);
 await launch(page,w);
 await expect(page.locator('#survival-action')).toHaveText('Feed goat · 1 barley');
 await page.locator('#survival-action').click();
 await expect.poll(async()=>(await checkpoint(page)).survival?.feeds).toBe(1);
 const saved=await checkpoint(page);
 expect(saved.settlement.harvests).toBe(saved.settlement.grain+saved.survival.feeds);
 expect(saved.survival.herd[node(2).id].ready).toBeGreaterThan(saved.clock);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 const reloaded=await checkpoint(page);expect(reloaded.survival.feeds).toBe(1);expect(reloaded.survival.herd[node(2).id].ready).toBe(saved.survival.herd[node(2).id].ready);
 await expect(page.locator('#survival-action')).not.toHaveText('Feed goat · 1 barley');
});

test('track the farm chicken separately from wild animals and feed the selected animal without feeding the goat',async({page})=>{
 const {start,at,node,act,site,plot,survivalPosition}=await fixtures();
 const {canonicalSurvival}=await import('../.typed-build/packages/world-kernel/survival.js');
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 for(const i of [0,1])w=act(at(w,survivalPosition(w,node(i))),[{type:'forage',node:node(i).id}]);
 w=act(at(w,plot(w.seed,'cottage')),[{type:'cook-food',recipe:'trail'}]);
 w=act(at(w,survivalPosition(w,node(2))),[{type:'tame-goat',node:node(2).id}]);
 const root=canonicalSurvival(w.seed,'2,1,1');
 w=act(at(w,survivalPosition(w,root)),[{type:'forage',node:root.id}]);
 w=act(at(w,survivalPosition(w,node(4))),[{type:'tame-chicken',node:node(4).id}],160);
 await launch(page,at(w,plot(w.seed,'cottage')));
 await expect(page.locator('#survival-action')).toHaveText('Feed goat · 1 barley');
 await page.locator('#hud-menu').click();await page.locator('#map-toggle').click();
 await expect(page.getByRole('button',{name:/Track herd goat/})).toBeVisible();
 await page.getByRole('button',{name:/Track farm chicken/}).click();
 await expect(page.locator('#bearing')).toHaveAttribute('data-target','domestic:'+node(4).id);
 await expect(page.locator('#survival-action')).toHaveText('Feed chicken · 1 barley');
 await page.locator('#survival-action').click();
 await expect.poll(async()=>(await checkpoint(page)).survival?.poultry?.p1?.feeds).toBe(1);
 const saved=await checkpoint(page);expect(saved.survival.feeds).toBe(0);expect(saved.survival.herd[node(2).id].ready).toBeNull();
 expect(saved.settlement.harvests).toBe(saved.settlement.grain+1);
 await expect(page.locator('#survival-action')).not.toHaveText('Feed goat · 1 barley');
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 expect((await checkpoint(page)).survival.poultry.p1.feeds).toBe(1);
});

test('blocked chicken pasture relocates the tracked bird and preserves egg production from reserve ground',async({page})=>{
 const {start,at,node,act,site,plot,survivalPosition}=await fixtures(),bird=node(4);
 const {pastureRoute}=await import('../.typed-build/packages/world-kernel/pasture.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 const {writeEdit}=await import('../.typed-build/packages/world-kernel/spatial.js');
 const {atKitchen,atDomesticAnimal}=await import('../.typed-build/packages/world-kernel/survival.js');
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}],160);
 w=act(at(w,survivalPosition(w,node(1))),[{type:'forage',node:node(1).id}]);
 w=act(at(w,survivalPosition(w,bird)),[{type:'tame-chicken',node:bird.id}]);
 const old=pastureRoute(w,-2);let chunks=w.chunks;
 for(let z=3;z<=5;z++)chunks=writeEdit(chunks,{x:old.start.x,y:generatedElevation(w.seed,old.start.x,z,2)+1,z},'stone');
 w={...w,chunks};
 const reserve=pastureRoute(w,-2);expect(reserve.start.z).toBeGreaterThan(5);
 w=at(w,reserve.end);expect(atKitchen(w,'p1')).toBe(false);expect(atDomesticAnimal(w,'p1',bird.id)).toBe(true);
 await launch(page,w);
 await page.locator('#hud-menu').click();await page.locator('#map-toggle').click();
 await page.getByRole('button',{name:/Track farm chicken/}).click();
 await expect(page.locator('#bearing')).toHaveAttribute('data-target','domestic:'+bird.id);
 await expect(page.locator('#survival-action')).toHaveText('Feed chicken · 1 barley');
 await page.locator('#survival-action').click();
 await expect.poll(async()=>(await checkpoint(page)).survival?.poultry?.p1?.feeds).toBe(1);
 const saved=await checkpoint(page);expect(saved.settlement.harvests).toBe(saved.settlement.grain+1);
 expect(saved.survival.poultry.p1.ready).toBeGreaterThan(saved.clock);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 expect((await checkpoint(page)).survival.poultry.p1.ready).toBe(saved.survival.poultry.p1.ready);
});

test('assign Rowan herd care, then observe an autonomous farm delivery and durable milk deadline',async({page})=>{
 const {start,at,node,act,site,plot,survivalPosition}=await fixtures();
 let w=act(at({...start,players:{...start.players,p1:{dirt:5,stone:3}}},site(start.seed)),[{type:'found'},{type:'light'},{type:'settle',plan:'cottage'},{type:'settle',plan:'field'}]);
 for(const i of [0,1])w=act(at(w,survivalPosition(w,node(i))),[{type:'forage',node:node(i).id}]);
 w=act(at(w,plot(w.seed,'cottage')),[{type:'cook-food',recipe:'trail'}]);w=act(at(w,survivalPosition(w,node(2))),[{type:'tame-goat',node:node(2).id}],3*160);
 await launch(page,at(w,plot(w.seed,'cottage')));
 await page.locator('#hud-menu').click();
 await expect(page.locator('#resident-care')).toHaveText('Assign Rowan herd care');
 await page.locator('#resident-care').click();
 await expect.poll(async()=>(await checkpoint(page)).settlement?.herdCare?.enabled).toBe(true);
 await expect.poll(async()=>(await checkpoint(page)).settlement?.herdCare?.fed,{timeout:16000}).toBe(1);
 const saved=await checkpoint(page);
 expect(saved.settlement.grain).toBeGreaterThanOrEqual(3);expect(saved.settlement.harvests).toBe(saved.settlement.grain+1);expect(saved.survival.feeds).toBe(1);
 expect(saved.survival.herd[node(2).id].ready).toBeGreaterThan(saved.clock);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();
 await expect(page.locator('#resident-care-status')).toContainText('1 feed');
 await expect(page.locator('#resident-care')).toHaveText('Pause Rowan herd care');
 await page.locator('#resident-care').click();
 await expect.poll(async()=>(await checkpoint(page)).settlement?.herdCare?.enabled).toBe(false);
 expect((await checkpoint(page)).settlement.herdCare.fed).toBe(1);
});

test('fresh Rolling Valley offers a real food route without opening the journal',async({page},info)=>{
 const {start}=await fixtures();
 const {findFood}=await import('../.typed-build/game/survival-hud.js');
 const target=findFood(start,'p1');expect(target).toBeTruthy();
 await launch(page,start);
 const discovery=page.locator('#survival-discover');
 await expect(discovery).toHaveText('Find food');
 const stamp=await page.evaluate(async()=>await (await fetch('/gpu-certification-build.json')).json());
 await expect(page.locator('#field-build-id')).toHaveText('Build '+(stamp.declaredCommit?.slice(0,8)??'local'));
 await expect(discovery).toBeEnabled();
 await discovery.click();
 await expect(page.locator('#bearing')).toHaveAttribute('data-target',target.id);
 await expect(discovery).toHaveText('Stop tracking');
 await expect(page.locator('#hud-panel')).toBeHidden();
 await info.attach('JW532 fresh world food discovery',{body:await page.screenshot(),contentType:'image/png'});
 await discovery.click();await expect(page.locator('#bearing')).toBeHidden();
});

test('early wild goat has a readable encounter and direct tracking before the field unlocks',async({page},info)=>{
 const {start,at,node,survivalPosition}=await fixtures(),goat=node(2);
 await launch(page,at(start,survivalPosition(start,goat)));
 const note=page.locator('#field-encounter'),discovery=page.locator('#survival-discover');
 await expect(note).toContainText('Wild goat');
 await expect(note).toContainText('Plant barley field + cook trail ration');
 await expect(page.locator('#survival-action')).toBeHidden();
 await expect(discovery).toHaveText('Track goat');
 await discovery.click();
 await expect(page.locator('#bearing')).toHaveAttribute('data-target',goat.id);
 await expect(page.locator('#hud-panel')).toBeHidden();
 await expect(page.locator('#hotbar-wood')).toBeVisible();
 await expect(discovery).toHaveText('Stop tracking');
 await info.attach('JW532 wild goat encounter',{body:await page.screenshot(),contentType:'image/png'});
 for(const size of [{width:320,height:568},{width:844,height:390}]){
  await page.setViewportSize(size);
  const pad=await page.locator('#joystick').boundingBox(),b=await discovery.boundingBox();
  expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);
  expect(b.y).toBeGreaterThanOrEqual(0);expect(b.y+b.height).toBeLessThanOrEqual(size.height+1);
  expect(b.x>=pad.x+pad.width||b.y+b.height<=pad.y||b.y>=pad.y+pad.height).toBe(true);
 }
 const saved=await checkpoint(page);expect(saved.settlement).toBeUndefined();expect(saved.survival).toBeUndefined();
});

test('food can be gathered from the thumb dock and appears immediately in the gameplay inventory',async({page},info)=>{
 const {start,at,node,survivalPosition}=await fixtures(),berry=node(0);
 await launch(page,at(start,survivalPosition(start,berry)));
 const action=page.locator('#survival-action');
 await expect(action).toHaveText('Pick berries +1');
 expect(await action.evaluate(el=>el.parentElement.tagName)).toBe('NAV');
 await expect(page.locator('#survival-discover')).toBeHidden();
 await action.click();await expect(page.locator('#inventory')).toContainText('Berries 1');
 await expect.poll(async()=> (await checkpoint(page)).survival?.stock.p1.berriesPicked).toBe(1);
 await expect(page.locator('#hud-panel')).toBeHidden();
 await info.attach('JW532 visible food inventory',{body:await page.screenshot(),contentType:'image/png'});
 await page.reload();await expect(page.locator('#inventory')).toContainText('Berries 1');
});
