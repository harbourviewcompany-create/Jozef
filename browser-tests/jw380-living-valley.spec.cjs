const {test,expect}=require('@playwright/test');

test('JW380 normal non-WebGL first-person view has visible foreground while background saves stay quiet',async({page},info)=>{
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 await expect(page.locator('#inventory')).toContainText('Earth 0');
 await page.locator('#hud-menu').click();
 const meta=await page.evaluate(async()=>await (await fetch('/gpu-certification-build.json')).json());
 await expect(page.locator('#hud-build-id')).toHaveText('Living Valley · '+(meta.declaredCommit?.slice(0,8)??'local build'));
 await page.locator('#hud-first').click();
 await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('#world')).toHaveAttribute('data-committed-revision','1');
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#status')).toHaveAttribute('data-quiet','');
 await expect(page.locator('#status')).toHaveCSS('opacity','0');
 await page.screenshot({path:info.outputPath('living-valley-first-person.png')});
 const result=await page.evaluate(async()=>{
  const {explorer}=await import('/game/explore.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{gait}=await import('/game/motion.js');
  const world=createPhysicalWorld(17),p=world.entities.p1.position,pose=gait().sample(p,0,true);
  const canvas=document.createElement('canvas');canvas.width=390;canvas.height=664;
  const eye=explorer();
  try{eye.render(canvas.getContext('2d'),world,'p1',0,.04,p,undefined,0,pose,true,pose);return eye.resourceUsage().vegetation;}finally{eye.dispose();}
 });
 expect(result.visible).toBeGreaterThanOrEqual(3);expect(result.pixels).toBeGreaterThan(500);
 await page.locator('#hud-menu').click();await page.locator('#hud-valley').click();
 await expect(page.locator('#world')).toHaveAttribute('aria-label','Valley view');
 await page.screenshot({path:info.outputPath('living-valley-isometric.png')});
 await page.locator('#save').click();
 await expect(page.locator('#status')).toHaveText('World saved');
 await expect(page.locator('#status')).not.toHaveAttribute('data-quiet','');
});
