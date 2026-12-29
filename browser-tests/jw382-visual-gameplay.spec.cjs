const {test,expect}=require('@playwright/test');
test('first-person hand and reticle are visible and reflect only a confirmed mining action',async({page},info)=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const world=page.locator('#world'),hand=page.locator('#held-tool'),reticle=page.locator('#aim-reticle'),aim=page.locator('#aim-action');
 await expect(page.locator('#inventory')).toHaveText('Earth 0 · Stone 0');
 await expect(hand).toBeHidden();await page.locator('#explore').click();
 await expect(world).toHaveAttribute('aria-label','First-person world');await expect(hand).toBeVisible();await expect(reticle).toBeVisible();
 await expect(reticle).toHaveAttribute('data-ready','false');await expect(hand).not.toHaveAttribute('data-action-serial',/./);
 const b=await world.boundingBox(),x=b.x+b.width*.5,y=b.y+b.height*.4;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+b.height*.2,{steps:4});await page.mouse.up();
 await expect(aim).toHaveText('Mine earth');await expect(reticle).toHaveAttribute('data-ready','true');
 await aim.click();await expect(world).toHaveAttribute('data-committed-revision','1');await expect(hand).toHaveAttribute('data-action-serial','1');
 await expect(page.locator('#inventory')).toHaveText('Earth 1 · Stone 0');
 await page.screenshot({path:info.outputPath('first-person-tool.png')});
 await page.locator('#hud-menu').click();await expect(hand).toBeHidden();await expect(reticle).toBeHidden();
 await page.locator('#hud-classic').click();await expect(hand).toBeHidden();
});
