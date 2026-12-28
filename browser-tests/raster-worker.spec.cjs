const {test,expect}=require('@playwright/test'),fs=require('node:fs/promises');
test('JW337 typed worker engine exact outputs, bounded ownership and generation retirement',async({page},info)=>{
 const url='http://127.0.0.1:8080/jw337-worker.html';
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body></body>'}));await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {RasterWorkerClient}=await import('/game/raster-worker-client.js'),{RenderingResources}=await import('/game/render-resources.js'),{camera}=await import('/packages/presentation/camera.js'),{createPhysicalWorld}=await import('/packages/world-kernel/physical.js'),{writeEdit}=await import('/packages/world-kernel/spatial.js');
  const owner=new RenderingResources(),w=createPhysicalWorld(17),p=w.entities.p1.position,cases=[];
  const edited={...w,chunks:writeEdit(writeEdit(w.chunks,{x:-3,y:0,z:0},null),{x:-7,y:2,z:0},'stone')};
  const legacy={version:1,seed:w.seed,edits:{'-3,1,0':'stone','-7,0,0':null}};
  let wake;
  const client=new RasterWorkerClient(owner,()=>wake?.());
  for(const [world,eye,width,height,columns,rows,yaw,pitch] of [[w,p,390,664,176,300,0,.1],[edited,p,390,664,176,300,1.9,-.25],[edited,p,844,390,300,139,Math.PI,.55],[legacy,p,390,664,176,300,0,.1],[edited,{x:99999,y:5,z:99999},390,664,176,300,Math.PI,.8]]){
   const view={p:eye,yaw,pitch,width,height,columns,rows},pixels=new Uint8ClampedArray(columns*rows*4),depths=new Float32Array(columns*rows),ref=camera(world,eye,yaw,pitch,width,height);
   const opaque=ref.rasterize(columns,rows,pixels,depths),start=performance.now(),ready=new Promise(resolve=>wake=resolve),id=client.submit(world,view);
   if(id===undefined)throw Error('Worker admission failed');await ready;let exact=0,depthDiff=0,coverage=false,computeMs;
   if(!client.consume(id,r=>{for(let i=0;i<pixels.length;i++)if(pixels[i]!==r.pixels[i])exact++;for(let i=0;i<depths.length;i++)if(!Object.is(depths[i],r.depths[i]))depthDiff++;coverage=opaque===r.opaque;computeMs=r.computeMs;}))throw Error('Worker failed '+JSON.stringify(client.report()));
   cases.push({version:world.version,eye,width,height,exact,depthDiff,coverage,computeMs,elapsed:performance.now()-start,bytes:owner.report().bytes});
  }
  const view={p,yaw:0,pitch:.1,width:390,height:664,columns:176,rows:300};
  const cancelled=client.submit(w,view);client.cancel();const retired=owner.report();
  const ready=new Promise(resolve=>wake=resolve),next=client.submit(w,view);await ready;
  const accepted=client.consume(next,()=>{});client.dispose();return {cases,cancelled,next,accepted,retired,released:owner.report(),client:client.report()};
 });
 const path=info.outputPath('typed-raster-worker.json');await fs.writeFile(path,JSON.stringify(result,null,2));await info.attach('typed-raster-worker',{path,contentType:'application/json'});
 for(const c of result.cases){expect(c.exact).toBe(0);expect(c.depthDiff).toBe(0);expect(c.coverage).toBe(true);expect(c.bytes).toBe(32**3);}
 expect(result.next).toBe(result.cancelled+1);expect(result.accepted).toBe(true);expect(result.retired.bytes).toBe(0);expect(result.released.bytes).toBe(0);expect(result.released.allocations).toBe(0);
});
