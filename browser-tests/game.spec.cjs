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
 await page.reload();await expect(page.locator('#inventory')).toHaveText('Earth 1 · Stone 0');
 expect(errors).toEqual([]);
});
