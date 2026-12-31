const {test,expect}=require('@playwright/test');
test('track stone from the journal and dismiss the compass',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling');
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 async function openMap(){
  await page.locator('#hud-menu').click();
  await page.locator('#map-toggle').click();
  await expect(page.locator('#trail-map')).toBeVisible();
 }
 await openMap();
 await page.getByRole('button',{name:/Track stone/}).click();
 await expect(page.locator('#bearing')).toBeVisible();
 await expect(page.locator('#bearing')).toContainText('Stone');
 await openMap();
 await page.getByRole('button',{name:'Stop tracking'}).click();
 await expect(page.locator('#bearing')).toBeHidden();
});

test('project route starts at the beacon and can be replaced by a resource',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('http://127.0.0.1:8080/?play=valley&terrain=surface&geography=rolling');
 await expect(page.locator('#frontier')).toHaveAttribute('data-terrain-geometry','surface');
 for(const [button,kind] of [[/Follow projects/,'Beacon'],[/Track stone/,'Stone']]){
  await page.locator('#hud-menu').click();
  await page.locator('#map-toggle').click();
  await page.getByRole('button',{name:button}).click();
  await expect(page.locator('#bearing')).toContainText(kind);
 }
});
