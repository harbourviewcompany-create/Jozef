const {test,expect}=require('@playwright/test');
test('track stone from the journal and dismiss the compass',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling');
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 async function openMap(){
  await page.locator('#hud-menu').click();
  await page.locator('#map-toggle').click();
  await expect(page.locator('#trail-map')).toBeVisible();
 }
 await openMap();
 await page.getByRole('button',{name:/Track stone/}).click();
 await expect(page.locator('#bearing')).toBeVisible();
 await expect(page.locator('#bearing')).toContainText('Stone');
 await openMap();
 await page.getByRole('button',{name:'Stop tracking'}).click();
 await expect(page.locator('#bearing')).toBeHidden();
});

test('project route starts at the beacon and can be replaced by a resource',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling');
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 for(const [button,kind] of [[/Follow projects/,'Beacon'],[/Track stone/,'Stone']]){
  await page.locator('#hud-menu').click();
  await page.locator('#map-toggle').click();
  await page.getByRole('button',{name:button}).click();
  await expect(page.locator('#bearing')).toContainText(kind);
 }
});

test('gathering compass advances after an actual nearby stone collection',async({page})=>{
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {canonicalRock,rockRoot,nearestCollectibleRock,collectStone}=await import('../.typed-build/packages/world-kernel/quarry.js');
 const {survey}=await import('../.typed-build/game/trail-map.js');
 const w=createPhysicalWorld(17,2),rock=canonicalRock(w.seed,'1,1,0'),root=rockRoot(w,rock);
 const fixture={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{...root,y:root.y+1}}}};
 expect(nearestCollectibleRock(fixture,'p1')).toBe(rock.id);
 expect(survey(fixture,'p1').find(p=>p.kind==='Stone').id).toBe(rock.id);
 const collected=collectStone(fixture,{type:'collect-stone',actor:'p1',rock:rock.id,id:'expected-route',revision:0});
 const next=survey(collected,'p1').find(p=>p.kind==='Stone');
 expect(next.id).not.toBe(rock.id);
 await page.addInitScript(raw=>{const key='jozef-reborn-rolling-valley-v2';if(!localStorage.getItem(key))localStorage.setItem(key,raw);},JSON.stringify(fixture));
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling');
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#hud-menu').click();
 await page.locator('#map-toggle').click();
 await page.getByRole('button',{name:/Track stone/}).click();
 const compass=page.locator('#bearing');
 await expect(compass).toHaveAttribute('data-target',rock.id);
 await page.locator('#gather-stone').click();
 await expect(page.locator('#inventory')).toContainText('Stone 1');
 await expect(compass).toHaveAttribute('data-target',next.id);
 await expect(compass).toBeVisible();
});
