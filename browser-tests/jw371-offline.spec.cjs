const {test,expect}=require('@playwright/test');
test('JW371 offline solo reload retains canonical progress with no cached session endpoints',async({page,context})=>{
 await page.goto('http://127.0.0.1:8080/?offline=1');
 await expect(page.locator('#inventory')).toContainText('Earth');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','1');
 await expect(page.locator('#world')).toHaveAttribute('data-save-state','saved');
 const keys=await page.evaluate(async()=>{const names=await caches.keys();return (await (await caches.open(names.find(n=>n.startsWith('valley-')))).keys()).map(r=>new URL(r.url).pathname);});
 expect(keys).toContain('/game/main.js');
 expect(keys.filter(p=>['/pair','/setup','/sync','/changes'].includes(p))).toEqual([]);
 await context.setOffline(true);
 try{
  await page.reload();
  await expect(page.locator('#inventory')).toContainText('Earth');
  const pos=await page.evaluate(async()=>{const {openWorldDB,readCheckpoint}=await import('/packages/persistence/indexed.js');const db=await openWorldDB();try{return (await readCheckpoint(db,'jozef-reborn-world-v2')).entities.p1.position.x;}finally{db.close();}});
  expect(pos).toBe(-1);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','2');
 }finally{await context.setOffline(false);}
});
