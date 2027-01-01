const {test,expect}=require('@playwright/test');
const root='http://127.0.0.1:8080/';
async function saved(page,key){return page.evaluate(key=>new Promise((resolve,reject)=>{
 const r=indexedDB.open('jozef-reborn',1);r.onerror=()=>reject(r.error);
 r.onsuccess=()=>{const db=r.result,t=db.transaction('worlds','readonly'),g=t.objectStore('worlds').get(key);
  g.onerror=()=>reject(g.error);g.onsuccess=()=>resolve(g.result?JSON.parse(g.result):null);t.oncomplete=()=>db.close();};
}),key);}
test('JW440 rolling Valley appears in actual Adventure, crosses terrain, persists and preserves legacy save',async({page},info)=>{
 test.setTimeout(60000);
 await page.setViewportSize({width:390,height:844});
 const old='jozef-reborn-world-v2',rolling='jozef-reborn-rolling-valley-v2';
 await page.goto(root+'?play=valley');
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','voxel');
 const original=await saved(page,old);expect(original.generator).toBe(1);
 await page.goto(root+'?play=valley&terrain=surface&geography=rolling');
 const front=page.locator('#frontier'),world=page.locator('#world');
 await expect(front).toHaveAttribute('data-terrain-geometry','surface');
 const before=await saved(page,rolling);expect(before.generator).toBe(2);
 await info.attach('JW440 Rolling Valley initial Adventure',{body:await page.screenshot(),contentType:'image/png'});
 // Real camera-relative held movement, not direct state/pose writes.
 await page.keyboard.down('s');await page.waitForTimeout(1000);await page.keyboard.up('s');
 await expect.poll(async()=>{const w=await saved(page,rolling),v=w?.locomotion?.p1;return !!v&&!v.inputX&&!v.inputZ&&!v.jump&&!v.velocity.x&&!v.velocity.y&&!v.velocity.z;},{timeout:10000}).toBe(true);
 await require('./utility.cjs').utility(page,'save');await expect(world).toHaveAttribute('data-save-state','saved');
 const after=await saved(page,rolling);
 expect(after.generator).toBe(2);expect(after.locomotion?.p1).toBeDefined();
 const p=after.locomotion.p1.position,q=before.entities.p1.position;
 expect(Math.hypot(p.x-q.x*1024-512,p.z-q.z*1024-512)).toBeGreaterThan(256);
 await page.reload();await expect(front).toHaveAttribute('data-terrain-geometry','surface');
 await expect(world).toHaveAttribute('data-locomotion-position',JSON.stringify(p));
 await page.goto(root+'?play=valley');
 await expect(front).toHaveAttribute('data-terrain-geometry','voxel');
 expect((await saved(page,old)).generator).toBe(1);
 expect((await saved(page,old)).revision).toBe(original.revision);
 expect((await saved(page,rolling)).generator).toBe(2);
});
