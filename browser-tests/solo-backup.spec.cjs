const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
async function classicPoint(canvas,column,row){return canvas.evaluate((e,{column,row})=>{const b=e.getBoundingClientRect(),cols=Math.ceil(e.width/32),rows=Math.ceil(e.height/32);return {x:(Math.floor(cols/2)+column-12+.5)*32*b.width/e.width,y:(Math.floor(rows/2)+row-8+.5)*32*b.height/e.height};},{column,row});}
test('an imported save replaces later progress; a bad file changes nothing',async({page})=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const stock=page.locator('#inventory');
 await expect(stock).toHaveText('Earth 0 · Stone 0');
 await page.locator('#hud-menu').click();
 await page.locator('#hud-access').click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#hud-export').click()]);
 const path=await download.path();
 expect(JSON.parse(fs.readFileSync(path,'utf8'))).toBeTruthy();
 await page.locator('#hud-close').click();
 const canvas=page.locator('#world');
 await canvas.click({position:await classicPoint(canvas,12,9)});
 await expect(stock).toHaveText('Earth 1 · Stone 0');
 await page.locator('#save').click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await page.locator('#hud-menu').click();
 const picker=page.locator('#hud-panel input[type=file]');
 page.on('dialog',dialog=>dialog.accept());
 await picker.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('nope')});
 await expect(page.locator('#status')).toContainText('not a valid save');
 await Promise.all([page.waitForEvent('load'),picker.setInputFiles(path)]);
 await expect(stock).toHaveText('Earth 0 · Stone 0');
});
