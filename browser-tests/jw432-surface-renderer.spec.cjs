const {test,expect}=require('@playwright/test');
test('JW432 experimental GPU terrain presents exact surface-face targets and invalidates failed or retired views',async({page},info)=>{
 test.setTimeout(60000);
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {RenderingResources}=await import('/game/render-resources.js');
  const {createPhysicalWorld}=await import('/packages/world-kernel/physical.js');
  const {voxel}=await import('/packages/world-kernel/index.js');
  const {writeEdit}=await import('/packages/world-kernel/spatial.js');
  const canvas=document.createElement('canvas'),owner=new RenderingResources();
  const gpu=createFrontierGPU(canvas,owner,{terrainGeometry:'surface',streamRegionalPacking:true,prewarmRegions:true});
  if(!gpu)throw Error('No WebGL2');
  let world=createPhysicalWorld(17);const actor=world.entities.p1.position;
  const render=()=>gpu.render(world,'p1',0,.8,actor);
  try{
   gpu.resize(390,560);gpu.setThirdPerson(false);render();
   const hit=gpu.pick(195,280);if(!hit)throw Error('No surface target');
   const valid=voxel(world,hit.position)!==null&&voxel(world,hit.adjacent)===null;
   world={...world,chunks:writeEdit(world.chunks,hit.position,null)};
   render();const next=gpu.pick(195,280);
   const changed=!!next&&JSON.stringify(next.position)!==JSON.stringify(hit.position);
   const nextValid=!!next&&voxel(world,next.position)!==null&&voxel(world,next.adjacent)===null;
   gpu.resize(400,560);const resizeInvalid=gpu.pick(195,280)===undefined;
   gpu.setThirdPerson(true);const perspectiveInvalid=gpu.pick(195,280)===undefined;
   render();const report=gpu.report();
   return {valid,changed,nextValid,resizeInvalid,perspectiveInvalid,report,release:(()=>{gpu.dispose();return owner.report()})()};
  }finally{gpu.dispose();}
 });
 await info.attach('JW432 surface renderer evidence',{body:JSON.stringify(result),contentType:'application/json'});
 expect(result.valid).toBe(true);expect(result.changed).toBe(true);expect(result.nextValid).toBe(true);
 expect(result.resizeInvalid).toBe(true);expect(result.perspectiveInvalid).toBe(true);
 expect(result.report.regions.rebuilds).toBeGreaterThan(0);
 expect(result.release.bytes).toBe(0);expect(result.release.allocations).toBe(0);
});
