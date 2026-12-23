const {test,expect}=require('@playwright/test');
for(const viewport of [{width:390,height:844},{width:844,height:390},{width:1280,height:800},{width:320,height:568}]){
 test('gameplay viewport '+viewport.width+'x'+viewport.height,async({page})=>{
  await page.setViewportSize(viewport);
  await page.goto('http://127.0.0.1:8080/');
  await expect(page.locator('#inventory')).toContainText('Earth');
  const canvas=page.locator('#world'),box=await canvas.boundingBox();
  expect(Math.abs(box.width/box.height-800/544)).toBeLessThan(.02);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width+1);
  for(const button of await page.locator('nav button:visible').all()){
   const b=await button.boundingBox();
   expect(b.height).toBeGreaterThanOrEqual(44);
   expect(b.x).toBeGreaterThanOrEqual(0);
   expect(b.x+b.width).toBeLessThanOrEqual(viewport.width+1);
  }
  await page.locator('#view').click();
  await expect(canvas).toHaveAttribute('aria-label','Valley view');
  await page.locator('#explore').click();
  await expect(canvas).toHaveAttribute('aria-label','First-person world');
 });
}

test('joystick releases movement on pointer up',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const pad=page.locator('#joystick');
 await pad.scrollIntoViewIfNeeded();
 const box=await pad.boundingBox();
 await page.mouse.move(box.x+box.width*.8,box.y+box.height*.5);
 await page.mouse.down();
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).not.toBe('0px');
 await page.mouse.up();
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jy'))).toBe('0px');
});

test('joystick clears held input when the window loses focus',async({page})=>{
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const pad=page.locator('#joystick');
 await pad.scrollIntoViewIfNeeded();
 const box=await pad.boundingBox();
 await page.mouse.move(box.x+box.width*.8,box.y+box.height*.5);
 await page.mouse.down();
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).not.toBe('0px');
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await expect.poll(()=>pad.evaluate(e=>e.style.getPropertyValue('--jx'))).toBe('0px');
 await page.mouse.up();
});
test('environmental rendering preserves all perspective controls',async({page})=>{
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth');
 for(let i=0;i<3;i++){
  await page.locator('#explore').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
  await page.locator('#view').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','Classic world view');
  await page.locator('#view').click();
  await expect(page.locator('#world')).toHaveAttribute('aria-label','Valley view');
 }
 expect(errors).toEqual([]);
});
