const {test,expect}=require('@playwright/test');
test('JW336 startup backing remains minimal before the gameplay viewport takes ownership',async({page})=>{
 await page.route('**/game/main.js',r=>r.abort());
 await page.goto('http://127.0.0.1:8080/');
 expect(await page.locator('#world').evaluate(c=>[c.width,c.height])).toEqual([1,1]);
 await page.unroute('**/game/main.js');
 await page.reload();
 await expect(page.locator('#inventory')).toContainText('Earth');
 expect(await page.locator('#world').evaluate(c=>[c.width,c.height])).toEqual(await page.locator('main').evaluate(m=>{const r=m.getBoundingClientRect(),s=Math.min(1,960/Math.max(r.width,r.height));return [Math.round(r.width*s),Math.round(r.height*s)];}));
});
