const {test,expect}=require('@playwright/test');
test('Canvas first-person renders ground-attached vegetation with bounded buffers and stable picks',async({page},info)=>{
 await page.goto('http://127.0.0.1:8080/');
 await expect(page.locator('#inventory')).toContainText('Earth');
 const result=await page.evaluate(async()=>{
  const {explorer}=await import('/game/explore.js');
  const {gait}=await import('/game/motion.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const {site}=await import('/packages/world-kernel/founding.js');
  const w=createPhysicalWorld(17),p=w.entities.p1.position,other=w.entities.p2.position,baseline=JSON.stringify(w);
  const canvas=document.createElement('canvas');canvas.width=390;canvas.height=664;const ctx=canvas.getContext('2d');
  const view=explorer(),local=gait().sample(p,0,true),peer=gait().sample(other,0,true);let best=0,work=0;
  try{for(let i=0;i<8;i++){
   ctx.fillStyle='#71949b';ctx.fillRect(0,0,390,664);
   view.render(ctx,w,'p1',i*Math.PI/4,0,site(w.seed),undefined,0,peer,true,local);
   const u=view.resourceUsage();best=Math.max(best,u.vegetationPixels);work=Math.max(work,u.vegetationTests);
  }return {best,work,unchanged:JSON.stringify(w)===baseline};}finally{view.dispose();}
 });
 expect(result.best).toBeGreaterThan(0);expect(result.work).toBeLessThanOrEqual(400*400*2);expect(result.unchanged).toBe(true);
 await page.locator('#explore').click();await expect(page.locator('#world')).toHaveAttribute('aria-label','First-person world');await page.screenshot({path:info.outputPath('first-person-vegetation.png')});
});
