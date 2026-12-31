const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
test('a solo save can be exported and imported; a bad file changes nothing',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await page.locator('#hud-menu').click();
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#hud-export').click()]);
 const path=await download.path(),saved=fs.readFileSync(path,'utf8');
 expect(JSON.parse(saved)).toBeTruthy();
 const picker=page.locator('#hud-panel input[type=file]');
 page.on('dialog',dialog=>dialog.accept());
 await picker.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('nope')});
 await expect(page.locator('#status')).toContainText('not a valid save');
 await Promise.all([page.waitForEvent('load'),picker.setInputFiles(path)]);
 await expect(page.locator('#status')).not.toContainText('Cannot load world');
 await page.locator('#hud-menu').click();
 await expect(page.locator('#hud-export')).toBeVisible();
});
