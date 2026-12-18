const {test,expect}=require('@playwright/test');
test('Founding Valley loads, mines, switches and restores',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');
 const canvas=page.locator('#world');const b=await canvas.boundingBox();
 await canvas.click({position:{x:b.width*12.5/25,y:b.height*9.5/17}});
 await expect(page.locator('#inventory')).toHaveText('Earth 1 · Stone 0');
 await page.locator('#view').click();await expect(page.locator('#view')).toHaveText('Classic 2D');
 await page.locator('#view').click();await page.locator('#save').click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await page.reload();await expect(page.locator('#inventory')).toHaveText('Earth 1 · Stone 0');
 expect(errors).toEqual([]);
});

test('IndexedDB retains prior checkpoint',async({page})=>{await page.goto('http://127.0.0.1:8080/');await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');const result=await page.evaluate(async()=>{const {openWorldDB,checkpoint,readCheckpoint}=await import('/packages/persistence/indexed.js');const {Runtime}=await import('/packages/runtime/index.js');const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');const db=await openWorldDB(),r=new Runtime(createPhysicalWorld(17));await checkpoint(db,'test',r);r.start();r.advance(100);await checkpoint(db,'test',r);const a=await readCheckpoint(db,'test'),b=await readCheckpoint(db,'test:previous');db.close();return [a.clock,b.clock];});expect(result).toEqual([2,0]);});
