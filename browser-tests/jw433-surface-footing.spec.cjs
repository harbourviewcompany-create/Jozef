const {test,expect}=require('@playwright/test');
test('JW433 actual surface GPU draw grounds a character on a slope but preserves canonical position',async({page},info)=>{
 test.setTimeout(60000);
 await page.goto('http://127.0.0.1:8080/?frontier=0');
 const result=await page.evaluate(async()=>{
  const {createFrontierGPU}=await import('/game/frontier-gpu.js');
  const {RenderingResources}=await import('/game/render-resources.js');
  const {createWorld}=await import('/packages/world-kernel/index.js');
  const {entity}=await import('/packages/world-kernel/entities.js');
  const p1={x:0,y:1,z:0},p2={x:10,y:1,z:10};
  const w={...createWorld(17),clock:0,edits:{'1,1,0':'stone'},entities:{p1:entity('p1','player',p1),p2:entity('p2','player',p2)}};
  const before=JSON.stringify(w),owner=new RenderingResources(),canvas=document.createElement('canvas');
  const gpu=createFrontierGPU(canvas,owner,{terrainGeometry:'surface',streamRegionalPacking:true});
  if(!gpu)throw Error('No WebGL2');
  try{
   gpu.resize(390,560);gpu.setThirdPerson(true);gpu.render(w,'p1',0,.15,p1);
   const grounded=gpu.report().surfaceFootingAdjustments;
   gpu.render(w,'p1',0,.15,p1,{visual:{...p1,y:1.2},heading:0,swing:0,moving:false,action:'idle',facing:1});
   const airborne=gpu.report().surfaceFootingAdjustments;
   gpu.dispose();
   return {grounded,airborne,unchanged:before===JSON.stringify(w),release:owner.report()};
  }finally{gpu.dispose();}
 });
 await info.attach('JW433 draw-only footing evidence',{body:JSON.stringify(result),contentType:'application/json'});
 expect(result.grounded).toBe(1);expect(result.airborne).toBe(0);expect(result.unchanged).toBe(true);
 expect(result.release.bytes).toBe(0);expect(result.release.allocations).toBe(0);
});
