const {test,expect}=require('@playwright/test');
const key='jozef-reborn-rolling-valley-v2',url='http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling';
async function saved(page){return page.evaluate(key=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get(key);g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(g.result?JSON.parse(g.result):null);t.oncomplete=()=>db.close();};
}),key);}
test('JW443 plan, excavate, place a wall and reload the durable terrain',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(url);
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 const step=page.locator('#shelter-step');
 await page.locator('#hud-menu').click();await page.locator('#shelter-site').click();
 await expect(step).toContainText('Mine south doorway');await step.click();
 await expect(page.locator('#hotbar-earth')).toBeEnabled();await page.locator('#hotbar-earth').click();
 await expect(step).toContainText('Build Wall');await step.click();
 await expect.poll(async()=>(await saved(page))?.revision).toBe(2);
 const after=await saved(page);expect(after.players.p1.dirt).toBe(0);
 await page.reload();await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 expect((await saved(page)).chunks).toEqual(after.chunks);
 await expect(step).toBeVisible();
 await page.locator('#hud-menu').click();
 await expect(page.locator('#camp-report')).toContainText('Walls');
 await page.locator('#shelter-site').click();
 await expect(step).toBeHidden();
 await page.reload();
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 await expect(step).toBeHidden();
 expect((await saved(page)).chunks).toEqual(after.chunks);
});
