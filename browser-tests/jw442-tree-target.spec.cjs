const {test,expect}=require('@playwright/test');
const key='jozef-reborn-rolling-valley-v2',url='http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling';
async function saved(page){return page.evaluate(key=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get(key);g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(g.result?JSON.parse(g.result):null);t.oncomplete=()=>db.close();};
}),key);}
test('JW442-D aim at actual pine or birch trunk, harvest exact identity and retain wood after reload',async({page},info)=>{
 test.setTimeout(60000);
 const {createPhysicalWorld}=await import('../.typed-build/packages/world-kernel/physical.js');
 const {canonicalTree,validateTreeHarvest}=await import('../.typed-build/packages/world-kernel/woodland.js');
 const {generatedElevation}=await import('../.typed-build/packages/world-kernel/geography.js');
 const w=createPhysicalWorld(17,2),tree=canonicalTree(w.seed,'1,1,0');
 const tx=Math.floor(tree.x),tz=Math.floor(tree.z),rootY=generatedElevation(w.seed,tx,tz,2)+1;
 const x=tx+2,z=tz,y=generatedElevation(w.seed,x,z,2)+1;
 const world={...w,entities:{...w.entities,p1:{...w.entities.p1,position:{x,y,z}}}};
 validateTreeHarvest(world,'p1',tree.id);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key,raw:JSON.stringify(world)});
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await page.locator('#frontier-view').click();await page.locator('#frontier-view').click();
 await expect(page.locator('#frontier-view')).toHaveText('Explore');
 const aim=page.locator('#aim-action'),box=await page.locator('#world').boundingBox();
 const dx=tree.x-(x+.5),dz=tree.z-(z+.5),yaw=Math.atan2(-dz,-dx),pitch=Math.atan2(y+1.62-(rootY+1),Math.hypot(dx,dz));
 const sx=box.x+box.width*.35,sy=box.y+box.height*.40;
 await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(sx+yaw*box.width/4,sy+(pitch-.1)*box.height/2,{steps:8});await page.mouse.up();
 await expect(aim).toHaveText('Chop '+(tree.variant>.78?'birch':'pine')+' (+1 wood)');
 await expect(aim).toBeEnabled();
 await info.attach('JW442-D targeted tree',{body:await page.screenshot(),contentType:'image/png'});
 await aim.click();await expect(page.locator('#inventory')).toContainText('Wood 1');
 await expect.poll(async()=>(await saved(page))?.woodland?.harvested?.[tree.id]).toBe('p1');
 expect((await saved(page)).chunks).toEqual(world.chunks);
 await expect(aim).not.toHaveText('Chop '+(tree.variant>.78?'birch':'pine')+' (+1 wood)');
 await info.attach('JW442-D confirmed tree harvest',{body:await page.screenshot(),contentType:'image/png'});
 await page.reload();await expect(page.locator('#inventory')).toContainText('Wood 1');
 expect((await saved(page)).woodland.harvested[tree.id]).toBe('p1');
});
