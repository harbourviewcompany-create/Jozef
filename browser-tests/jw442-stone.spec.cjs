const {test,expect}=require('@playwright/test');
const key='jozef-reborn-rolling-valley-v2',url='http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling';
async function saved(page){return page.evaluate(key=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get(key);g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(g.result?JSON.parse(g.result):null);t.oncomplete=()=>db.close();};
}),key);}
test('JW442-C first-person visible boulder is collected as stone without digging earth, durable after reload',async({page},info)=>{
 test.setTimeout(60000);
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {canonicalRock,rockRoot,validateStoneCollection}=await import('../.typed-build/packages/world-kernel/quarry.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 const world=createPhysicalWorld(17,2),rock=canonicalRock(world.seed,'1,1,0'),root=rockRoot(world,rock);
 const x=root.x+2,z=root.z,y=generatedElevation(world.seed,x,z,2)+1;
 const fixture={...world,entities:{...world.entities,p1:{...world.entities.p1,position:{x,y,z}}}};
 validateStoneCollection(fixture,'p1',rock.id);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw:JSON.stringify(fixture)});
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#frontier-view').click();await page.locator('#frontier-view').click();
 await expect(page.locator('#frontier-view')).toHaveText('Explore');
 const aim=page.locator('#aim-action'),canvas=page.locator('#world'),box=await canvas.boundingBox();
 const dx=rock.x-(x+.5),dz=rock.z-(z+.5);
 const yaw=Math.atan2(-dz,-dx),pitch=Math.atan2(y+1.62-(root.y+1+rock.size*.68),Math.hypot(dx,dz));
 // Move the real look control so the center reticle lands on the visible rock.
 const sx=box.x+box.width*.35,sy=box.y+box.height*.40;
 await page.mouse.move(sx,sy);await page.mouse.down();
 await page.mouse.move(sx+yaw*box.width/4,sy+(pitch-.1)*box.height/2,{steps:8});await page.mouse.up();
 await expect(aim).toHaveText('Collect stone');await expect(aim).toBeEnabled();
 await info.attach('JW442-C aimed boulder',{body:await page.screenshot(),contentType:'image/png'});
 await aim.click();
 await expect(page.locator('#inventory')).toContainText('Stone 1');
 await expect.poll(async()=>(await saved(page))?.quarried?.[rock.id]).toBe('p1');
 const after=await saved(page);expect(after.players.p1.dirt).toBe(0);expect(after.chunks).toEqual(fixture.chunks);
 await expect(aim).not.toHaveText('Collect stone');
 await info.attach('JW442-C collected rock',{body:await page.screenshot(),contentType:'image/png'});
 await page.reload();await expect(page.locator('#inventory')).toContainText('Stone 1');
 expect((await saved(page)).quarried[rock.id]).toBe('p1');
});

test('JW442-E nearby stone action collects a reachable boulder without a precision camera gesture',async({page},info)=>{
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {canonicalRock,rockRoot,nearestCollectibleRock}=await import('../.typed-build/packages/world-kernel/quarry.js');
 const world=createPhysicalWorld(17,2),rock=canonicalRock(world.seed,'1,1,0'),root=rockRoot(world,rock);
 const fixture={...world,players:{...world.players,p1:{...world.players.p1,dirt:1}},entities:{...world.entities,p1:{...world.entities.p1,position:{...root,y:root.y+1}}}};
 expect(nearestCollectibleRock(fixture,'p1')).toBe(rock.id);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw:JSON.stringify(fixture)});
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 const button=page.locator('#gather-stone');
 await expect(button).toBeVisible();await expect(button).toBeEnabled();
 const bounds=await button.boundingBox();expect(bounds.width).toBeGreaterThanOrEqual(44);expect(bounds.height).toBeGreaterThanOrEqual(44);
 await page.locator('#hotbar-earth').click();
 await expect(page.locator('#hotbar-earth')).toHaveAttribute('aria-pressed','true');
 await button.click();
 await expect(page.locator('#hotbar-earth')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#inventory')).toContainText('Stone 1');
 await expect.poll(async()=>(await saved(page))?.quarried?.[rock.id]).toBe('p1');
 const after=await saved(page);expect(after.players.p1.dirt).toBe(1);expect(after.chunks).toEqual(fixture.chunks);
 await page.reload();await expect(page.locator('#inventory')).toContainText('Stone 1');
 expect((await saved(page)).quarried[rock.id]).toBe('p1');
 await page.locator('#hotbar-stone').click();await expect(button).toBeHidden();
 await info.attach('Nearby stone shortcut after collection',{body:await page.screenshot(),contentType:'image/png'});
});
